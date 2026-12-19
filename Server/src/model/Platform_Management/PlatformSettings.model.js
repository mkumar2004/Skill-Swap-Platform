const mongoose = require("mongoose");

const PlatformSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    category: {
      type: String,
      enum: ["GENERAL", "SECURITY", "REGISTRATION", "SUBSCRIPTION", "NOTIFICATION"],
      required: true,
      index: true,
    },
    description: {
      type: String,
      default: "",
    },
    isEditable: {
      type: Boolean,
      default: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PlatformSettings", PlatformSettingsSchema);

