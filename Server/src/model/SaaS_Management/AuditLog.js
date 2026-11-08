const mongoose = require("mongoose");

const AuditLogSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },
  action: {
    type: String,
    required: true,
    trim: true
  },
  resourceType: {
    type: String,
    required: true,
    enum: [
      "User",
      "Lead",
      "Contact",
      "Account",
      "Deal",
      "Task",
      "Role",
      "Department",
      "Organization",
      "Subscription",
      "Integration",
      "Other"
    ]
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  changes: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  ipAddress: {
    type: String,
    default: ""
  },
  userAgent: {
    type: String,
    default: ""
  },
  requestId: {
    type: String,
    default: ""
  }
}, {
  timestamps: { createdAt: true, updatedAt: false }
});

AuditLogSchema.index({ organization: 1, createdAt: -1 });
AuditLogSchema.index({ organization: 1, actor: 1, createdAt: -1 });

module.exports = mongoose.model("AuditLog", AuditLogSchema);