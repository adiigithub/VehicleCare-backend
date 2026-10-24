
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
    },

    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },

    // Number of days remaining when this reminder is due
    reminderDays: {
      type: Number,
      enum: [30, 15, 7, 1, 0],
      required: true,
    },

    // The expiry date for which this reminder was created
    expiryDate: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "sent", "failed", "skipped","simulated"],
      default: "pending",
      index: true,
    },

    sentAt: {
      type: Date,
      default: null,
    },

    errorMessage: {
      type: String,
      default: null,
    },
    
  },
  { timestamps: true }
);

// Prevent duplicate reminder records for the same document,
// reminder interval, and expiry date.
reminderLogSchema.index(
  {
    documentId: 1,
    reminderDays: 1,
    expiryDate: 1,
  },
  { unique: true }
);

module.exports = mongoose.model("ReminderLog", reminderLogSchema);
