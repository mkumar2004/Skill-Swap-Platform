// models/Note.js
const mongoose = require("mongoose");

const NoteSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },

  title: {
    type: String,
    trim: true,
    default: ""
  },

  content: {
    type: String,
    required: true,
    trim: true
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

  visibility: {
    type: String,
    enum: ["private", "organization"],
    default: "organization"
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  }
}, { timestamps: true });

NoteSchema.index({ organization: 1, createdAt: -1 });

module.exports = mongoose.model("Note", NoteSchema);