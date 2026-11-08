const mongoose = require("mongoose");

const PlanSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    enum: ["free", "starter", "professional", "enterprise"]
  },
  description: {
    type: String,
    default: ""
  },
  price: {
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" }
  },
  billingInterval: {
    type: String,
    enum: ["monthly", "yearly", "custom"],
    default: "monthly"
  },
  limits: {
    users: { type: Number, default: 1 },
    contacts: { type: Number, default: 100 },
    leads: { type: Number, default: 100 },
    aiRequests: { type: Number, default: 50 },
    storageGB: { type: Number, default: 1 }
  },
  features: [{
    type: String,
    trim: true
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  isPublic: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.model("Plan", PlanSchema);