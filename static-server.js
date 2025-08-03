const express = require('express');
const path = require('path');
const app = express();
const port = 3000;

// Enable CORS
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

// Serve the main index.html at the root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'app', 'index.html'));
});

app.listen(port, () => {
    console.log(`Static server running at http://localhost:${port}`);
    console.log(`Serving files from: ${path.join(__dirname, 'app')}`);
});
