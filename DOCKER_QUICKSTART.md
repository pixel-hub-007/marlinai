# 🐳 Docker Quick Start

## 📦 What You Get

Your Marlin app now has **complete Docker support**:

✅ **Development Mode** - Hot reload, debugging, live editing  
✅ **Production Mode** - Optimized, secure, scalable  
✅ **Auto Setup** - MongoDB, Backend, Frontend - all automated  
✅ **Helper Scripts** - Simple commands for everything  

---

## 🚀 Quick Start (3 Steps!)

### 1. Install Docker
Download Docker Desktop: https://www.docker.com/products/docker-desktop/

### 2. Configure
```bash
cd marlin-complete/

# Copy environment template
cp .env.example .env

# Edit and add your keys
nano .env
```

**Required in `.env`:**
```env
GOOGLE_GEMINI_API_KEY=your_key_here
JWT_SECRET_KEY=your_secret_here  # generate: openssl rand -hex 32
```

### 3. Start!
```bash
# Option A: Using helper script
./docker-dev.sh up

# Option B: Using docker-compose
docker-compose up -d

# Option C: Using Makefile
make dev-up
```

**Your app is running!**
- Frontend: http://localhost:3000
- Backend: http://localhost:8001
- MongoDB: localhost:27017

---

## 📚 Helper Scripts

### Development: `./docker-dev.sh`
```bash
./docker-dev.sh up         # Start everything
./docker-dev.sh logs       # View logs
./docker-dev.sh shell      # Enter backend shell
./docker-dev.sh down       # Stop
./docker-dev.sh help       # Show all commands
```

### Production: `./docker-prod.sh`
```bash
./docker-prod.sh deploy    # Deploy production
./docker-prod.sh backup    # Backup database
./docker-prod.sh update    # Update app
./docker-prod.sh logs      # View logs
./docker-prod.sh help      # Show all commands
```

### Makefile: `make`
```bash
make dev-up               # Start dev
make dev-logs             # View logs
make prod-up              # Deploy prod
make backup               # Backup DB
make help                 # Show all commands
```

---

## 🎯 Common Tasks

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
```

### Restart Services
```bash
# Restart all
docker-compose restart

# Restart specific
docker-compose restart backend
```

### Enter Container Shell
```bash
# Backend
docker-compose exec backend bash

# Frontend
docker-compose exec frontend sh

# MongoDB
docker-compose exec mongodb mongosh marlin_db
```

### Install New Package
```bash
# Backend (Python)
docker-compose exec backend pip install package-name
docker-compose exec backend pip freeze > requirements.txt
docker-compose restart backend

# Frontend (Node)
docker-compose exec frontend yarn add package-name
docker-compose restart frontend
```

### Stop Everything
```bash
docker-compose down

# Stop and remove volumes (fresh start)
docker-compose down -v
```

---

## 🏭 Production Deployment

### Configure Production
```bash
cp .env.example .env
nano .env
```

**Add production values:**
```env
GOOGLE_GEMINI_API_KEY=your_production_key
JWT_SECRET_KEY=your_secure_64_char_random_string
MONGO_ROOT_PASSWORD=your_secure_mongodb_password
CORS_ORIGINS=https://yourdomain.com
```

### Deploy
```bash
# Using helper script
./docker-prod.sh deploy

# Or directly
docker-compose -f docker-compose.prod.yml up -d --build
```

### Maintenance
```bash
# Backup database
./docker-prod.sh backup

# View logs
./docker-prod.sh logs

# Update app
./docker-prod.sh update

# Check health
./docker-prod.sh health
```

---

## 📖 Documentation

- **Complete Guide:** Read `DOCKER_GUIDE.md`
- **Troubleshooting:** Check `DOCKER_GUIDE.md` → Troubleshooting section
- **Advanced Config:** See `DOCKER_GUIDE.md` → Configuration section

---

## 🐛 Troubleshooting Quick Fixes

### Port Already in Use
```bash
# Change port in docker-compose.yml
ports:
  - "3001:3000"  # Use 3001 instead
```

### Can't Connect to MongoDB
```bash
# Restart MongoDB
docker-compose restart mongodb

# Check logs
docker-compose logs mongodb
```

### Changes Not Reflecting
```bash
# Rebuild and restart
docker-compose up -d --build
```

### Out of Space
```bash
# Clean up
docker system prune -a
```

---

## 🎉 That's It!

Your Marlin app is now fully Dockerized!

**Need more help?** Read the complete `DOCKER_GUIDE.md` for:
- Architecture diagrams
- Performance optimization
- Security best practices
- CI/CD integration
- Cloud deployment guides

**Happy sailing! 🌊⚓**
