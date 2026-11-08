const mongoose = require('mongoose')

const PermissionSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },

    resource: {
        type: String,
        required: true
    },

    action: {
        type: String,
        enum: [
            "create",
            "read",
            "update",
            "delete",
            "manage",
            "export",
            "assign"
        ],
        required: true
    },

    description: {
        type: String,
        default: ""
    }

}, { timestamps: true })

module.exports = mongoose.model("Permission", PermissionSchema)