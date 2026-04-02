#!/bin/bash

# Marlin Maritime AI - Production Docker Helper Script

set -e

echo "🚢 Marlin Maritime AI - Production Deployment"
echo "=============================================="
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed."
    echo "📥 Install Docker from: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ .env file not found."
    echo "📝 Create .env with required production variables:"
    echo "   - GOOGLE_GEMINI_API_KEY"
    echo "   - JWT_SECRET_KEY (generate: openssl rand -hex 32)"
    echo "   - MONGO_ROOT_PASSWORD (generate: openssl rand -base64 32)"
    exit 1
fi

# Validate required env vars
REQUIRED_VARS=("GOOGLE_GEMINI_API_KEY" "JWT_SECRET_KEY" "MONGO_ROOT_PASSWORD")
for VAR in "${REQUIRED_VARS[@]}"; do
    if ! grep -q "^$VAR=" .env || grep -q "^$VAR=your_" .env; then
        echo "❌ Missing or invalid $VAR in .env"
        exit 1
    fi
done

echo "✅ Environment variables validated"
echo ""

# Parse command
COMMAND=${1:-up}

case $COMMAND in
    up|start|deploy)
        echo "🚀 Deploying production environment..."
        docker-compose -f docker-compose.prod.yml up -d --build
        echo ""
        echo "✅ Production services deployed!"
        echo ""
        echo "📍 Your application is running:"
        echo "   Frontend:  http://$(hostname -I | awk '{print $1}'):80"
        echo "   Backend:   http://$(hostname -I | awk '{print $1}'):8001"
        echo ""
        echo "📊 View logs:    ./docker-prod.sh logs"
        echo "🔍 Check health: ./docker-prod.sh health"
        echo "🛑 Stop:         ./docker-prod.sh down"
        ;;
    
    down|stop)
        echo "🛑 Stopping production services..."
        docker-compose -f docker-compose.prod.yml down
        echo "✅ Services stopped"
        ;;
    
    restart)
        echo "🔄 Restarting production services..."
        docker-compose -f docker-compose.prod.yml restart
        echo "✅ Services restarted"
        ;;
    
    update)
        echo "📦 Updating application..."
        git pull
        docker-compose -f docker-compose.prod.yml up -d --build
        echo "✅ Update complete"
        ;;
    
    logs)
        echo "📋 Showing logs (Ctrl+C to exit)..."
        docker-compose -f docker-compose.prod.yml logs -f ${2:-}
        ;;
    
    health|status)
        echo "🏥 Service Health Status:"
        docker-compose -f docker-compose.prod.yml ps
        echo ""
        echo "📊 Resource Usage:"
        docker stats --no-stream
        ;;
    
    backup)
        BACKUP_DIR="./backups/$(date +%Y%m%d_%H%M%S)"
        echo "💾 Creating backup in $BACKUP_DIR..."
        mkdir -p $BACKUP_DIR
        docker-compose -f docker-compose.prod.yml exec -T mongodb \
            mongodump --out=/data/backup
        docker cp marlin-mongodb-prod:/data/backup $BACKUP_DIR/
        echo "✅ Backup complete: $BACKUP_DIR"
        ;;
    
    restore)
        if [ -z "$2" ]; then
            echo "❌ Usage: ./docker-prod.sh restore <backup-path>"
            exit 1
        fi
        echo "📥 Restoring from $2..."
        docker cp $2 marlin-mongodb-prod:/data/restore/
        docker-compose -f docker-compose.prod.yml exec mongodb \
            mongorestore /data/restore/
        echo "✅ Restore complete"
        ;;
    
    scale)
        if [ -z "$2" ] || [ -z "$3" ]; then
            echo "❌ Usage: ./docker-prod.sh scale <service> <count>"
            exit 1
        fi
        docker-compose -f docker-compose.prod.yml up -d --scale $2=$3
        echo "✅ Scaled $2 to $3 instances"
        ;;
    
    clean)
        echo "⚠️  WARNING: This will remove all containers, volumes, and data!"
        read -p "Are you sure? (yes/no): " CONFIRM
        if [ "$CONFIRM" = "yes" ]; then
            docker-compose -f docker-compose.prod.yml down -v
            docker system prune -af
            echo "✅ Cleanup complete"
        else
            echo "❌ Cancelled"
        fi
        ;;
    
    help|--help|-h)
        echo "Usage: ./docker-prod.sh [command] [options]"
        echo ""
        echo "Commands:"
        echo "  up, start, deploy  Deploy production services"
        echo "  down, stop         Stop all services"
        echo "  restart            Restart all services"
        echo "  update             Pull latest code and redeploy"
        echo "  logs [service]     View logs"
        echo "  health, status     Show service health and resources"
        echo "  backup             Backup MongoDB database"
        echo "  restore <path>     Restore MongoDB from backup"
        echo "  scale <svc> <num>  Scale service to N instances"
        echo "  clean              Remove all containers and data"
        echo "  help               Show this help message"
        echo ""
        echo "Examples:"
        echo "  ./docker-prod.sh deploy"
        echo "  ./docker-prod.sh logs backend"
        echo "  ./docker-prod.sh backup"
        echo "  ./docker-prod.sh scale backend 3"
        ;;
    
    *)
        echo "❌ Unknown command: $COMMAND"
        echo "Run './docker-prod.sh help' for usage information"
        exit 1
        ;;
esac