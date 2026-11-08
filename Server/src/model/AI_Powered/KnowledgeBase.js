const mongoose = require("mongoose");

const KnowledgeBaseSchema = new mongoose.Schema({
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
  sourceType: {
    type: String,
    enum: ["pdf", "docx", "txt", "url", "manual"],
    required: true
  },
  sourceUrl: {
    type: String,
    default: ""
  },
  fileName: {
    type: String,
    default: ""
  },
  status: {
    type: String,
    enum: ["pending", "processing", "ready", "failed"],
    default: "pending"
  },
  chunkCount: {
    type: Number,
    default: 0,
    min: 0
  },
  vectorStore: {
    provider: {
      type: String,
      enum: ["qdrant", "pinecone", "mongodb", "other"],
      default: "qdrant"
    },
    collectionName: {
      type: String,
      default: ""
    }
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  lastSyncedAt: {
    type: Date,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

KnowledgeBaseSchema.index({ organization: 1, status: 1 });

module.exports = mongoose.model("KnowledgeBase", KnowledgeBaseSchema);