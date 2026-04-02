# 🚢 Marlin Maritime AI - Complete Setup Guide

## 📍 **WHERE YOU ARE NOW**

✅ **Extraction Complete!** Your app is packaged in `/tmp/marlin-complete/`

---

## 📥 **STEP 1: Download Your Code**

### **In Emergent Platform:**
1. Look for the **"Download"** or **"Export"** button in your Emergent interface
2. Download the files from `/tmp/marlin-complete/` to your computer
3. Extract the ZIP file to a folder (e.g., `~/marlin-app/`)

**OR** if you have terminal access here, you can:
```bash
# Create a zip file
cd /tmp && tar -czf marlin-app.tar.gz marlin-complete/
# Then download marlin-app.tar.gz
```

---

## 🔑 **STEP 2: Get Your API Keys** (Required!)

### **2a. Google Gemini API Key** (REQUIRED for chat)
1. Go to: https://aistudio.google.com/apikey
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Copy the key (starts with `AIza...`)

**Cost:** FREE tier includes:
- 15 requests per minute
- 1,500 requests per day
- 1 million tokens per day

### **2b. OpenAI API Key** (OPTIONAL - only for voice transcription)
1. Go to: https://platform.openai.com/api-keys
2. Sign in/create account
3. Click **"Create new secret key"**
4. Copy the key (starts with `sk-...`)

**Cost:** Pay-as-you-go (Whisper is very cheap, ~$0.006 per minute of audio)

**Note:** Voice feature is optional. Skip this if you don't need voice transcription.

---

## 🗄️ **STEP 3: MongoDB Setup** (Choose ONE option)

MongoDB stores your users, chat messages, and session data.

### **Option A: Use Docker (EASIEST - Recommended!)**
✅ **No manual MongoDB installation needed!**

The `docker-compose.yml` file includes MongoDB automatically.

**Requirements:**
- Install Docker Desktop: https://www.docker.com/products/docker-desktop/

**That's it!** MongoDB will start automatically with your app (see Step 4).

---

### **Option B: MongoDB Atlas (FREE Cloud Database)**
✅ **Great for production, no local installation**

1. Go to: https://www.mongodb.com/cloud/atlas/register
2. Create a free account
3. Create a **FREE M0 cluster** (512MB storage, perfect for this app)
4. Click **"Connect"** → **"Connect your application"**
5. Copy the connection string (looks like: `mongodb+srv://user:password@cluster.mongodb.net/`)
6. Replace `<password>` with your actual password
7. Use this as your `MONGO_URL` in `.env`

**Example:**
```env
MONGO_URL=mongodb+srv://myuser:mypass123@cluster0.abc123.mongodb.net/?retryWrites=true&w=majority
```

---

### **Option C: Install MongoDB Locally**
📦 For advanced users who want local installation

**Mac:**
```bash
brew tap mongodb/brew
brew install mongodb-community@7.0
brew services start mongodb-community@7.0
```

**Ubuntu/Debian:**
```bash
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
```

**Windows:** Download installer from https://www.mongodb.com/try/download/community

**Connection URL:** `mongodb://localhost:27017`

---

## ⚙️ **STEP 4: Configure Your App**

Navigate to your extracted folder:
```bash
cd ~/marlin-app/marlin-complete/  # Or wherever you extracted it
```

### **4a. Configure Backend**
```bash
cd backend
cp .env.template .env
nano .env  # Or use any text editor (VS Code, TextEdit, Notepad++)
```

**Edit `.env` file:**
```env
# MongoDB - Choose based on Step 3
MONGO_URL=mongodb://localhost:27017           # Docker/Local
# OR
MONGO_URL=mongodb+srv://user:pass@cluster... # MongoDB Atlas

DB_NAME=marlin_db

# Add your Gemini API key (REQUIRED)
GOOGLE_GEMINI_API_KEY=AIzaSyC_your_actual_key_here

# Add OpenAI key (OPTIONAL - only if you want voice features)
EMERGENT_LLM_KEY=sk-proj-your_actual_key_here
```

**Save the file!**

### **4b. Configure Frontend**
```bash
cd ../frontend
cp .env.template .env
nano .env
```

**Edit `.env` file:**
```env
# For local development:
REACT_APP_BACKEND_URL=http://localhost:8001
```

**Save the file!**

---

## 🚀 **STEP 5: Run Your App**

### **Option A: Docker (Recommended for beginners)**

```bash
# From the marlin-complete/ directory
docker-compose up -d

# Check if everything is running
docker-compose ps

# View logs
docker-compose logs -f
```

**Your app is now running!**
- Frontend: http://localhost:3000
- Backend: http://localhost:8001/api
- MongoDB: Running in Docker (port 27017)

**Stop the app:**
```bash
docker-compose down
```

---

### **Option B: Manual Setup (For developers)**

**Terminal 1 - Start Backend:**
```bash
cd backend
pip install -r requirements.txt
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

**Terminal 2 - Start Frontend:**
```bash
cd frontend
yarn install  # or: npm install
yarn start    # or: npm start
```

**Terminal 3 - Start MongoDB (if not using Docker/Atlas):**
```bash
mongod --dbpath /path/to/data/directory
```

---

## ✅ **STEP 6: Test Your App**

1. Open browser: http://localhost:3000
2. Click **"Sign In"** → **"Sign Up"**
3. Create an account
4. Select **"Maritime Expert"** or **"Friendly Companion"**
5. Start chatting!

---

## 🐛 **Troubleshooting**

### **"Cannot connect to MongoDB"**
- **Docker:** Run `docker-compose ps` - ensure MongoDB container is running
- **Local:** Run `mongod --version` to check if MongoDB is installed
- **Atlas:** Check your connection string has the correct password and IP whitelist

### **"Gemini API error" or "Rate limit exceeded"**
- Check your `GOOGLE_GEMINI_API_KEY` is correct in `backend/.env`
- Free tier limit: 1,500 requests/day
- Upgrade at: https://aistudio.google.com/pricing

### **Frontend can't connect to Backend**
- Check `REACT_APP_BACKEND_URL` in `frontend/.env` is `http://localhost:8001`
- Ensure backend is running (visit http://localhost:8001/api in browser)

### **Port already in use**
```bash
# Check what's using port 8001 or 3000
lsof -i :8001
lsof -i :3000

# Kill the process or change ports in docker-compose.yml
```

---

## 🌍 **Deploying to Production**

### **Recommended Platforms:**

**Backend (FastAPI):**
- Railway.app (easiest)
- Render.com
- Fly.io
- AWS EC2/Lambda

**Frontend (React):**
- Vercel (easiest)
- Netlify
- AWS S3 + CloudFront

**Database:**
- MongoDB Atlas (already cloud-hosted)

**Quick Deploy to Railway:**
1. Push your code to GitHub
2. Connect Railway to your repo
3. Set environment variables in Railway dashboard
4. Deploy!

See `INTEGRATION_GUIDE.md` for detailed deployment instructions.

---

## 📚 **Additional Resources**

- **API Documentation:** See `INTEGRATION_GUIDE.md`
- **Database Access:** See `DATABASE_ACCESS_GUIDE.md`
- **Security:** See `SECURITY_ANALYSIS.md`
- **Feature Docs:** See `PRD.md`

---

## 🆘 **Need Help?**

**Common Issues:**
- MongoDB connection: Check firewall/network settings
- API keys: Verify keys are correct and have no extra spaces
- Dependencies: Try `pip install --upgrade -r requirements.txt`

**API Key Resources:**
- Gemini: https://ai.google.dev/gemini-api/docs
- OpenAI: https://platform.openai.com/docs

---

## 🎉 **You're All Set!**

Your Marlin Maritime AI is now running independently! 

**What works:**
✅ User authentication (sign up/login)
✅ Dual-mode AI chat (Maritime Expert + Mental Wellbeing)
✅ Chat history and session management
✅ Voice transcription (if OpenAI key configured)
✅ Full MongoDB integration

**Enjoy your maritime AI assistant! 🌊🚢**
