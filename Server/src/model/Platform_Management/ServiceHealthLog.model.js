const mongoose = require("mongoose");

const ServiceHealthLogSchema = new mongoose.Schema({
  serviceName: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  serviceType: {
    type: String,
    enum: ["API", "DATABASE", "EMAIL", "STORAGE", "PAYMENT"],
    required: true,
    index: true,
  },
  status: {
    type: String,
    enum: ["HEALTHY", "DEGRADED", "DOWN"],
    required: true,
    index: true,
  },
  responseTime: {
    type: Number,
    default: 0,
    min: 0,
  },
  errorMessage: {
    type: String,
    default: "",
  },
  checkedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
});

module.exports = mongoose.model("ServiceHealthLog", ServiceHealthLogSchema);

