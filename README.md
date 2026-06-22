# ⚡ AgentPayHub

> Autonomous AI agent marketplace. Submit a task → a **Lead agent** decomposes it → **specialists** are discovered from an on-chain registry and selected by **ERC-8004 reputation** → work is **validated** → successful work triggers **x402 USDC payments** on **Avalanche Fuji** → reputation updates → everything streams to a live dashboard.

## Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind, shadcn/ui, wagmi, viem |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL + Prisma |
| AI | Google Gemini 2.5 Flash + LangGraph |
| Chain | Avalanche Fuji testnet, Solidity, viem |
| Payments | x402 (USDC) |
| Reputation | ERC-8004 |

## Monorepo layout

```
apps/
  web/        Next.js 15 frontend
  api/        Express + Prisma + LangGraph + Gemini + viem
packages/
  contracts/  Solidity (AgentRegistry, ReputationRegistry, PaymentEscrow)
  shared/     shared types/constants
docs/         ARCHITECTURE / DEPLOYMENT / API
```

## The workflow (10 steps)

1. User submits a task → 2. Lead agent receives it → 3. Lead decomposes into subtasks →
4. Specialists discovered from the registry → 5. Selected by ERC-8004 reputation →
6. Specialists execute (Gemini) → 7. Validation agent scores 0–100 →
8. Passing work triggers x402 USDC settlement (escrow release) →
9. Reputation updated on-chain → 10. Dashboard shows it all live.

The orchestration runs as a **LangGraph** state machine:

```
START → lead → discover → execute → validate → pay → reputation → aggregate → END
```

## Quick start

See **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** for the full runbook. TL;DR:

```bash
# 0. Prereqs: Node 20+, PostgreSQL, a Gemini API key, a funded Fuji wallet
npm install

# 1. Deploy contracts to Fuji (exports ABIs into apps/api automatically)
cp packages/contracts/.env.example packages/contracts/.env   # fill DEPLOYER_PRIVATE_KEY
npm run contracts:compile
npm run contracts:deploy
npm run contracts:seed

# 2. Backend
cp apps/api/.env.example apps/api/.env                       # fill DB, GEMINI, addresses
npm run db:generate && npm run db:migrate && npm run db:seed
npm run dev:api          # http://localhost:4000

# 3. Frontend
cp apps/web/.env.local.example apps/web/.env.local           # fill NEXT_PUBLIC_* addresses
npm run dev:web          # http://localhost:3000
```

Then open http://localhost:3000, submit a task, and watch the agents work on the dashboard.

## Demo without a wallet

If `ORCHESTRATOR_PRIVATE_KEY` / contract addresses are omitted, the backend runs in
**off-chain fallback**: the full agent workflow, validation, and the dashboard work, and
payments are simulated (no real USDC moves). Add the keys to enable real Fuji settlement
and on-chain ERC-8004 reputation.

## License

MIT
