const mongoose = require("mongoose");

const PlatformAnnouncementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ["INFO", "MAINTENANCE", "UPDATE", "ALERT"],
      default: "INFO",
    },
    targetAudience: {
      type: String,
      enum: ["ALL", "INDIVIDUAL", "ORGANIZATION"],
      default: "ALL",
    },
    targetOrganizations: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Organization",
      },
    ],
    status: {
      type: String,
      enum: ["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
      index: true,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    scheduledAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "PlatformAnnouncement",
  PlatformAnnouncementSchema
);

