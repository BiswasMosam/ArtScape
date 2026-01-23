const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// Avoid stale JS/CSS being cached during rapid deployments
app.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (uploaded art)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Serve frontend
app.use(express.static(path.join(__dirname, '..')));

// Database connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/artscape';

mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => console.log('✅ Connected to MongoDB'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// Routes
const authRoutes = require('./routes/auth');
const artRoutes = require('./routes/art');

// Mount API routes with /ArtScape prefix
app.use('/ArtScape/api/auth', authRoutes);
app.use('/ArtScape/api/art', artRoutes);

// Also mount without prefix for backward compatibility
app.use('/api/auth', authRoutes);
app.use('/api/art', artRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'ArtScape API is running' });
});

app.get('/ArtScape/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'ArtScape API is running' });
});

// Fallback to serve index.html for all non-API routes
app.get('*', (req, res) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ArtScape/api')) {
        return res.status(404).json({ message: 'Not Found' });
    }

    res.sendFile(path.join(__dirname, '../index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        message: 'Something went wrong!', 
        error: process.env.NODE_ENV === 'development' ? err.message : undefined 
    });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 ArtScape server running on http://localhost:${PORT}`);
    console.log(`📱 Frontend available at http://localhost:${PORT}`);
});
