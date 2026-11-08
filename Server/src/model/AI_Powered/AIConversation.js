const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ["system", "user", "assistant", "tool"],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

const AIConversationSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  title: {
    type: String,
    trim: true,
    default: "New Conversation"
  },
  messages: [MessageSchema],
  context: {
    lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null },
    contact: { type: mongoose.Schema.Types.ObjectId, ref: "Contact", default: null },
    deal: { type: mongoose.Schema.Types.ObjectId, ref: "Deal", default: null }
  },
  model: {
    type: String,
    default: ""
  },
  isArchived: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

AIConversationSchema.index({ organization: 1, user: 1, updatedAt: -1 });

module.exports = mongoose.model("AIConversation", AIConversationSchema);