#!/usr/bin/env python3
import http.server
import socketserver
import os
import mimetypes

# Set working directory to app folder
os.chdir('/home/user/process-advisor/app')

PORT = 5000

class CustomHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization')
        super().end_headers()
    
    def do_GET(self):
        if self.path == '/':
            self.path = '/enterprise.html'
        return super().do_GET()

try:
    with socketserver.TCPServer(("", PORT), CustomHTTPRequestHandler) as httpd:
        print(f"✅ Server started successfully!")
        print(f"🌐 Application URL: http://localhost:{PORT}/")
        print(f"🌐 Direct URL: http://localhost:{PORT}/enterprise.html")
        print(f"📁 Serving from: {os.getcwd()}")
        httpd.serve_forever()
except Exception as e:
    print(f"❌ Error: {e}")
