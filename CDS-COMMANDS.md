# SAP Process Advisor - CDS Commands

## 🚀 Quick Start Commands

### **Method 1: Using CDS Watch (Recommended)**
```bash
cd /home/user/process-advisor
cds watch
```

### **Method 2: Using NPM Scripts**
```bash
cd /home/user/process-advisor
npm start
```

### **Method 3: Using Startup Script**
```bash
cd /home/user/process-advisor
./start-cds.sh
```

## 🌐 Access URLs

After running `cds watch`, access your application at:

- **Main Application:** `http://localhost:4004/enterprise.html`
- **Landing Page:** `http://localhost:4004/index.html`
- **Advanced Features:** `http://localhost:4004/advanced.html`
- **API Endpoints:** `http://localhost:4004/process-advisor`
- **CDS Index:** `http://localhost:4004`

## 📋 Available NPM Scripts

```bash
npm start          # Start with cds watch
npm run serve      # Start with cds serve
npm run watch      # Start with cds watch
npm run build      # Build the application
npm run deploy     # Deploy the application
```

## 🔧 Development Commands

```bash
# Install dependencies
npm install

# Check CDS version
cds version

# Compile CDS models
cds compile srv/ --to sql

# Deploy to database
cds deploy

# Build for production
cds build
```

## 🎯 For Recruiters Demo

**Single Command to Start:**
```bash
cd /home/user/process-advisor && cds watch
```

**Then open browser to:**
```
http://localhost:4004/enterprise.html
```

## ✅ What CDS Watch Provides

- ✅ **Hot Reload** - Automatic restart on file changes
- ✅ **Database Setup** - Automatic SQLite database creation
- ✅ **API Endpoints** - RESTful APIs for all entities
- ✅ **Static File Serving** - Frontend files served automatically
- ✅ **Development Tools** - Built-in debugging and logging
- ✅ **Service Discovery** - Automatic service registration

## 🚀 Production Deployment

For production, use:
```bash
cds build
cds deploy
cds serve
```
