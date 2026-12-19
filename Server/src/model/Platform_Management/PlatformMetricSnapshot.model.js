const mongoose = require("mongoose");

const PlatformMetricSnapshotSchema = new mongoose.Schema({
  period: {
    type: String,
    enum: ["DAILY", "WEEKLY", "MONTHLY"],
    required: true,
    index: true,
  },
  periodStart: {
    type: Date,
    required: true,
    index: true,
  },
  periodEnd: {
    type: Date,
    required: true,
  },
  totalUsers: { type: Number, default: 0, min: 0 },
  individualUsers: { type: Number, default: 0, min: 0 },
  organizations: { type: Number, default: 0, min: 0 },
  totalEmployees: { type: Number, default: 0, min: 0 },
  activeUsers: { type: Number, default: 0, min: 0 },
  newRegistrations: { type: Number, default: 0, min: 0 },
  totalRevenue: { type: Number, default: 0, min: 0 },
  totalSubscriptions: { type: Number, default: 0, min: 0 },
  totalApiRequests: { type: Number, default: 0, min: 0 },
  totalAIRequests: { type: Number, default: 0, min: 0 },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

PlatformMetricSnapshotSchema.index(
  { period: 1, periodStart: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "PlatformMetricSnapshot",
  PlatformMetricSnapshotSchema
);

