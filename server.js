const cds = require('@sap/cds');
const express = require('express');
const path = require('path');

module.exports = cds.server;

// Add static file serving for the app folder
cds.on('bootstrap', (app) => {
    // Add CORS headers first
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
    app.use('/app', express.static(path.join(__dirname, 'app')));

    // Serve static files directly from root for easier access
    app.use(express.static(path.join(__dirname, 'app')));

    // Serve the working enterprise application at the root
    app.get('/', (req, res) => {
        res.sendFile(path.join(__dirname, 'app', 'enterprise.html'));
    });

    // Direct route to enterprise application
    app.get('/enterprise', (req, res) => {
        res.sendFile(path.join(__dirname, 'app', 'enterprise.html'));
    });

    // Route to CDS version
    app.get('/cds', (req, res) => {
        res.sendFile(path.join(__dirname, 'app', 'cds-enterprise.html'));
    });

    console.log('Static file serving configured for /app');
    console.log('App directory:', path.join(__dirname, 'app'));
});

console.log('SAP Process Advisor server configuration loaded');
