// models/Task.js
const mongoose = require("mongoose");

const TaskSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },

  title: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    default: ""
  },

  taskType: {
    type: String,
    enum: ["call", "email", "meeting", "follow_up", "todo", "other"],
    default: "todo"
  },

  status: {
    type: String,
    enum: ["pending", "in_progress", "completed", "cancelled"],
    default: "pending"
  },

  priority: {
    type: String,
    enum: ["low", "medium", "high", "urgent"],
    default: "medium"
  },

  dueDate: {
    type: Date,
    default: null
  },

  completedAt: {
    type: Date,
    default: null
  },

  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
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

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }
}, { timestamps: true });

TaskSchema.index({ organization: 1, assignedTo: 1, status: 1 });
TaskSchema.index({ organization: 1, dueDate: 1 });

module.exports = mongoose.model("Task", TaskSchema);