// models/Notification.js
const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },

  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  title: {
    type: String,
    required: true,
    trim: true
  },

  message: {
    type: String,
    required: true,
    trim: true
  },

  type: {
    type: String,
    enum: [
      "lead",
      "deal",
      "task",
      "meeting",
      "email",
      "system",
      "other"
    ],
    default: "system"
  },

  relatedTo: {
    model: {
      type: String,
      enum: ["Account", "Contact", "Lead", "Deal", "Task", "Meeting"],
      default: undefined
    },

    record: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "relatedTo.model",
      default: undefined
    }
  },

  isRead: {
    type: Boolean,
    default: false
  },

  readAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

NotificationSchema.index({
  organization: 1,
  recipient: 1,
  isRead: 1,
  createdAt: -1
});

module.exports = mongoose.model("Notification", NotificationSchema);