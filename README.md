# ChainLaunch

A full-stack Web3 token sale launchpad. Users connect wallets, browse token sale projects, purchase tokens with ETH, and track transactions. Admins create projects, deploy smart contracts, and monitor sales.

---

## What This Project Does

ChainLaunch is a token sale platform that lets:

- **Users** — Connect an Ethereum wallet (MetaMask, WalletConnect), sign in without passwords, browse published token sales, buy tokens with ETH, and view their dashboard with purchase history and transaction status.
- **Admins** — Create and manage projects, deploy token + sale contracts from the backend, link projects to contracts, monitor transactions, and requeue failed verifications.

The system records each purchase as a transaction, verifies it on-chain (via RPC and an event indexer), and updates status (pending → confirmed / failed). Project stats (total raised, contributors) are kept in sync with the blockchain.

---

## Key Features

| Area | Features |
|------|-----------|
| **Auth** | Wallet-based (SIWE), no passwords. Admin login with email/password. |
| **Projects** | Create, edit, publish. Token name, symbol, rate, soft/hard cap, timeline. |
| **Token Sales** | Buy tokens with ETH. ChainLaunchSale contract: rate, caps, pause, withdraw. |
| **Transactions** | Record tx hash, verify on-chain, reconcile via indexer. Status: SUBMITTED → PENDING → CONFIRMED / FAILED / REJECTED. |
| **Admin** | Dashboard, project CRUD, deploy contracts, transaction list, requeue verification. |
| **Infrastructure** | PostgreSQL, Redis (BullMQ, rate limit, cache), event indexer, health checks. |

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 14, React, Tailwind, RainbowKit/Wagmi, Zustand |
| **Backend** | NestJS, Prisma, BullMQ, Redis |
| **Smart Contracts** | Solidity, Hardhat, OpenZeppelin |
| **Database** | PostgreSQL |
| **Blockchain** | Ethereum (local Hardhat or any EVM chain) |

---

## Project Structure

```
smart-contract/
├── apps/
│   ├── api/          # NestJS backend (auth, projects, transactions, admin, indexer)
│   └── web/          # Next.js frontend (projects, dashboard, admin panel)
├── packages/
│   ├── shared/       # Shared ABI + types (used by API and web)
│   └── contracts/    # Solidity: ChainLaunchToken, ChainLaunchSale
├── docker-compose.yml
├── Makefile
└── README.md
```

---

## Prerequisites

- **Node.js** 20+
- **pnpm** 8+
- **Docker & Docker Compose** (for PostgreSQL + Redis)

---

## Quick Start

### 1. Infrastructure (PostgreSQL + Redis)

```bash
make infra
```

### 2. API Setup (install, migrate, seed)

```bash
make api-setup
```

### 3. Build Shared Package

```bash
cd packages/shared && pnpm install && pnpm run build
```

### 4. Compile Contracts

```bash
make contracts
```

### 5. Run

**Option A — One command (recommended):**

```bash
make up
```

Starts infra, Hardhat node, deploys contracts, and runs API + web. Press Ctrl+C to stop all.

**Option B — Separate terminals:**

| Terminal | Command | Purpose |
|----------|---------|---------|
| 1 | `make node` | Start local Hardhat node (blockchain) |
| 2 | `make deploy` | Deploy token + sale contracts |
| 3 | `make api` | Start NestJS API |
| 4 | `make web` | Start Next.js app |

---

## URLs

| Service | URL |
|---------|-----|
| Web app | http://localhost:3000 |
| API | http://localhost:3001/api/v1 |
| Swagger | http://localhost:3001/api/docs |
| Health | http://localhost:3001/health |

---

## Environment

Copy `apps/api/.env.example` to `apps/api/.env` and fill in:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL (default: `postgresql://postgres:postgres@localhost:5433/chainlaunch`) |
| `REDIS_URL` | Redis (default: `redis://localhost:6379`) |
| `RPC_URL` | Ethereum RPC (default: `http://127.0.0.1:8545` for Hardhat) |
| `CHAIN_ID` | Chain ID (default: `31337` for Hardhat) |
| `JWT_ACCESS_SECRET` | User JWT secret (min 32 chars) |
| `JWT_REFRESH_SECRET` | User refresh secret |
| `ADMIN_JWT_ACCESS_SECRET` | Admin JWT secret |
| `ADMIN_JWT_REFRESH_SECRET` | Admin refresh secret |
| `CORS_ORIGIN` | Allowed origin (e.g. `http://localhost:3000`) |
| `METAMASK_MESSAGE_DOMAIN` | SIWE domain (e.g. `localhost`) |
| `DEPLOYER_PRIVATE_KEY` | Deployer wallet key (for admin deploy) |

---

## Seed Data

After `make api-setup`:

- **Admin:** `admin@chainlaunch.io` / `Admin123!`
- Demo users, projects, and transactions

---

## Smart Contracts

| Contract | Purpose |
|----------|---------|
| **ChainLaunchToken** | ERC20. Mintable by owner or sale contract. |
| **ChainLaunchSale** | Accepts ETH, mints tokens at rate. Configurable start/end, soft/hard cap, pause. |

Deploy: `make deploy` (uses Hardhat node). For production, configure RPC and deployer key in `.env`.

---

## Makefile Targets

```bash
make up            # Start everything (infra, node, deploy, API, web)
make infra         # Start PostgreSQL + Redis
make infra-down    # Stop infra
make api-setup     # Install API deps, migrate, seed (run once)
make api           # Start API dev server
make contracts     # Compile contracts
make node          # Start Hardhat node
make deploy        # Deploy contracts to local node
make web           # Start Next.js dev server
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Port 3001 in use | `lsof -i :3001` then `kill <PID>` |
| Port 5433 in use | Stop other PostgreSQL or change port in docker-compose |
| Redis connection failed | Run `make infra` |
| API won't start | Check `.env` and required vars in `env.validation.ts` |
| Build fails | Run `cd packages/shared && pnpm run build` first |

---

## License

MIT
