const mongoose = require('mongoose')

const DepartmentSchema = new mongoose.Schema({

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
        trim: true,
        default: ""
    },

    manager: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },

    employees: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],

    isActive: {
        type: Boolean,
        default: true
    }

}, { timestamps: true })

// Prevent duplicate department names within one company
DepartmentSchema.index(
    { organization: 1, name: 1 },
    { unique: true }
)

module.exports = mongoose.model("Department", DepartmentSchema)