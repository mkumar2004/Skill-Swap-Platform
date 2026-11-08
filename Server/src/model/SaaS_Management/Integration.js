const mongoose = require("mongoose");

const IntegrationSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },
  provider: {
    type: String,
    required: true,
    enum: [
      "google",
      "slack",
      "whatsapp",
      "razorpay",
      "stripe",
      "hubspot",
      "salesforce",
      "custom"
    ]
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  externalAccountId: {
    type: String,
    default: ""
  },
  credentials: {
    accessTokenEncrypted: {
      type: String,
      select: false
    },
    refreshTokenEncrypted: {
      type: String,
      select: false
    },
    apiKeyEncrypted: {
      type: String,
      select: false
    }
  },
  scopes: [{
    type: String
  }],
  config: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  status: {
    type: String,
    enum: ["connected", "disconnected", "expired", "error"],
    default: "disconnected"
  },
  connectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  tokenExpiresAt: {
    type: Date,
    default: null
  },
  lastSyncedAt: {
    type: Date,
    default: null
  },
  lastError: {
    type: String,
    default: ""
  }
}, { timestamps: true });

IntegrationSchema.index({ organization: 1, provider: 1 });

module.exports = mongoose.model("Integration", IntegrationSchema);