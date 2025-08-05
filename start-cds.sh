#!/bin/bash

# SAP Process Advisor - CDS Watch Startup Script
echo "🚀 Starting SAP Process Advisor with CDS Watch..."
echo "📁 Project Directory: $(pwd)"
echo "🔧 Node Version: $(node --version)"
echo "📦 NPM Version: $(npm --version)"

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Check if CDS is available
if ! command -v cds &> /dev/null; then
    echo "⚠️  CDS CLI not found. Installing globally..."
    npm install -g @sap/cds-dk
fi

echo "🎯 Starting CDS Watch on port 4004..."
echo "🌐 Frontend will be available at: http://localhost:4004"
echo "🌐 Enterprise App: http://localhost:4004/enterprise.html"
echo "🌐 API Endpoints: http://localhost:4004/process-advisor"
echo ""
echo "Press Ctrl+C to stop the server"
echo "================================"

# Start CDS Watch
cds watch
