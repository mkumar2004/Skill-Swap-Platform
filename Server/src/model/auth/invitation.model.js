const mongoose = require('mongoose')

const InvitationSchema = new mongoose.Schema({

    organization: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Organization",
        required: true,
        index: true
    },

    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
        match:[/.+\@.+|..+/,"Please enter valid email address"],
    },
    

    invitedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Department",
        default: null
    },

    role: {
        type: String,
        enum: ["admin", "manager", "employee"],
        default: "employee"
    },

    token: {
        type: String,
        required: true,
        unique: true,
        select: false
    },

    status: {
        type: String,
        enum: ["pending", "accepted", "expired", "revoked"],
        default: "pending"
    },

    expiresAt: {
        type: Date,
        required: true
    },

    acceptedAt: {
        type: Date,
        default: null
    }

}, { timestamps: true })

InvitationSchema.index({ organization: 1, email: 1 })

InvitationSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
)

module.exports = mongoose.model("Invitation", InvitationSchema)