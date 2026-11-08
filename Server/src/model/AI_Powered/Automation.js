const mongoose = require("mongoose");

const AutomationSchema = new mongoose.Schema({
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
  trigger: {
    event: {
      type: String,
      enum: [
        "lead.created",
        "lead.updated",
        "lead.status_changed",
        "deal.created",
        "deal.stage_changed",
        "contact.created",
        "task.due"
      ],
      required: true
    },
    conditions: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  actions: [{
    type: {
      type: String,
      enum: [
        "create_task",
        "send_email",
        "send_notification",
        "assign_lead",
        "update_status",
        "ai_generate",
        "webhook"
      ],
      required: true
    },
    config: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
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
  lastExecutedAt: {
    type: Date,
    default: null
  },
  executionCount: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

AutomationSchema.index({ organization: 1, isActive: 1 });

module.exports = mongoose.model("Automation", AutomationSchema);