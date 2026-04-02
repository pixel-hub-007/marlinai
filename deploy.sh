#!/bin/bash
# ============================================================
# MARLIN-AI — Production Deploy Script
# Target OS : Ubuntu 22.04 VPS
# Domain    : marlinai.in
#
# Usage:
#   1. SSH into your VPS as root
#   2. Upload this repo (scp or git clone)
#   3. Run:  chmod +x deploy.sh && ./deploy.sh
# ============================================================
set -e

DOMAIN="marlinai.in"
EMAIL="your-email@example.com"   # <-- Change to your real email for SSL cert alerts
APP_DIR="/opt/marlinai"

echo ""
echo "====================================================="
echo "  MARLIN-AI Production Deployment"
echo "  Domain: $DOMAIN"
echo "====================================================="
echo ""

# ── STEP 1: Install Docker ────────────────────────────────
echo "[1/7] Installing Docker..."
apt-get update -y
apt-get install -y ca-certificates curl gnupg git
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
  https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | tee /etc/apt/sources.list.d/docker.list > /dev/null
apt-get update -y
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
systemctl enable --now docker
echo "  Docker installed."

# ── STEP 2: Upload/clone the project ─────────────────────
echo "[2/7] Setting up project directory at $APP_DIR..."
mkdir -p $APP_DIR
# If you're running this script from inside the repo, copy it:
if [ -f "./docker-compose.prod.yml" ]; then
    cp -r . $APP_DIR/
else
    echo "  ERROR: Run this script from inside the MARLIN-AI project folder."
    exit 1
fi
cd $APP_DIR

# ── STEP 3: Create .env file ──────────────────────────────
echo "[3/7] Creating production .env file..."
if [ ! -f ".env" ]; then
cat > .env <<EOF
MONGO_URL=mongodb+srv://Marlin_ai_13:mArlin%4013ssapht@marlinai.fgtg7du.mongodb.net/?appName=MarlinAI&retryWrites=true&w=majority
DB_NAME=marlin_db
GOOGLE_GEMINI_API_KEY=AIzaSyBAbVEH51Ab8OzvXfou9Bb8cMpNlqUpxfM
OPENAI_API_KEY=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
JWT_SECRET_KEY=$(openssl rand -hex 32)
GEMINI_MODEL=gemini-2.5-flash
MAX_CONCURRENT_LLM_REQUESTS=5
EOF
    echo "  .env created."
else
    echo "  .env already exists, skipping."
fi

# ── STEP 4: Create certbot directories ───────────────────
echo "[4/7] Creating SSL certificate directories..."
mkdir -p nginx/certbot/conf nginx/certbot/www

# ── STEP 5: Start HTTP-only nginx to get SSL cert ─────────
echo "[5/7] Getting SSL certificate from Let's Encrypt..."

# Temporarily use HTTP-only nginx config for cert issuance
cat > /tmp/nginx-init.conf <<'NGINX_EOF'
events { worker_connections 1024; }
http {
    server {
        listen 80;
        server_name marlinai.in www.marlinai.in;
        location /.well-known/acme-challenge/ {
            root /var/www/certbot;
        }
        location / {
            return 200 'Marlin AI - Setting up SSL...';
            add_header Content-Type text/plain;
        }
    }
}
NGINX_EOF

docker run -d --name nginx-init \
    -p 80:80 \
    -v /tmp/nginx-init.conf:/etc/nginx/nginx.conf:ro \
    -v $APP_DIR/nginx/certbot/www:/var/www/certbot \
    nginx:alpine

sleep 3

# Issue the SSL certificate
docker run --rm \
    -v $APP_DIR/nginx/certbot/conf:/etc/letsencrypt \
    -v $APP_DIR/nginx/certbot/www:/var/www/certbot \
    certbot/certbot certonly \
    --webroot \
    --webroot-path=/var/www/certbot \
    --email $EMAIL \
    --agree-tos \
    --no-eff-email \
    -d $DOMAIN \
    -d www.$DOMAIN

docker stop nginx-init && docker rm nginx-init
echo "  SSL certificate issued."

# ── STEP 6: Start production stack ───────────────────────
echo "[6/7] Starting production stack..."
docker compose -f docker-compose.prod.yml up -d --build

echo "  Waiting for containers to start..."
sleep 15

# ── STEP 7: Health check ──────────────────────────────────
echo "[7/7] Running health check..."
if curl -sf https://$DOMAIN/api/ > /dev/null; then
    echo ""
    echo "====================================================="
    echo "  DEPLOYMENT SUCCESSFUL!"
    echo "  Your app is live at: https://$DOMAIN"
    echo "====================================================="
else
    echo ""
    echo "  WARNING: Health check failed. Checking logs..."
    docker compose -f docker-compose.prod.yml logs --tail=30
fi
