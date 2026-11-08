// models/Account.js
const mongoose = require("mongoose");

const AccountSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },

  name: {
    type: String,
    required: true,
    trim: true
  },

  website: {
    type: String,
    trim: true,
    default: ""
  },

  industry: {
    type: String,
    trim: true,
    default: ""
  },

  accountType: {
    type: String,
    enum: ["prospect", "customer", "partner", "vendor", "other"],
    default: "prospect"
  },

  phone: {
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

  address: {
    street: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
    country: { type: String, default: "" },
    postalCode: { type: String, default: "" }
  },

  annualRevenue: {
    type: Number,
    min: 0,
    default: null
  },

  employeeCount: {
    type: Number,
    min: 0,
    default: null
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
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

AccountSchema.index({ organization: 1, name: 1 });
AccountSchema.index({ organization: 1, owner: 1 });

module.exports = mongoose.model("Account", AccountSchema);