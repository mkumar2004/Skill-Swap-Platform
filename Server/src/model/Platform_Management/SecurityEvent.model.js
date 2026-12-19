const mongoose = require("mongoose");

const SecurityEventSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
    index: true,
  },
  email: {
    type: String,
    lowercase: true,
    trim: true,
    default: "",
    index: true,
  },
  eventType: {
    type: String,
    enum: ["LOGIN", "LOGOUT", "FAILED_LOGIN", "PASSWORD_RESET", "ACCOUNT_LOCKED"],
    required: true,
    index: true,
  },
  status: {
    type: String,
    enum: ["SUCCESS", "FAILED"],
    required: true,
  },
  ipAddress: {
    type: String,
    default: "",
  },
  userAgent: {
    type: String,
    default: "",
  },
  failureReason: {
    type: String,
    default: "",
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

module.exports = mongoose.model("SecurityEvent", SecurityEventSchema);

