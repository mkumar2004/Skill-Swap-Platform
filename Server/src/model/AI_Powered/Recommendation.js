const mongoose = require("mongoose");

const RecommendationSchema = new mongoose.Schema({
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
  type: {
    type: String,
    enum: [
      "follow_up",
      "send_email",
      "schedule_meeting",
      "upsell",
      "cross_sell",
      "close_deal",
      "other"
    ],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  priority: {
    type: String,
    enum: ["low", "medium", "high"],
    default: "medium"
  },
  suggestedAction: {
    type: String,
    default: ""
  },
  status: {
    type: String,
    enum: ["pending", "accepted", "rejected", "completed"],
    default: "pending"
  },
  dueAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

RecommendationSchema.index({ organization: 1, status: 1 });

module.exports = mongoose.model("Recommendation", RecommendationSchema);