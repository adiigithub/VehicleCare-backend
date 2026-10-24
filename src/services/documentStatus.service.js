
const Document = require("../models/Document.model");

// Expiry dates are stored as date-only values at UTC midnight.
// Use UTC date boundaries consistently with document creation.
const getTodayUtc = () => {
  const now = new Date();

  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    )
  );
};

const syncDocumentStatuses = async () => {
  const today = getTodayUtc();

  // Mark expired documents without overwriting manual workflow statuses.
  await Document.updateMany(
    {
      status: "active",
      expiryDate: { $lt: today },
    },
    {
      $set: { status: "expired" },
    }
  );

  // Restore active status if an expiry date was corrected to the future.
  await Document.updateMany(
    {
      status: "expired",
      expiryDate: { $gte: today },
    },
    {
      $set: { status: "active" },
    }
  );
};

module.exports = {
  syncDocumentStatuses,
};
