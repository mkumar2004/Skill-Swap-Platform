const mongoose = require("mongoose");

const UsageSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    default: null
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },
  scope: {
    type: String,
    enum: ["PLATFORM", "ORGANIZATION", "USER"],
    default: "ORGANIZATION"
  },
  periodStart: {
    type: Date,
    required: true
  },
  periodEnd: {
    type: Date,
    required: true
  },
  metrics: {
    apiRequests: { type: Number, default: 0, min: 0 },
    aiRequests: { type: Number, default: 0, min: 0 },
    inputTokens: { type: Number, default: 0, min: 0 },
    outputTokens: { type: Number, default: 0, min: 0 },
    storageBytes: { type: Number, default: 0, min: 0 },
    activeUsers: { type: Number, default: 0, min: 0 }
  }
}, { timestamps: true });

UsageSchema.index(
  { organization: 1, periodStart: 1 },
  { unique: true }
);

module.exports = mongoose.model("Usage", UsageSchema);