// models/Pipeline.js
const mongoose = require("mongoose");

const PipelineStageSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  order: {
    type: Number,
    required: true,
    min: 0
  },

  probability: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },

  color: {
    type: String,
    default: "#64748b"
  },

  isWon: {
    type: Boolean,
    default: false
  },

  isLost: {
    type: Boolean,
    default: false
  }
});

const PipelineSchema = new mongoose.Schema({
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

  description: {
    type: String,
    default: ""
  },

  stages: {
    type: [PipelineStageSchema],
    validate: {
      validator: stages => stages.length > 0,
      message: "Pipeline must contain at least one stage"
    }
  },

  isDefault: {
    type: Boolean,
    default: false
  },

  isActive: {
    type: Boolean,
    default: true
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true });

PipelineSchema.index({ organization: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("Pipeline", PipelineSchema);