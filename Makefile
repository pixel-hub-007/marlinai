# Marlin Maritime AI - Makefile
# Quick commands for Docker management

.PHONY: help dev-up dev-down dev-logs dev-shell prod-up prod-down prod-logs backup restore clean

# Default target
help:
	@echo "🚢 Marlin Maritime AI - Docker Commands"
	@echo "======================================="
	@echo ""
	@echo "Development:"
	@echo "  make dev-up        Start development environment"
	@echo "  make dev-down      Stop development environment"
	@echo "  make dev-logs      View development logs"
	@echo "  make dev-shell     Enter backend shell"
	@echo "  make dev-restart   Restart development services"
	@echo ""
	@echo "Production:"
	@echo "  make prod-up       Deploy production"
	@echo "  make prod-down     Stop production"
	@echo "  make prod-logs     View production logs"
	@echo "  make prod-update   Update and redeploy"
	@echo ""
	@echo "Maintenance:"
	@echo "  make backup        Backup MongoDB"
	@echo "  make test          Run tests"
	@echo "  make clean         Clean up Docker resources"

# Development commands
dev-up:
	@echo "🚀 Starting development environment..."
	docker-compose up -d
	@echo "✅ Services started at http://localhost:3000"

dev-down:
	@echo "🛑 Stopping development environment..."
	docker-compose down

dev-logs:
	docker-compose logs -f

dev-shell:
	docker-compose exec backend bash

dev-restart:
	docker-compose restart

dev-build:
	docker-compose build --no-cache

# Production commands
prod-up:
	@echo "🚀 Deploying production..."
	docker-compose -f docker-compose.prod.yml up -d --build
	@echo "✅ Production deployed"

prod-down:
	@echo "🛑 Stopping production..."
	docker-compose -f docker-compose.prod.yml down

prod-logs:
	docker-compose -f docker-compose.prod.yml logs -f

prod-update:
	@echo "📦 Updating application..."
	git pull
	docker-compose -f docker-compose.prod.yml up -d --build

prod-health:
	docker-compose -f docker-compose.prod.yml ps
	docker stats --no-stream

# Maintenance commands
backup:
	@mkdir -p backups
	@echo "💾 Creating backup..."
	docker-compose -f docker-compose.prod.yml exec -T mongodb mongodump --out=/data/backup
	@docker cp marlin-mongodb-prod:/data/backup ./backups/backup-$$(date +%Y%m%d-%H%M%S)
	@echo "✅ Backup complete"

test:
	docker-compose exec backend pytest -v

clean:
	@echo "🧹 Cleaning up..."
	docker-compose down -v
	docker system prune -f
	@echo "✅ Cleanup complete"

status:
	@echo "📊 Development:"
	@docker-compose ps
	@echo ""
	@echo "📊 Production:"
	@docker-compose -f docker-compose.prod.yml ps