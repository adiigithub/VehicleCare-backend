
const mongoose = require("mongoose");

const reminderLogSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },

    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
      index: true,
    },

    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      required: true,
      index: true,
    },

    reminderDays: {
      type: Number,
      required: true,
      enum: [30, 15, 7, 1, 0],
    },

    expiryDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "processing",
        "sent",
        "simulated",
        "failed",
        "skipped",
      ],
      default: "pending",
      required: true,
    },

    providerMessageId: {
      type: String,
      default: null,
    },

    errorMessage: {
      type: String,
      default: null,
    },

    sentAt: {
      type: Date,
      default: null,
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },

    nextRetryAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// One log per document, reminder milestone and expiry cycle
reminderLogSchema.index(
  { documentId: 1, reminderDays: 1, expiryDate: 1 },
  { unique: true }
);

module.exports =
  mongoose.models.ReminderLog ||
  mongoose.model("ReminderLog", reminderLogSchema);
