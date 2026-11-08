// models/EmailTemplate.js
const mongoose = require("mongoose");

const EmailTemplateSchema = new mongoose.Schema({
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

  subject: {
    type: String,
    required: true,
    trim: true
  },

  bodyHtml: {
    type: String,
    required: true
  },

  bodyText: {
    type: String,
    default: ""
  },

  category: {
    type: String,
    enum: [
      "welcome",
      "follow_up",
      "sales",
      "marketing",
      "support",
      "meeting",
      "other"
    ],
    default: "other"
  },

  variables: [{
    type: String,
    trim: true
  }],

  isActive: {
    type: Boolean,
    default: true
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  }
}, { timestamps: true });

EmailTemplateSchema.index(
  { organization: 1, name: 1 },
  { unique: true }
);

module.exports = mongoose.model("EmailTemplate", EmailTemplateSchema);