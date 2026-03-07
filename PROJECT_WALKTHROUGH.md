# ChainLaunch — Project Walkthrough

A teaching guide for understanding what was built and in what order.

---

## 1. What Was Implemented First (Logical Order)

The project was built in layers, from blockchain up to UI:

| Order | Layer | What | Why First |
|-------|--------|------|-----------|
| **1** | Smart contracts | ChainLaunchToken + ChainLaunchSale | Core logic: token and sale live on-chain |
| **2** | Database schema | Prisma models (User, Project, Transaction, etc.) | Backend needs a data model |
| **3** | Auth | Wallet nonce/verify, admin login | Users and admins must authenticate |
| **4** | Projects API | CRUD, publish, stats | Projects are the main entity |
| **5** | Transactions API | Create, list, verify | Record and track purchases |
| **6** | Transaction verifier | BullMQ worker + RPC check | Verify txs on-chain |
| **7** | Event indexer | Poll TokensPurchased, reconcile | Alternative verification path |
| **8** | Deployment service | Deploy token + sale from backend | Admin deploys contracts |
| **9** | Frontend | Projects, dashboard, purchase flow | User-facing UI |
| **10** | Admin panel | Projects, transactions, deploy | Admin UI |
| **11** | Shared package | ABI + types | Shared between API and web |
| **12** | Health, cache, rate limit | Observability and resilience | Production readiness |

---

## 2. Smart Contracts (Foundation)

### ChainLaunchToken (ERC20)

```
User → connects wallet
Admin → deploys Token + Sale
User → sends ETH to Sale contract
Sale → mints Token to User
```

- ERC20 token
- Only `saleContract` or `owner` can mint
- `setSaleContract()` links the sale contract

### ChainLaunchSale

- Accepts ETH via `buyTokens()` or `receive()`
- Mints tokens at `rate` (tokens per 1 ETH)
- Enforces `startTime`, `endTime`, `softCap`, `hardCap`
- Can be paused
- Owner can withdraw ETH
- Emits `TokensPurchased(buyer, ethAmount, tokenAmount)`

---

## 3. Database (Prisma)

Main models:

| Model | Purpose |
|-------|---------|
| **User** | Wallet-based user |
| **WalletAccount** | User ↔ wallet address |
| **WalletNonce** | SIWE nonce for signing |
| **AdminUser** | Admin (email/password) |
| **Project** | Token sale project (title, description, contract addresses, caps, dates) |
| **Transaction** | Purchase record (txHash, amount, status) |
| **IndexedEvent** | Stored `TokensPurchased` events |
| **IndexedBlockProgress** | Indexer progress per chain/sale |

---

## 4. Auth Flow

### User (Wallet)

1. **Nonce:** `POST /auth/wallet/nonce` → returns message to sign
2. **Verify:** User signs with wallet → `POST /auth/wallet/verify` with signature
3. **Session:** API verifies signature, creates/updates User + WalletAccount, returns JWT

### Admin

1. `POST /admin/auth/login` with email/password
2. API checks password, returns admin JWT
3. Admin routes use admin JWT

---

## 5. Purchase Flow (End-to-End)

```
1. User connects wallet (RainbowKit)
2. User signs in (nonce + verify)
3. User opens project page
4. User enters ETH amount, clicks Buy
5. Frontend calls Sale.buyTokens() via Wagmi
6. Transaction is sent to chain
7. Frontend gets txHash
8. Frontend calls POST /transactions with { projectId, txHash, walletAddress, amount }
9. API creates Transaction (status: SUBMITTED)
10. API enqueues verification job (BullMQ)
11. Worker fetches receipt via RPC
12. Worker checks TokensPurchased event (buyer, amount)
13. Worker updates Transaction to CONFIRMED or FAILED
14. Worker increments project.totalRaised if CONFIRMED
```

---

## 6. Transaction Verification (Two Paths)

### Path A: RPC (Transaction Verifier Worker)

- BullMQ job per transaction
- Fetches receipt via `provider.getTransactionReceipt(txHash)`
- If reverted → FAILED
- If success → looks for `TokensPurchased` in logs
- Validates buyer and amount
- Updates DB and `totalRaised`

### Path B: Event Indexer

- Polls `TokensPurchased` events
- Stores in `IndexedEvent`
- Reconciles pending transactions against events
- Updates status and `totalRaised`
- Can requeue unmatched txs for RPC verification

---

## 7. Deployment Flow (Admin)

1. Admin creates project (DRAFT)
2. Admin clicks Deploy
3. API `DeploymentService`:
   - Deploys ChainLaunchToken
   - Deploys ChainLaunchSale with token address
   - Calls `token.setSaleContract(saleAddress)`
   - Saves addresses in Project and ProjectDeployment

---

## 8. Frontend Structure

| Route | Purpose |
|-------|---------|
| `/` | Landing |
| `/projects` | List published projects |
| `/projects/[id]` | Project detail + purchase widget |
| `/dashboard` | User dashboard (auth required) |
| `/admin/login` | Admin login |
| `/admin` | Admin dashboard |
| `/admin/projects` | Project CRUD |
| `/admin/transactions` | Transaction list, requeue |

---

## 9. Shared Package

- `packages/shared` holds:
  - `CHAINLAUNCH_SALE_ABI`
  - `CHAINLAUNCH_SALE_EVENTS_ABI`
  - Types like `Project`, `TransactionStatus`
- Used by API (verifier, indexer) and web (contract calls)

---

## 10. Data Flow Overview

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Frontend  │────▶│  NestJS API │────▶│  PostgreSQL │
│  (Next.js)  │     │             │     │             │
└──────┬──────┘     └──────┬──────┘     └─────────────┘
       │                   │
       │ Wagmi/viem        │ ethers.js
       ▼                   ▼
┌─────────────┐     ┌─────────────┐
│  Hardhat    │     │   Redis     │
│  (Ethereum) │     │ (BullMQ,    │
│             │     │  cache)     │
└─────────────┘     └─────────────┘
```

---

## 11. Concepts to Remember

1. **Wallet auth:** No passwords; user proves ownership by signing a message.
2. **Two verification paths:** RPC (per tx) and indexer (batch) both update status.
3. **Project ↔ contract:** Project stores `contractAddress` and `tokenAddress`; frontend uses them for contract calls.
4. **Transaction lifecycle:** SUBMITTED → PENDING → CONFIRMED / FAILED / REJECTED.
5. **Admin vs user:** Separate auth and JWTs; admin can deploy and manage projects.
