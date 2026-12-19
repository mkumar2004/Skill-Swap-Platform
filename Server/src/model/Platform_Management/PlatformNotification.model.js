const mongoose = require("mongoose");

const PlatformNotificationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  message: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ["INFO", "WARNING", "ERROR", "SUCCESS"],
    default: "INFO",
  },
  category: {
    type: String,
    enum: ["SECURITY", "SYSTEM", "USER", "ORGANIZATION", "PAYMENT"],
    required: true,
    index: true,
  },
  relatedTo: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },
  relatedModel: {
    type: String,
    default: "",
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true,
  },
  readAt: {
    type: Date,
    default: null,
  },
  severity: {
    type: String,
    enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
    default: "LOW",
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

module.exports = mongoose.model(
  "PlatformNotification",
  PlatformNotificationSchema
);

