#!/usr/bin/env bash
set -euo pipefail

COMPOSE_FILE="$(cd "$(dirname "$0")" && pwd)/docker-compose.yml"

echo "🚀 Starting CSV Studio..."
docker compose -f "$COMPOSE_FILE" up --build -d

echo ""
echo "⏳ Waiting for services..."
sleep 3

# Confirm health
if docker compose -f "$COMPOSE_FILE" ps | grep -q "healthy\|Up"; then
  echo ""
  echo "✅ CSV Studio is running!"
  echo ""
  echo "   🌐 App  →  http://localhost:3000"
  echo "   🔧 API  →  http://localhost:3000/api"
  echo "   ❤️  Health →  http://localhost:3000/health"
  echo ""
  echo "   Run ./down.sh to stop."
else
  echo "⚠️  Something may not have started. Check logs:"
  echo "   docker compose -f $COMPOSE_FILE logs"
fi
