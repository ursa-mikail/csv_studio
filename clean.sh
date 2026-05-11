#!/usr/bin/env bash
set -euo pipefail

COMPOSE_FILE="$(cd "$(dirname "$0")" && pwd)/docker-compose.yml"
PORTS=(3000 8080)

echo "🧹 Cleaning CSV Studio..."

# Stop and remove containers, images, volumes
docker compose -f "$COMPOSE_FILE" down --rmi local --volumes --remove-orphans 2>/dev/null || true

# Kill anything holding the ports
for PORT in "${PORTS[@]}"; do
  PIDS=$(lsof -ti tcp:"$PORT" 2>/dev/null || true)
  if [ -n "$PIDS" ]; then
    echo "   Freeing port $PORT (PIDs: $PIDS)..."
    echo "$PIDS" | xargs kill -9 2>/dev/null || true
  fi
done

# Remove dangling images
docker image prune -f 2>/dev/null || true

echo ""
echo "✅ Clean complete. Ports 3000 and 8080 are free."
echo "   Run ./up.sh to start fresh."
