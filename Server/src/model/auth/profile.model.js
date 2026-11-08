const mongoose = require('mongoose')

const ProfileSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },
    organization: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Organization",
        required: true,
        index: true
    },

    bio: {
        type: String,
        trim: true,
        maxlength: 500,
        default: ""
    },

    phoneNo: {
        type: String,
        trim: true,
        default: ""
    },

    department: {
        type: String,
        enum: [
            "engineering",
            "IT",
            "development",
            "sales",
            "marketing",
            "human_resources",
            "finance",
            "accounting",
            "operations",
            "customer_support",
            "customer_success",
            "business_development",
            "product_management",
            "project_management",
            "quality_assurance",
            "design",
            "legal",
            "administration",
            "research_and_development",
            "procurement",
            "logistics",
            "production",
            "other"
        ],
        default: "other"
    },

    location: {
        city: { type: String, default: "" },
        state: { type: String, default: "" },
        country: { type: String, default: "" }
    },

    language: {
        type: String,
        default: "en"
    },
    isActive: {
        type: Boolean,
        default: true
    }

}, { timestamps: true })

module.exports = mongoose.model("Profile", ProfileSchema)