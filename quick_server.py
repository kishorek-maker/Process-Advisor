#!/usr/bin/env python3
import http.server
import socketserver
import os
import sys

# Change to app directory
app_dir = '/home/user/process-advisor/app'
os.chdir(app_dir)

PORT = 3000

class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization')
        super().end_headers()

try:
    with socketserver.TCPServer(("", PORT), MyHTTPRequestHandler) as httpd:
        print(f"✅ Server started successfully!")
        print(f"🌐 Application URL: http://localhost:{PORT}/enterprise.html")
        print(f"📁 Serving files from: {app_dir}")
        print(f"🚀 Press Ctrl+C to stop the server")
        httpd.serve_forever()
except Exception as e:
    print(f"❌ Error starting server: {e}")
    sys.exit(1)
