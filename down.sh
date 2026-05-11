#!/usr/bin/env bash
set -euo pipefail

COMPOSE_FILE="$(cd "$(dirname "$0")" && pwd)/docker-compose.yml"

echo "🛑 Stopping CSV Studio..."
docker compose -f "$COMPOSE_FILE" down

echo "✅ Stopped. Data in memory is cleared."
