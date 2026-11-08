// models/Email.js
const mongoose = require("mongoose");

const EmailSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },

  conversation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Conversation",
    default: null
  },

  direction: {
    type: String,
    enum: ["inbound", "outbound"],
    required: true
  },

  from: {
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, trim: true, default: "" }
  },

  to: [{
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, default: "" }
  }],

  cc: [{
    email: { type: String, lowercase: true, trim: true },
    name: { type: String, default: "" }
  }],

  bcc: [{
    email: { type: String, lowercase: true, trim: true },
    name: { type: String, default: "" }
  }],

  subject: {
    type: String,
    trim: true,
    default: ""
  },

  bodyText: {
    type: String,
    default: ""
  },

  bodyHtml: {
    type: String,
    default: ""
  },

  status: {
    type: String,
    enum: ["draft", "queued", "sent", "delivered", "failed", "bounced"],
    default: "draft"
  },

  provider: {
    type: String,
    enum: ["smtp", "gmail", "outlook", "other"],
    default: "smtp"
  },

  providerMessageId: {
    type: String,
    default: null
  },

  sentAt: {
    type: Date,
    default: null
  },

  receivedAt: {
    type: Date,
    default: null
  },

  errorMessage: {
    type: String,
    default: ""
  },

  relatedTo: {
    model: {
      type: String,
      enum: ["Account", "Contact", "Lead", "Deal"],
      default: undefined
    },
    record: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "relatedTo.model",
      default: undefined
    }
  },

  sentBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  }
}, { timestamps: true });

EmailSchema.index({ organization: 1, createdAt: -1 });
EmailSchema.index({ organization: 1, conversation: 1 });

module.exports = mongoose.model("Email", EmailSchema);