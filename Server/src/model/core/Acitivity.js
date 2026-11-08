// models/Activity.js
const mongoose = require("mongoose");

const ActivitySchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },

  type: {
    type: String,
    enum: ["call", "email", "meeting", "sms", "other"],
    required: true
  },

  subject: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    default: ""
  },

  direction: {
    type: String,
    enum: ["inbound", "outbound", "internal"],
    default: "outbound"
  },

  outcome: {
    type: String,
    default: ""
  },

  performedAt: {
    type: Date,
    default: Date.now
  },

  duration: {
    type: Number,
    min: 0,
    default: null
  },

  relatedTo: {
    model: {
      type: String,
      enum: ["Account", "Contact", "Lead", "Deal"],
      required: true
    },

    record: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "relatedTo.model"
    }
  },

  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true });

ActivitySchema.index({ organization: 1, performedAt: -1 });

module.exports = mongoose.model("Activity", ActivitySchema);