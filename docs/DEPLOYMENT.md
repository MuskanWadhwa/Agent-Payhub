# AgentPayHub — Deployment & Run Guide

This is the full, ordered runbook to take the repo from an empty clone to a working
end-to-end demo on **Avalanche Fuji**. Target time: **2–4 hours** the first time.

---

## 0. Prerequisites

| Requirement | Notes |
|---|---|
| Node.js 20+ | `node -v` |
| npm 10+ | ships with Node 20 |
| PostgreSQL 14+ | local install or Docker |
| Google Gemini API key | https://aistudio.google.com/apikey |
| A Fuji wallet private key | MetaMask/Core, exported key (test wallet only!) |
| Fuji AVAX (gas) | faucet: https://faucet.avax.network (or https://core.app/tools/testnet-faucet) |
| Fuji USDC (payments) | Circle faucet: https://faucet.circle.com (select Avalanche Fuji) |

> ⚠️ Use a throwaway test wallet. Never put a mainnet key in any `.env`.

### Postgres via Docker (optional)

```bash
docker run --name agentpayhub-pg -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=agentpayhub -p 5432:5432 -d postgres:16
```

---

## 1. Install

```bash
git clone <your-repo> agentpayhub && cd agentpayhub
npm install         # installs all workspaces
```

---

## 2. Deploy smart contracts to Fuji

```bash
cd packages/contracts
cp .env.example .env
```

Edit `packages/contracts/.env`:

```
FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
DEPLOYER_PRIVATE_KEY=0x<your funded test key>
USDC_ADDRESS=0x5425890298aed601595a70AB815c96711a31Bc65
ORCHESTRATOR_ADDRESS=0x<address that will run the backend orchestrator>
USE_MOCK_USDC=false
```

Compile, test, deploy, seed:

```bash
cd ../..                      # back to repo root
npm run contracts:compile
npm run contracts:test        # all suites should pass
npm run contracts:deploy      # deploys + authorizes orchestrator + exports ABIs
npm run contracts:seed        # registers seed agents on-chain + seeds reputation
```

The deploy prints the addresses and writes `packages/contracts/deployments/fuji.json`.
It also **auto-copies the ABIs** into `apps/api/src/blockchain/abis/`.

Copy the four addresses (AgentRegistry, ReputationRegistry, PaymentEscrow, USDC) — you'll
paste them into the backend and frontend env files next.

---

## 3. Backend (Express + Prisma + LangGraph + Gemini)

```bash
cd apps/api
cp .env.example .env
```

Edit `apps/api/.env`:

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/agentpayhub?schema=public"
GEMINI_API_KEY=<your key>
GEMINI_MODEL=gemini-2.5-flash
FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
CHAIN_ID=43113
ORCHESTRATOR_PRIVATE_KEY=0x<same funded test key>
AGENT_REGISTRY_ADDRESS=0x<from deploy>
REPUTATION_REGISTRY_ADDRESS=0x<from deploy>
PAYMENT_ESCROW_ADDRESS=0x<from deploy>
USDC_ADDRESS=0x5425890298aed601595a70AB815c96711a31Bc65
```

> Match the seed wallets to reality: the seed agents in
> `apps/api/prisma/seed.ts` use placeholder payout wallets
> (`0x3000…`, `0x4000…`). For real payouts on Fuji, replace those
> `walletAddress` values with wallets you control before running `db:seed`,
> and use the same addresses in `packages/contracts/scripts/seed-agents.ts`.

Generate client, run migrations, seed the registry:

```bash
cd ../..
npm run db:generate
npm run db:migrate        # creates tables (name the migration e.g. "init")
npm run db:seed           # inserts Lead, Validator, and specialist agents
npm run dev:api           # → http://localhost:4000
```

Smoke test:

```bash
curl http://localhost:4000/api/health
curl http://localhost:4000/api/agents
```

---

## 4. Frontend (Next.js 15)

```bash
cd apps/web
cp .env.local.example .env.local
```

Edit `apps/web/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_CHAIN_ID=43113
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_USDC_ADDRESS=0x5425890298aed601595a70AB815c96711a31Bc65
NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS=0x<from deploy>
NEXT_PUBLIC_REPUTATION_REGISTRY_ADDRESS=0x<from deploy>
NEXT_PUBLIC_PAYMENT_ESCROW_ADDRESS=0x<from deploy>
```

```bash
cd ../..
npm run dev:web           # → http://localhost:3000
```

---

## 5. Run the demo

1. Open http://localhost:3000.
2. (Optional) Connect a wallet — it prompts to switch to Fuji.
3. Submit a task (try a preset prompt). Set a budget (USDC).
4. You're redirected to the task page. Watch the workflow progress bar move through
   `DECOMPOSING → DISCOVERING → EXECUTING → VALIDATING → PAYING → COMPLETED`.
5. The **Dashboard** shows live activity, stats, and settled USDC.
6. The **Agents** page shows reputation changing after validations.
7. Settled payments link to **Snowtrace** (`testnet.snowtrace.io`).

---

## 6. Fund the orchestrator for real payments

For on-chain settlement the orchestrator wallet must hold:
- **Fuji AVAX** for gas (faucet above), and
- **Fuji USDC** to fund escrows (Circle faucet above).

`PaymentEscrow.deposit` pulls USDC from the orchestrator (it approves then deposits),
then `release` sends it to the specialist's wallet once validation passes.

If the wallet is unfunded or the keys are omitted, the backend logs
`Blockchain disabled` and **simulates** settlement so the demo still runs.

---

## 7. Production build

```bash
npm run build             # builds api (tsc) + web (next build)
# api:  node apps/api/dist/index.js   (run prisma migrate deploy first)
# web:  npm run start --workspace @agentpayhub/web
```

### Suggested hosting
- **DB**: Neon / Supabase / RDS Postgres → set `DATABASE_URL`.
- **API**: Railway / Render / Fly.io. Run `prisma migrate deploy` on release.
- **Web**: Vercel. Set all `NEXT_PUBLIC_*` vars; point `NEXT_PUBLIC_API_URL` at the API.
- **CORS**: set `CORS_ORIGIN` on the API to the deployed web origin.

---

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| `GEMINI_API_KEY is required` at boot | set it in `apps/api/.env` |
| `Invalid environment configuration` | a regex-validated var (key/address) is malformed |
| Tasks stuck in `DECOMPOSING` | check API logs; usually a Gemini key/quota issue |
| `Blockchain disabled` in logs | orchestrator key or contract addresses missing → payments simulated |
| Payment `release failed` | orchestrator lacks USDC/AVAX, or isn't an authorized settler (re-run deploy authorize step) |
| Prisma `P1001` can't reach DB | Postgres not running / wrong `DATABASE_URL` |
| Frontend 404s on API | `NEXT_PUBLIC_API_URL` wrong, or API not running |

---

## 9. 24–48h MVP checklist

- [ ] Contracts compiled, tested, deployed to Fuji
- [ ] ABIs exported to `apps/api/src/blockchain/abis`
- [ ] DB migrated + seeded (agents visible at `/api/agents`)
- [ ] Backend boots, `/api/health` OK, Gemini key set
- [ ] Frontend boots, dashboard loads
- [ ] One task runs end-to-end to `COMPLETED`
- [ ] At least one `PAYMENT_SETTLED` activity (real or simulated)
- [ ] Reputation visibly changes on `/agents`
- [ ] (Stretch) Real USDC settlement with Snowtrace tx link
