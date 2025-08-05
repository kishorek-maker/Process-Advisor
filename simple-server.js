const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

// Add CORS headers
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');

    if (req.method === 'OPTIONS') {
        res.sendStatus(200);
    } else {
        next();
    }
});

// Serve static files from the app directory
app.use(express.static(path.join(__dirname, 'app')));

// Root route - serve the working enterprise application
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'app', 'enterprise.html'));
});

// Enterprise route
app.get('/enterprise', (req, res) => {
    res.sendFile(path.join(__dirname, 'app', 'enterprise.html'));
});

// CDS version route
app.get('/cds', (req, res) => {
    res.sendFile(path.join(__dirname, 'app', 'cds-enterprise.html'));
});

// Advanced version route
app.get('/advanced', (req, res) => {
    res.sendFile(path.join(__dirname, 'app', 'advanced.html'));
});

// Simple version route
app.get('/simple', (req, res) => {
    res.sendFile(path.join(__dirname, 'app', 'simple.html'));
});

// Start the server
app.listen(PORT, () => {
    console.log(`🚀 SAP Process Advisor server running on http://localhost:${PORT}`);
    console.log(`📊 Main Application: http://localhost:${PORT}/enterprise`);
    console.log(`🏠 Root Access: http://localhost:${PORT}/`);
    console.log(`📁 App directory: ${path.join(__dirname, 'app')}`);
});
