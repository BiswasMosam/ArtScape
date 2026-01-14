const mongoose = require('mongoose');

const artSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    artist: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    artType: {
        type: String,
        enum: ['image', '3d'],
        required: true
    },
    fileUrl: {
        type: String,
        required: true
    },
    scale: {
        type: Number,
        required: true,
        default: 2
    },
    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            required: true
        }
    },
    placedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Create geospatial index for location-based queries
artSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Art', artSchema);
