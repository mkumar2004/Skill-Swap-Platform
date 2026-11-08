// models/Conversation.js
const mongoose = require("mongoose");

const ConversationSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },

  subject: {
    type: String,
    trim: true,
    default: ""
  },

  channel: {
    type: String,
    enum: ["email", "phone", "whatsapp", "chat", "other"],
    default: "email"
  },

  participants: [{
    type: {
      type: String,
      enum: ["user", "contact"],
      required: true
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    contact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contact",
      default: null
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: ""
    }
  }],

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

  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  status: {
    type: String,
    enum: ["open", "closed", "archived"],
    default: "open"
  },

  lastMessageAt: {
    type: Date,
    default: null
  },

  lastMessagePreview: {
    type: String,
    default: ""
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true });

ConversationSchema.index({ organization: 1, status: 1, lastMessageAt: -1 });
ConversationSchema.index({ organization: 1, assignedTo: 1 });

module.exports = mongoose.model("Conversation", ConversationSchema);