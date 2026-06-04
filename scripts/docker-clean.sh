#!/usr/bin/env bash
# Stop the tzw compose project and remove any leftover tzw_* containers.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "=== docker compose down (project: tzw) ==="
docker compose down --remove-orphans "$@"

echo "=== Removing leftover tzw_* containers ==="
ids="$(docker ps -aq --filter 'name=tzw_' 2>/dev/null || true)"
if [ -n "$ids" ]; then
  docker rm -f $ids
else
  echo "(none)"
fi

echo "Done. Start with: docker compose up -d --build"
