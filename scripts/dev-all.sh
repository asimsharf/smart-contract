#!/usr/bin/env bash
# ChainLaunch — Run all services with one command
# Usage: make up  or  ./scripts/dev-all.sh
#
# First-time setup: run "make api-setup" once before using make up.

set -e
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

NODE_PID=""
cleanup() {
  if [ -n "$NODE_PID" ]; then
    echo ""
    echo "Stopping Hardhat node (PID $NODE_PID)..."
    kill $NODE_PID 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

echo "=== 1. Starting infrastructure (PostgreSQL + Redis) ==="
docker compose up -d
sleep 5

echo ""
echo "=== 2. Hardhat node ==="
if curl -s -X POST -H "Content-Type: application/json" \
  --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' \
  http://127.0.0.1:8545 >/dev/null 2>&1; then
  echo "Node already running on 127.0.0.1:8545 (reusing)"
else
  echo "Starting Hardhat node (background)..."
  (cd packages/contracts && pnpm run node) &
  NODE_PID=$!
  echo "Waiting for Hardhat node..."
  for i in $(seq 1 30); do
    if curl -s -X POST -H "Content-Type: application/json" \
      --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' \
      http://127.0.0.1:8545 >/dev/null 2>&1; then
      echo "Node ready."
      break
    fi
    [ $i -eq 30 ] && { echo "Node failed to start."; exit 1; }
    sleep 1
  done
fi

echo ""
echo "=== 3. Compiling and deploying contracts ==="
make contracts
make deploy

echo ""
echo "=== 4. Starting API + Web ==="
echo "Web: http://localhost:3000 | API: http://localhost:3001"
echo "Press Ctrl+C to stop all services."
echo ""
npx concurrently -k -n "api,web" -c "blue,green" \
  "make api" \
  "make web"
