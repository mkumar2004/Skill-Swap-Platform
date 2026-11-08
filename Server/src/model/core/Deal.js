// models/Deal.js
const mongoose = require("mongoose");

const DealSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },

  title: {
    type: String,
    required: true,
    trim: true
  },

  account: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Account",
    default: null
  },

  contact: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Contact",
    default: null
  },

  lead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Lead",
    default: null
  },

  pipeline: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Pipeline",
    required: true
  },

  stage: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },

  amount: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },

  currency: {
    type: String,
    uppercase: true,
    default: "INR"
  },

  status: {
    type: String,
    enum: ["open", "won", "lost"],
    default: "open"
  },

  expectedCloseDate: {
    type: Date,
    default: null
  },

  actualCloseDate: {
    type: Date,
    default: null
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  probability: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },

  lostReason: {
    type: String,
    default: ""
  },

  description: {
    type: String,
    default: ""
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true });

DealSchema.index({ organization: 1, status: 1 });
DealSchema.index({ organization: 1, pipeline: 1, stage: 1 });
DealSchema.index({ organization: 1, owner: 1 });
DealSchema.index({ organization: 1, expectedCloseDate: 1 });

module.exports = mongoose.model("Deal", DealSchema);