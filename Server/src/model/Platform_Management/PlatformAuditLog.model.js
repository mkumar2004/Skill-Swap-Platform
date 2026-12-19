const mongoose = require("mongoose");

const PlatformAuditLogSchema = new mongoose.Schema({
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  action: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  resourceType: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
    index: true,
  },
  description: {
    type: String,
    default: "",
    trim: true,
  },
  changes: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  ipAddress: {
    type: String,
    default: "",
  },
  userAgent: {
    type: String,
    default: "",
  },
  requestId: {
    type: String,
    default: "",
  },
  status: {
    type: String,
    enum: ["SUCCESS", "FAILED"],
    default: "SUCCESS",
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

module.exports = mongoose.model("PlatformAuditLog", PlatformAuditLogSchema);

