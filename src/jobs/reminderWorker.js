
const cron = require("node-cron");
const Document = require("../models/Document.model");
const ReminderLog = require("../models/reminderlog");
const Vehicle = require("../models/vehicle.model");
const Customer = require("../models/customer.model");

const { sendSms } = require("../services/sms.service");
const { createPortalToken } = require("../services/portalToken.service");

const TIMEZONE = "Asia/Kolkata";
const REMINDER_DAYS = [30, 15, 7, 1, 0];

function getIndiaDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}


function getDayDifference(expiryDate, todayKey) {
  // Use the calendar date as stored, interpreted in India time.
  const expiryKey = getIndiaDateKey(new Date(expiryDate));

  const [todayYear, todayMonth, todayDay] = todayKey
    .split("-")
    .map(Number);

  const [expiryYear, expiryMonth, expiryDay] = expiryKey
    .split("-")
    .map(Number);

  const todayUtc = Date.UTC(todayYear, todayMonth - 1, todayDay);
  const expiryUtc = Date.UTC(
    expiryYear,
    expiryMonth - 1,
    expiryDay
  );

  return Math.round((expiryUtc - todayUtc) / 86400000);
}


async function checkExpiringDocuments() {
  console.log(
    "Daily SMS reminder check started:",
    new Date().toISOString()
  );

  const todayKey = getIndiaDateKey();

  try {
    const documents = await Document.find({
      status: { $ne: "renewed" },
    }).populate({
      path: "vehicleId",
      populate: {
        path: "customerId",
        select: "name phone smsConsent",
      },
    });

    let candidates = 0;
    let simulated = 0;
    let skipped = 0;
    let failed = 0;

    for (const document of documents) {
      const vehicle = document.vehicleId;
      const customer = vehicle?.customerId;

      if (!vehicle || !customer) {
        console.warn(
          "Skipping document with missing vehicle/customer:",
          document._id
        );
        skipped++;
        continue;
      }

      const daysRemaining = getDayDifference(
        document.expiryDate,
        todayKey
      );

      if (!REMINDER_DAYS.includes(daysRemaining)) {
        continue;
      }

      candidates++;

      // Only send SMS reminders to customers who have consented.
      if (customer.smsConsent !== true) {
        try {
          await ReminderLog.create({
            customerId: customer._id,
            vehicleId: vehicle._id,
            documentId: document._id,
            reminderDays: daysRemaining,
            expiryDate: document.expiryDate,
            status: "skipped",
            errorMessage: "Customer has not consented to SMS reminders",
          });

          console.log(
            `[SKIPPED] SMS consent missing: ${customer.phone}`
          );
        } catch (error) {
          if (error.code !== 11000) {
            console.error("Could not create skipped log:", error.message);
          }
        }

        skipped++;
        continue;
      }

      let reminderLog;

      try {
        // Unique index prevents duplicate reminder records.
        reminderLog = await ReminderLog.create({
          customerId: customer._id,
          vehicleId: vehicle._id,
          documentId: document._id,
          reminderDays: daysRemaining,
          expiryDate: document.expiryDate,
          status: "pending",
          errorMessage: null,
        });

        const { token } = await createPortalToken(customer._id);

        const portalUrl =
          `${process.env.CLIENT_URL || "http://localhost:5173"}` +
          `/portal/${token}`;

        const documentName =
          document.documentType === "insurance"
            ? "vehicle insurance"
            : "PUC certificate";

        const expiryDate = new Intl.DateTimeFormat("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          timeZone: TIMEZONE,
        }).format(new Date(document.expiryDate));

        const timing =
          daysRemaining === 0
            ? "expires today"
            : `expires in ${daysRemaining} day(s)`;

        const message =
          `VehicleCare reminder: Your ${documentName} for ` +
          `${vehicle.registrationNumber} ${timing} (${expiryDate}). ` +
          `View details: ${portalUrl}`;

        // Demo service only: no real SMS is sent.
        const result = await sendSms({
          to: customer.phone,
          message,
        });

        if (result.simulated) {
          await ReminderLog.findByIdAndUpdate(reminderLog._id, {
            status: "simulated",
            errorMessage: null,
          });

          simulated++;

          console.log(
            `[SIMULATED SMS] ${vehicle.registrationNumber} | ` +
            `${document.documentType} | ${customer.phone}`
          );
        } else if (result.success) {
          // Use "sent" only when a real provider accepts the message.
          await ReminderLog.findByIdAndUpdate(reminderLog._id, {
            status: "sent",
            sentAt: new Date(),
            errorMessage: null,
          });

          console.log(`[SMS ACCEPTED] ${customer.phone}`);
        } else {
          await ReminderLog.findByIdAndUpdate(reminderLog._id, {
            status: "failed",
            errorMessage: result.message || "SMS provider failed",
          });

          failed++;
        }
      } catch (error) {
        if (error.code === 11000) {
          console.log(
            `[DUPLICATE PREVENTED] ${document.documentType} | ` +
            `${vehicle.registrationNumber} | ${daysRemaining} days`
          );
          continue;
        }

        if (reminderLog) {
          await ReminderLog.findByIdAndUpdate(reminderLog._id, {
            status: "failed",
            errorMessage: error.message,
          }).catch((updateError) => {
            console.error("Could not update failed reminder:", updateError.message);
          });
        }

        failed++;
        console.error("SMS reminder failed:", error.message);
      }
    }

    console.log(
      `SMS check completed. Candidates: ${candidates}, ` +
      `simulated: ${simulated}, skipped: ${skipped}, failed: ${failed}`
    );
  } catch (error) {
    console.error("Reminder check failed:", error.message);
  }
}

function startReminderWorker() {
  cron.schedule(
    "0 9 * * *",
    () => {
      void checkExpiringDocuments();
    },
    { timezone: TIMEZONE }
  );

  console.log("SMS reminder worker scheduled for 9:00 AM Asia/Kolkata");

  // Run once at startup for development/testing.
  void checkExpiringDocuments();
}

module.exports = startReminderWorker;
