
const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    ownerId: {
        type: String,
        required: true
    },
    request: {
        type: String,
        required: true
    },
    analysis: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    briefText: {
        type: String,
        default: ''
    },
    answeredItems: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    shareToken: {
        type: String,
        unique: true,
        sparse: true
    },
    clientResponses: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    clientApproved: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Project', projectSchema);
