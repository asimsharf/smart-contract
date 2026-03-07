# ChainLaunch — Development Makefile
# Run services in order: infra → api → contracts → web

.PHONY: help install infra api api-setup contracts web deploy up

help:
	@echo "ChainLaunch — Available targets:"
	@echo ""
	@echo "  make up            Start everything: infra, node, deploy, API, web (one command)"
	@echo ""
	@echo "  make infra         Start PostgreSQL + Redis (docker compose up -d)"
	@echo "  make infra-down    Stop infra (docker compose down)"
	@echo ""
	@echo "  make api-setup     Install deps, migrate DB, seed"
	@echo "  make api           Start API (apps/api)"
	@echo ""
	@echo "  make contracts     Compile contracts"
	@echo "  make node          Start Hardhat node (blockchain)"
	@echo "  make deploy        Deploy contracts to local node"
	@echo ""
	@echo "  make web           Start web app (apps/web)"
	@echo ""
	@echo "  make dev           Start infra + API + web (run node, deploy, api, web separately)"
	@echo ""

# ─── Infrastructure ─────────────────────────────────────────────────────────
infra:
	docker compose up -d

infra-down:
	docker compose down

# ─── API ───────────────────────────────────────────────────────────────────
api-setup:
	cd apps/api && pnpm install && npx prisma generate && npx prisma migrate dev && npx prisma db seed

api:
	cd apps/api && pnpm run start:dev

# ─── Contracts ─────────────────────────────────────────────────────────────
contracts:
	cd packages/contracts && pnpm install && pnpm run compile

node:
	cd packages/contracts && pnpm run node

deploy:
	cd packages/contracts && pnpm run deploy:local

# ─── Web ───────────────────────────────────────────────────────────────────
web:
	cd apps/web && pnpm run dev

# ─── One command to run all ─────────────────────────────────────────────────
up:
	@chmod +x scripts/dev-all.sh 2>/dev/null || true
	@./scripts/dev-all.sh

# ─── All (run in separate terminals) ────────────────────────────────────────
# Run: make infra && make api-setup
# Then in separate terminals: make node, make deploy, make api, make web
dev:
	@echo "Run in order:"
	@echo "  1. make infra"
	@echo "  2. make api-setup"
	@echo "  3. make node          (terminal 2)"
	@echo "  4. make deploy        (terminal 3, after node is ready)"
	@echo "  5. make api           (terminal 4)"
	@echo "  6. make web           (terminal 5)"
