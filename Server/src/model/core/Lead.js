// models/Lead.js
const mongoose = require("mongoose");

const LeadSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },

  firstName: {
    type: String,
    required: true,
    trim: true
  },

  lastName: {
    type: String,
    trim: true,
    default: ""
  },

  email: {
    type: String,
    lowercase: true,
    trim: true,
    default: ""
  },

  phone: {
    type: String,
    trim: true,
    default: ""
  },

  companyName: {
    type: String,
    trim: true,
    default: ""
  },

  jobTitle: {
    type: String,
    trim: true,
    default: ""
  },

  source: {
    type: String,
    enum: [
      "website", "referral", "social_media",
      "advertisement", "email", "phone", "event", "other"
    ],
    default: "other"
  },

  status: {
    type: String,
    enum: [
      "new", "contacted", "qualified",
      "unqualified", "converted"
    ],
    default: "new"
  },

  rating: {
    type: String,
    enum: ["hot", "warm", "cold"],
    default: "warm"
  },

  estimatedValue: {
    type: Number,
    min: 0,
    default: 0
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  convertedAt: {
    type: Date,
    default: null
  },

  convertedContact: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Contact",
    default: null
  },

  convertedAccount: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Account",
    default: null
  },

  convertedDeal: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Deal",
    default: null
  },

  description: {
    type: String,
    trim: true,
    default: ""
  },

  isArchived: {
    type: Boolean,
    default: false
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true });

LeadSchema.index({ organization: 1, status: 1 });
LeadSchema.index({ organization: 1, owner: 1 });
LeadSchema.index({ organization: 1, email: 1 });

module.exports = mongoose.model("Lead", LeadSchema);