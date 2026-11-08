const mongoose = require("mongoose");

const AIInsightSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },
  relatedTo: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: "relatedToModel"
  },
  relatedToModel: {
    type: String,
    enum: ["Lead", "Contact", "Account", "Deal"],
    required: true
  },
  insightType: {
    type: String,
    enum: [
      "customer_behavior",
      "purchase_intent",
      "churn_risk",
      "sales_opportunity",
      "engagement",
      "general"
    ],
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  confidence: {
    type: Number,
    min: 0,
    max: 1,
    default: null
  },
  priority: {
    type: String,
    enum: ["low", "medium", "high", "critical"],
    default: "medium"
  },
  status: {
    type: String,
    enum: ["new", "reviewed", "dismissed", "actioned"],
    default: "new"
  },
  generatedAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

AIInsightSchema.index({ organization: 1, relatedTo: 1 });

module.exports = mongoose.model("AIInsight", AIInsightSchema);