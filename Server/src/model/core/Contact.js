// models/Contact.js
const mongoose = require("mongoose");

const ContactSchema = new mongoose.Schema({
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

  jobTitle: {
    type: String,
    trim: true,
    default: ""
  },

  account: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Account",
    default: null
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  contactType: {
    type: String,
    enum: ["customer", "prospect", "partner", "other"],
    default: "prospect"
  },

  status: {
    type: String,
    enum: ["active", "inactive"],
    default: "active"
  },

  source: {
    type: String,
    enum: [
      "website", "referral", "social_media",
      "advertisement", "email", "phone", "other"
    ],
    default: "other"
  },

  address: {
    street: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
    country: { type: String, default: "" },
    postalCode: { type: String, default: "" }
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

ContactSchema.index({ organization: 1, email: 1 });
ContactSchema.index({ organization: 1, account: 1 });
ContactSchema.index({ organization: 1, owner: 1 });

module.exports = mongoose.model("Contact", ContactSchema);