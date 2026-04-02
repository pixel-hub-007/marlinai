#!/bin/bash

# Marlin Maritime AI - Development Docker Helper Script

set -e

echo "🚢 Marlin Maritime AI - Development Setup"
echo "=========================================="
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed."
    echo "📥 Install Docker Desktop from: https://www.docker.com/products/docker-desktop/"
    exit 1
fi

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from template..."
    cp .env.example .env
    echo "✅ Created .env file"
    echo ""
    echo "🔑 IMPORTANT: Edit .env and add your API keys:"
    echo "   - GOOGLE_GEMINI_API_KEY"
    echo "   - JWT_SECRET_KEY (generate with: openssl rand -hex 32)"
    echo ""
    read -p "Press Enter after editing .env to continue..."
fi

# Parse command
COMMAND=${1:-up}

case $COMMAND in
    up|start)
        echo "🚀 Starting development environment..."
        docker-compose up -d
        echo ""
        echo "✅ Services started!"
        echo ""
        echo "📍 Access your application:"
        echo "   Frontend:  http://localhost:3000"
        echo "   Backend:   http://localhost:8001"
        echo "   MongoDB:   localhost:27017"
        echo ""
        echo "📊 View logs: docker-compose logs -f"
        echo "🛑 Stop:      docker-compose down"
        ;;
    
    down|stop)
        echo "🛑 Stopping services..."
        docker-compose down
        echo "✅ Services stopped"
        ;;
    
    restart)
        echo "🔄 Restarting services..."
        docker-compose restart
        echo "✅ Services restarted"
        ;;
    
    logs)
        echo "📋 Showing logs (Ctrl+C to exit)..."
        docker-compose logs -f ${2:-}
        ;;
    
    status|ps)
        docker-compose ps
        ;;
    
    build)
        echo "🔨 Building images..."
        docker-compose build ${2:---no-cache}
        echo "✅ Build complete"
        ;;
    
    clean)
        echo "🧹 Cleaning up..."
        docker-compose down -v
        docker system prune -f
        echo "✅ Cleanup complete"
        ;;
    
    shell)
        SERVICE=${2:-backend}
        echo "🐚 Entering $SERVICE shell..."
        if [ "$SERVICE" = "backend" ]; then
            docker-compose exec backend bash
        elif [ "$SERVICE" = "frontend" ]; then
            docker-compose exec frontend sh
        elif [ "$SERVICE" = "mongodb" ]; then
            docker-compose exec mongodb mongosh marlin_db
        else
            docker-compose exec $SERVICE sh
        fi
        ;;
    
    test)
        echo "🧪 Running tests..."
        docker-compose exec backend pytest
        ;;
    
    help|--help|-h)
        echo "Usage: ./docker-dev.sh [command] [options]"
        echo ""
        echo "Commands:"
        echo "  up, start      Start all services (default)"
        echo "  down, stop     Stop all services"
        echo "  restart        Restart all services"
        echo "  logs [service] View logs (all or specific service)"
        echo "  status, ps     Show service status"
        echo "  build          Rebuild images"
        echo "  clean          Stop and remove all containers/volumes"
        echo "  shell [service] Enter service shell (backend/frontend/mongodb)"
        echo "  test           Run backend tests"
        echo "  help           Show this help message"
        echo ""
        echo "Examples:"
        echo "  ./docker-dev.sh up"
        echo "  ./docker-dev.sh logs backend"
        echo "  ./docker-dev.sh shell frontend"
        ;;
    
    *)
        echo "❌ Unknown command: $COMMAND"
        echo "Run './docker-dev.sh help' for usage information"
        exit 1
        ;;
esac