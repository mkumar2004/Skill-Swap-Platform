// models/Attachment.js
const mongoose = require("mongoose");

const AttachmentSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
    index: true
  },

  fileName: {
    type: String,
    required: true,
    trim: true
  },

  originalName: {
    type: String,
    required: true,
    trim: true
  },

  mimeType: {
    type: String,
    required: true
  },

  size: {
    type: Number,
    required: true,
    min: 0
  },

  storageProvider: {
    type: String,
    enum: ["cloudinary", "s3", "other"],
    required: true
  },

  storageKey: {
    type: String,
    required: true
  },

  fileUrl: {
    type: String,
    required: true
  },

  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  relatedTo: {
    model: {
      type: String,
      enum: [
        "Account", "Contact", "Lead", "Deal",
        "Email", "Conversation", "Task", "Meeting"
      ],
      required: true
    },

    record: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "relatedTo.model"
    }
  },

  isDeleted: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

AttachmentSchema.index({ organization: 1, uploadedBy: 1 });
AttachmentSchema.index({ organization: 1, "relatedTo.model": 1, "relatedTo.record": 1 });

module.exports = mongoose.model("Attachment", AttachmentSchema);