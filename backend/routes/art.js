const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { body, validationResult } = require('express-validator');
const Art = require('../models/Art');
const auth = require('../middleware/auth');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'art-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|glb|gltf/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype) || 
                        file.mimetype === 'model/gltf-binary' ||
                        file.mimetype === 'model/gltf+json';
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only image and 3D model files are allowed!'));
        }
    }
});

// @route   POST /api/art/place
// @desc    Place a new art installation (Admin only)
// @access  Private
router.post('/place', auth, upload.single('artFile'), async (req, res) => {
    // Check if user is admin
    if (!req.user.isAdmin) {
        return res.status(403).json({ message: 'Admin access required' });
    }

    try {
        const { title, artist, description, artType, scale, latitude, longitude } = req.body;

        // Validate required fields
        if (!title || !artist || !description || !artType || !latitude || !longitude) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        if (!req.file) {
            return res.status(400).json({ message: 'Art file is required' });
        }

        // Create art installation
        const art = new Art({
            title,
            artist,
            description,
            artType,
            fileUrl: `/uploads/${req.file.filename}`,
            scale: parseFloat(scale) || 2,
            location: {
                type: 'Point',
                coordinates: [parseFloat(longitude), parseFloat(latitude)]
            },
            placedBy: req.user.userId
        });

        await art.save();

        res.status(201).json({
            message: 'Art placed successfully',
            art
        });
    } catch (error) {
        console.error('Place art error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   GET /api/art/nearby
// @desc    Get nearby art installations
// @access  Private
router.get('/nearby', auth, async (req, res) => {
    try {
        // Get all art installations (in production, you'd filter by location)
        const artList = await Art.find().sort({ createdAt: -1 });
        res.json(artList);
    } catch (error) {
        console.error('Get nearby art error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   GET /api/art/list
// @desc    Get all art installations
// @access  Private
router.get('/list', auth, async (req, res) => {
    try {
        const artList = await Art.find()
            .populate('placedBy', 'name email')
            .sort({ createdAt: -1 });
        
        res.json(artList);
    } catch (error) {
        console.error('Get art list error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   DELETE /api/art/:id
// @desc    Delete an art installation (Admin only)
// @access  Private
router.delete('/:id', auth, async (req, res) => {
    // Check if user is admin
    if (!req.user.isAdmin) {
        return res.status(403).json({ message: 'Admin access required' });
    }

    try {
        const art = await Art.findById(req.params.id);
        
        if (!art) {
            return res.status(404).json({ message: 'Art not found' });
        }

        // Delete the file
        const filePath = path.join(__dirname, '../..', art.fileUrl);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        await Art.findByIdAndDelete(req.params.id);

        res.json({ message: 'Art deleted successfully' });
    } catch (error) {
        console.error('Delete art error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
