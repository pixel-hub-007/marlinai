# 🐳 Marlin Maritime AI - Complete Docker Guide

## 📋 Table of Contents
- [Quick Start](#quick-start)
- [Development Setup](#development-setup)
- [Production Setup](#production-setup)
- [Docker Architecture](#docker-architecture)
- [Configuration](#configuration)
- [Commands Reference](#commands-reference)
- [Troubleshooting](#troubleshooting)
- [Performance Optimization](#performance-optimization)

---

## 🚀 Quick Start

### Prerequisites
- Docker Desktop installed ([Download](https://www.docker.com/products/docker-desktop/))
- Docker Compose v2+ (included with Docker Desktop)

### 1. Clone/Extract Your App
```bash
cd marlin-complete/
```

### 2. Configure Environment
```bash
# Copy environment template
cp .env.example .env

# Edit .env and add your API keys
nano .env  # or use any text editor
```

**Required in `.env`:**
```env
GOOGLE_GEMINI_API_KEY=AIzaSyC_your_actual_key_here
JWT_SECRET_KEY=your_secure_random_32_char_string_here
```

### 3. Start Everything
```bash
# Development mode (with hot reload)
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

**That's it!** Your app is running:
- 🌐 Frontend: http://localhost:3000
- 🔧 Backend: http://localhost:8001
- 🗄️ MongoDB: localhost:27017

---

## 💻 Development Setup

### Development Mode Features
✅ **Hot Reload** - Code changes auto-update  
✅ **Volume Mounts** - Edit files on your computer  
✅ **Debug Mode** - Full error messages  
✅ **Port Access** - All services accessible

### Start Development Environment
```bash
# Start all services
docker-compose up -d

# Start specific service
docker-compose up -d backend

# View logs (follow mode)
docker-compose logs -f backend frontend

# Stop services
docker-compose down

# Stop and remove volumes (fresh start)
docker-compose down -v
```

### Development Workflow
```bash
# 1. Make code changes in your editor
code backend/server.py

# 2. Changes auto-reload (check logs)
docker-compose logs -f backend

# 3. Restart if needed
docker-compose restart backend

# 4. Access services
curl http://localhost:8001/api/
open http://localhost:3000
```

### Development Commands

**Backend:**
```bash
# Enter backend container
docker-compose exec backend bash

# Install new package
docker-compose exec backend pip install package-name
docker-compose exec backend pip freeze > requirements.txt

# Run linting
docker-compose exec backend ruff check .

# View Python logs
docker-compose logs -f backend
```

**Frontend:**
```bash
# Enter frontend container
docker-compose exec frontend sh

# Install new package
docker-compose exec frontend yarn add package-name

# Run tests
docker-compose exec frontend yarn test

# Build for production
docker-compose exec frontend yarn build
```

**MongoDB:**
```bash
# Enter MongoDB shell
docker-compose exec mongodb mongosh marlin_db

# Backup database
docker-compose exec mongodb mongodump --out=/data/backup

# View MongoDB logs
docker-compose logs -f mongodb
```

---

## 🏭 Production Setup

### Production Mode Features
✅ **Optimized Builds** - Multi-stage Docker builds  
✅ **Nginx** - Static file serving with caching  
✅ **Health Checks** - Auto-restart on failure  
✅ **Log Rotation** - Prevent disk space issues  
✅ **Security** - Non-root users, minimal images  

### Prerequisites for Production
```bash
# Generate secure JWT secret
openssl rand -hex 32

# Set MongoDB password
openssl rand -base64 32
```

### Configure Production Environment
```bash
# Create production .env
cp .env.example .env

# Edit with production values
nano .env
```

**Required in production `.env`:**
```env
# REQUIRED
GOOGLE_GEMINI_API_KEY=your_production_gemini_key
JWT_SECRET_KEY=very_long_random_secure_string_min_32_chars
MONGO_ROOT_PASSWORD=secure_random_password_for_mongodb

# OPTIONAL
MONGO_ROOT_USER=admin
EMERGENT_LLM_KEY=your_openai_key_if_using_voice
CORS_ORIGINS=https://yourdomain.com
```

### Deploy Production
```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Start production services
docker-compose -f docker-compose.prod.yml up -d

# Check health
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f
```

### Production Access
- Frontend: http://your-server-ip:80
- Backend: http://your-server-ip:8001 (proxied through frontend)
- MongoDB: Only accessible within Docker network (secure)

### Production Maintenance

**View Container Status:**
```bash
docker-compose -f docker-compose.prod.yml ps
```

**View Logs:**
```bash
# All services
docker-compose -f docker-compose.prod.yml logs -f

# Specific service
docker-compose -f docker-compose.prod.yml logs -f backend

# Last 100 lines
docker-compose -f docker-compose.prod.yml logs --tail=100
```

**Restart Services:**
```bash
# Restart all
docker-compose -f docker-compose.prod.yml restart

# Restart specific
docker-compose -f docker-compose.prod.yml restart backend
```

**Update Application:**
```bash
# Pull latest code
git pull

# Rebuild and restart
docker-compose -f docker-compose.prod.yml up -d --build

# Or with zero downtime
docker-compose -f docker-compose.prod.yml up -d --no-deps --build backend
```

**Backup Database:**
```bash
# Create backup
docker-compose -f docker-compose.prod.yml exec mongodb \
  mongodump --out=/data/backup/$(date +%Y%m%d)

# Copy to host
docker cp marlin-mongodb-prod:/data/backup ./backups/
```

**Restore Database:**
```bash
# Copy backup to container
docker cp ./backups/20260326 marlin-mongodb-prod:/data/restore/

# Restore
docker-compose -f docker-compose.prod.yml exec mongodb \
  mongorestore /data/restore/20260326
```

---

## 🏗️ Docker Architecture

### Container Overview

```
┌─────────────────────────────────────────────┐
│         Marlin Docker Architecture          │
├─────────────────────────────────────────────┤
│                                             │
│  ┌─────────────┐     ┌──────────────┐     │
│  │  Frontend   │────▶│   Backend    │     │
│  │  (React)    │     │   (FastAPI)  │     │
│  │  Port: 3000 │     │   Port: 8001 │     │
│  └─────────────┘     └──────┬───────┘     │
│         │                    │              │
│         │                    │              │
│         │            ┌───────▼────────┐    │
│         │            │    MongoDB     │    │
│         │            │   Port: 27017  │    │
│         │            └────────────────┘    │
│         │                                   │
│         └──────────[Network: marlin-network]│
│                                             │
└─────────────────────────────────────────────┘
```

### Services

#### 1. **MongoDB** (`mongodb`)
- **Image:** `mongo:7`
- **Purpose:** Database for users, messages, sessions, feedback
- **Ports:** 27017 (dev), 127.0.0.1:27017 (prod)
- **Volumes:** `mongo-data`, `mongo-config`
- **Health Check:** MongoDB ping command

#### 2. **Backend** (`backend`)
- **Image:** Python 3.11 slim (custom Dockerfile)
- **Purpose:** FastAPI REST API
- **Ports:** 8001
- **Dependencies:** MongoDB
- **Health Check:** HTTP GET `/api/`
- **Features:**
  - Multi-stage build
  - Non-root user
  - Hot reload (dev)
  - Optimized layers

#### 3. **Frontend** (`frontend`)
- **Image:** Node 18 Alpine (dev), Nginx Alpine (prod)
- **Purpose:** React web application
- **Ports:** 3000 (dev), 80 (prod)
- **Dependencies:** Backend
- **Features:**
  - Multi-stage build
  - Development server (dev)
  - Nginx static serving (prod)
  - Gzip compression (prod)

### Networks
- **Development:** `marlin-network` (bridge)
- **Production:** `marlin-network-prod` (bridge)
- All containers communicate via service names

### Volumes
- **mongo-data:** MongoDB database files
- **mongo-config:** MongoDB configuration
- **backend-cache:** Python cache (dev)
- **frontend-cache:** Node cache (dev)

---

## ⚙️ Configuration

### Environment Variables

#### Backend (`backend/.env`)
```env
# MongoDB
MONGO_URL=mongodb://mongodb:27017
DB_NAME=marlin_db

# API Keys
GOOGLE_GEMINI_API_KEY=your_key
EMERGENT_LLM_KEY=your_openai_key

# Security
JWT_SECRET_KEY=your_secret
CORS_ORIGINS=*  # or specific domain
```

#### Frontend (`frontend/.env`)
```env
# Backend API URL
REACT_APP_BACKEND_URL=http://localhost:8001
```

### Docker Compose Files

**Development (`docker-compose.yml`):**
- Hot reload enabled
- All ports exposed
- Volume mounts for live editing
- Debug logging

**Production (`docker-compose.prod.yml`):**
- Optimized builds
- Restricted port exposure
- No volume mounts
- Production logging
- Health checks
- Restart policies

### Customizing Services

**Change Ports:**
```yaml
# In docker-compose.yml
services:
  frontend:
    ports:
      - "3001:3000"  # Change 3001 to your preferred port
```

**Add Environment Variable:**
```yaml
services:
  backend:
    environment:
      - NEW_VARIABLE=value
```

**Increase Memory:**
```yaml
services:
  backend:
    deploy:
      resources:
        limits:
          memory: 2G
```

---

## 📚 Commands Reference

### Starting Services
```bash
# Development
docker-compose up -d                    # Start detached
docker-compose up                       # Start with logs
docker-compose up backend               # Start specific service

# Production
docker-compose -f docker-compose.prod.yml up -d
```

### Stopping Services
```bash
docker-compose down                     # Stop services
docker-compose down -v                  # Stop and remove volumes
docker-compose stop                     # Stop without removing
docker-compose kill                     # Force stop
```

### Viewing Logs
```bash
docker-compose logs                     # All logs
docker-compose logs -f                  # Follow logs
docker-compose logs -f backend          # Specific service
docker-compose logs --tail=50 backend   # Last 50 lines
```

### Executing Commands
```bash
# Enter container shell
docker-compose exec backend bash
docker-compose exec frontend sh
docker-compose exec mongodb mongosh

# Run one-time command
docker-compose exec backend pip list
docker-compose exec frontend yarn --version
```

### Building & Rebuilding
```bash
docker-compose build                    # Build all images
docker-compose build --no-cache         # Build from scratch
docker-compose up -d --build            # Rebuild and start
```

### Health & Status
```bash
docker-compose ps                       # Service status
docker-compose top                      # Running processes
docker ps                               # All containers
docker stats                            # Resource usage
```

### Cleaning Up
```bash
# Remove stopped containers
docker-compose down

# Remove everything including volumes
docker-compose down -v

# Remove unused Docker resources
docker system prune -a

# Remove specific volume
docker volume rm marlin_mongo-data
```

---

## 🐛 Troubleshooting

### Common Issues

#### **1. Port Already in Use**
```bash
# Find what's using port 3000
lsof -i :3000

# Change port in docker-compose.yml
ports:
  - "3001:3000"
```

#### **2. MongoDB Connection Failed**
```bash
# Check MongoDB is running
docker-compose ps mongodb

# Check logs
docker-compose logs mongodb

# Restart MongoDB
docker-compose restart mongodb

# Test connection
docker-compose exec backend python -c "from pymongo import MongoClient; print(MongoClient('mongodb://mongodb:27017').server_info())"
```

#### **3. Backend Not Starting**
```bash
# View error logs
docker-compose logs backend

# Check environment variables
docker-compose exec backend env | grep MONGO

# Restart with fresh build
docker-compose down
docker-compose up -d --build backend
```

#### **4. Frontend Can't Connect to Backend**
```bash
# Check REACT_APP_BACKEND_URL
docker-compose exec frontend env | grep REACT_APP

# Verify backend is accessible
curl http://localhost:8001/api/

# Check network
docker network inspect marlin_marlin-network
```

#### **5. Hot Reload Not Working**
```bash
# For frontend (React)
# Add to docker-compose.yml:
environment:
  - CHOKIDAR_USEPOLLING=true
  - WATCHPACK_POLLING=true

# For backend (FastAPI)
# Command already includes --reload flag
```

#### **6. Out of Disk Space**
```bash
# Check Docker disk usage
docker system df

# Clean up
docker system prune -a
docker volume prune

# Remove unused images
docker image prune -a
```

#### **7. Permission Denied**
```bash
# On Linux, add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Or use sudo
sudo docker-compose up -d
```

### Debug Mode

**Enable verbose logging:**
```bash
# In docker-compose.yml, add:
environment:
  - DEBUG=true
  - LOG_LEVEL=DEBUG
```

**View detailed container info:**
```bash
docker inspect marlin-backend
```

**Access container filesystem:**
```bash
docker-compose exec backend ls -la /app
docker-compose exec backend cat /app/.env
```

---

## ⚡ Performance Optimization

### Build Optimization

**Use Build Cache:**
```bash
# Build with cache
docker-compose build

# Build from scratch (slower)
docker-compose build --no-cache
```

**Multi-stage Builds:**
Already implemented in `frontend/Dockerfile`:
- Stage 1: Build React app
- Stage 2: Serve with Nginx (production)

### Runtime Optimization

**Resource Limits:**
```yaml
# In docker-compose.yml
services:
  backend:
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 1G
        reservations:
          memory: 512M
```

**Healthcheck Tuning:**
```yaml
healthcheck:
  interval: 60s      # Check every 60s instead of 30s
  timeout: 10s
  retries: 3
  start_period: 60s  # Wait 60s before first check
```

### Database Optimization

**MongoDB Indexes:**
```bash
docker-compose exec mongodb mongosh marlin_db --eval '
  db.messages.createIndex({ session_id: 1 });
  db.messages.createIndex({ user_id: 1 });
  db.sessions.createIndex({ user_id: 1, updated_at: -1 });
  db.feedback.createIndex({ session_id: 1 });
'
```

**MongoDB Memory:**
```yaml
# In docker-compose.yml
mongodb:
  command: mongod --wiredTigerCacheSizeGB 1
```

### Network Optimization

**Use Host Network (Linux only):**
```yaml
services:
  backend:
    network_mode: host
```

**DNS Caching:**
```yaml
services:
  backend:
    dns:
      - 8.8.8.8
      - 8.8.4.4
```

---

## 🔒 Security Best Practices

### Production Security

1. **Use Secrets for Sensitive Data:**
```yaml
services:
  backend:
    secrets:
      - gemini_api_key
secrets:
  gemini_api_key:
    file: ./secrets/gemini_key.txt
```

2. **Limit Container Capabilities:**
```yaml
services:
  backend:
    cap_drop:
      - ALL
    cap_add:
      - NET_BIND_SERVICE
```

3. **Use Read-Only Filesystem:**
```yaml
services:
  backend:
    read_only: true
    tmpfs:
      - /tmp
```

4. **Network Isolation:**
```yaml
services:
  mongodb:
    networks:
      - database
  backend:
    networks:
      - database
      - web
  frontend:
    networks:
      - web
```

5. **Keep Images Updated:**
```bash
docker-compose pull
docker-compose up -d
```

---

## 📊 Monitoring

### View Resource Usage
```bash
# Real-time stats
docker stats

# Specific container
docker stats marlin-backend
```

### Log Management
```bash
# View log size
docker-compose logs --timestamps | wc -l

# Clear logs
docker-compose down
docker system prune -a
```

### Health Monitoring
```bash
# Check health status
docker-compose ps

# View health check logs
docker inspect marlin-backend | grep -A 10 Health
```

---

## 🚀 Deployment Options

### Deploy to Cloud

#### **AWS EC2:**
1. Launch EC2 instance (Ubuntu 22.04)
2. Install Docker & Docker Compose
3. Clone your repo
4. Run `docker-compose -f docker-compose.prod.yml up -d`

#### **DigitalOcean:**
1. Create Droplet
2. Use Docker Marketplace image
3. Deploy with docker-compose

#### **Railway:**
1. Connect GitHub repo
2. Railway auto-detects Dockerfile
3. Set environment variables in dashboard

### CI/CD Integration

**GitHub Actions Example:**
```yaml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to server
        run: |
          ssh user@server "cd /app && git pull && docker-compose -f docker-compose.prod.yml up -d --build"
```

---

## 📖 Additional Resources

- **Docker Documentation:** https://docs.docker.com/
- **Docker Compose Reference:** https://docs.docker.com/compose/
- **FastAPI in Docker:** https://fastapi.tiangolo.com/deployment/docker/
- **React Docker Best Practices:** https://create-react-app.dev/docs/deployment/#docker

---

## 🆘 Need Help?

**Common Commands Quick Reference:**
```bash
# Start everything
docker-compose up -d

# View logs
docker-compose logs -f

# Restart service
docker-compose restart backend

# Enter container
docker-compose exec backend bash

# Stop everything
docker-compose down

# Fresh start
docker-compose down -v && docker-compose up -d --build
```

**Still stuck?** Check:
1. All API keys in `.env`
2. No port conflicts (`lsof -i :3000`)
3. Docker daemon running (`docker ps`)
4. Firewall allows Docker ports

---

**🎉 Happy Dockerizing! 🐳**
