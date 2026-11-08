const mongoose = require("mongoose");

const LeadScoreSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },
  lead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Lead",
    required: true
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  category: {
    type: String,
    enum: ["cold", "warm", "hot"],
    required: true
  },
  factors: [{
    name: { type: String, required: true },
    impact: {
      type: Number,
      required: true
    },
    explanation: { type: String, default: "" }
  }],
  explanation: {
    type: String,
    default: ""
  },
  modelVersion: {
    type: String,
    default: ""
  },
  scoredAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

LeadScoreSchema.index({ organization: 1, lead: 1, scoredAt: -1 });

module.exports = mongoose.model("LeadScore", LeadScoreSchema);