const mongoose = require('mongoose')

const OrganizationSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    slug: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    logo: {
        type: String,
        default: ""
    },

    description: {
        type: String,
        default: ""
    },

    // Company Contact Details
    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true
    },

    phoneNo: {
        type: String,
        default: ""
    },

    website: {
        type: String,
        default: ""
    },
    address: {
        street: { type: String, default: "" },
        city: { type: String, default: "" },
        state: { type: String, default: "" },
        country: { type: String, default: "" },
        postalCode: { type: String, default: "" }
    },

    industry: {
        type: String,
        default: ""
    },

    companySize: {
        type: String,
        enum: [
            "1-10",
            "11-50",
            "51-200",
            "201-500",
            "501-1000",
            "1000+"
        ],
        default: "1-10"
    },

    timezone: {
        type: String,
        default: "Asia/Kolkata"
    },
    profileVisibility:{
         type:String ,
        enum:["public","private"],
        default:"public",
    },

    status: {
        type: String,
        enum: ["active", "suspended", "pending"],
        default: "active"
    },

    subscriptionPlan: {
        type: String,
        enum: ["free", "starter", "professional", "enterprise"],
        default: "free"
    },
    isActive: {
        type: Boolean,
        default: true
    }

}, { timestamps: true })

module.exports = mongoose.model("Organization", OrganizationSchema)