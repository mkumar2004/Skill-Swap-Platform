const mongoose = require("mongoose");

const SubscriptionSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    default: null,
    index: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
    index: true
  },
  subscriberType: {
    type: String,
    enum: ["INDIVIDUAL", "ORGANIZATION"],
    default: "ORGANIZATION"
  },
  plan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Plan",
    required: true
  },
  status: {
    type: String,
    enum: [
      "trialing",
      "active",
      "past_due",
      "cancelled",
      "expired",
      "incomplete"
    ],
    default: "incomplete"
  },
  billingInterval: {
    type: String,
    enum: ["monthly", "yearly"],
    required: true
  },
  currentPeriodStart: {
    type: Date,
    required: true
  },
  currentPeriodEnd: {
    type: Date,
    required: true
  },
  trialEndsAt: {
    type: Date,
    default: null
  },
  cancelAtPeriodEnd: {
    type: Boolean,
    default: false
  },
  cancelledAt: {
    type: Date,
    default: null
  },
  paymentProvider: {
    type: String,
    enum: ["razorpay", "stripe", "manual"],
    default: "manual"
  },
  providerCustomerId: {
    type: String,
    default: null
  },
  providerSubscriptionId: {
    type: String,
    default: null
  }
}, { timestamps: true });

module.exports = mongoose.model("Subscription", SubscriptionSchema);