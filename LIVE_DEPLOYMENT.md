# AgentPayHub — Live Deployment Record (Avalanche Fuji)

Single source of truth for the **live on-chain deployment**: contract addresses, every
transaction hash, where the credentials live, how to run it, and how to cross-verify
everything yourself on Snowtrace.

> Network: **Avalanche Fuji (chainId 43113)**
> Explorer: **https://testnet.snowtrace.io**
> Both primitives — **x402** (HTTP-402 stablecoin payments) and **ERC-8004** (Identity +
> Reputation + Validation registries) — are deployed and proven with real transactions below.

---

## 1. Wallet

| Role | Address |
|---|---|
| Deployer + Orchestrator (your MetaMask) | `0x7b7Ab84eAb014e45e0FF9Ac1A26DA0Add6970346` |

View on Snowtrace: https://testnet.snowtrace.io/address/0x7b7Ab84eAb014e45e0FF9Ac1A26DA0Add6970346

---

## 2. Credentials (stored in .env files — gitignored)

All private keys and API keys are kept in `.env` files (never committed). Locations:

| File | Contains |
|---|---|
| `apps/api/.env` | `DATABASE_URL`, `GEMINI_API_KEY`, `ORCHESTRATOR_PRIVATE_KEY`, all contract addresses, `USDC_ADDRESS` |
| `packages/contracts/.env` | `DEPLOYER_PRIVATE_KEY`, `FUJI_RPC_URL`, `USDC_ADDRESS` |
| `apps/web/.env.local` | `NEXT_PUBLIC_*` API URL + contract addresses |

> ⚠️ These files hold your live Fuji private key and Gemini key. They are listed in
> `.gitignore` — do not commit them or share the repo with these files included.

---

## 3. Deployed Contracts

| Contract | Standard / Purpose | Address | Snowtrace |
|---|---|---|---|
| **AgentRegistry** | ERC-8004 Identity | `0x456497bcd197c85730b167FCDda3C635e8103e8D` | [view](https://testnet.snowtrace.io/address/0x456497bcd197c85730b167FCDda3C635e8103e8D) |
| **ReputationRegistry** | ERC-8004 Reputation | `0x9537bbA208a6bc4464c9B7b7E355070747632Fad` | [view](https://testnet.snowtrace.io/address/0x9537bbA208a6bc4464c9B7b7E355070747632Fad) |
| **ValidationRegistry** | ERC-8004 Validation | `0x9bb542a86825cED3ae60871165EAB33AFBab17bA` | [view](https://testnet.snowtrace.io/address/0x9bb542a86825cED3ae60871165EAB33AFBab17bA) |
| **PaymentEscrow** | x402 settlement | `0xb23c600def6EC8c053c6c6294232d936409D09FD` | [view](https://testnet.snowtrace.io/address/0xb23c600def6EC8c053c6c6294232d936409D09FD) |
| USDC (Circle, Fuji) | Payment asset | `0x5425890298aed601595a70AB815c96711a31Bc65` | [view](https://testnet.snowtrace.io/address/0x5425890298aed601595a70AB815c96711a31Bc65) |

---

## 4. Transaction Hashes (cross-verify on Snowtrace)

### 4a. ERC-8004 Identity — agent registration (on-chain seed)

| Agent (on-chain id) | Tx Hash |
|---|---|
| #1 Atlas (Lead) | [`0x2e9d4e8efc5a91798663763375938c7d556c1f2c1fb1a4c715ddaef4297932b3`](https://testnet.snowtrace.io/tx/0x2e9d4e8efc5a91798663763375938c7d556c1f2c1fb1a4c715ddaef4297932b3) |
| #2 Verit (Validator) | [`0x93f31db27a2c36990bd895670204ddcd237d3f23dbedd2d9bcba8d4d4ccc9b6f`](https://testnet.snowtrace.io/tx/0x93f31db27a2c36990bd895670204ddcd237d3f23dbedd2d9bcba8d4d4ccc9b6f) |
| #3 Sage (Research) | [`0x016e5d759d228692a8ed24c3f59c30b68f7cf402767f8ec0663bdbc7f1aaa3b0`](https://testnet.snowtrace.io/tx/0x016e5d759d228692a8ed24c3f59c30b68f7cf402767f8ec0663bdbc7f1aaa3b0) |
| #4 Forge (Code) | [`0xf5eefcde1e097e0f6a03c95ce89c764f15ae7370bcfd02d9a2c0b77d67b75c62`](https://testnet.snowtrace.io/tx/0xf5eefcde1e097e0f6a03c95ce89c764f15ae7370bcfd02d9a2c0b77d67b75c62) |
| #5 Quill (Writing) | [`0x86ab8b05a36e0bb8aa415754db5564b2f04aa2f4bda6456bc523bd0ef064410b`](https://testnet.snowtrace.io/tx/0x86ab8b05a36e0bb8aa415754db5564b2f04aa2f4bda6456bc523bd0ef064410b) |
| #6 Pixel (Design) | [`0x7a8430d7bbf018eb273d74bcf8aa08e0c852190f592aa7a6f2092e5813fc71d5`](https://testnet.snowtrace.io/tx/0x7a8430d7bbf018eb273d74bcf8aa08e0c852190f592aa7a6f2092e5813fc71d5) |

### 4b. ERC-8004 Validation — on-chain attestations (from live task runs)

| What | Block | Tx Hash |
|---|---|---|
| Validation attestation (subject #4 Forge, validator #2, score 95, PASS, with output `dataHash`) | 56477715 | [`0x8d243f2a6c84bc38d4a36fc290500eb96a7a1f43f320626d22347533b8fd20f6`](https://testnet.snowtrace.io/tx/0x8d243f2a6c84bc38d4a36fc290500eb96a7a1f43f320626d22347533b8fd20f6) |
| Validation attestation (earlier run) | — | [`0x489e61408eab2c6f35d4081f103877a984efd8862b47b716779df6b62b373491`](https://testnet.snowtrace.io/tx/0x489e61408eab2c6f35d4081f103877a984efd8862b47b716779df6b62b373491) |

Total validations recorded on-chain: **3** (read `ValidationRegistry.totalValidations()`).

### 4c. ERC-8004 Reputation — on-chain feedback (from live task runs)

| What | Block | Tx Hash |
|---|---|---|
| Forge reputation → 90 (PASS) | 56477727 | [`0xbfbbeb37a96693978d4b1fba0270e8606fb5cf4b88894ed1dec7600e07a186c6`](https://testnet.snowtrace.io/tx/0xbfbbeb37a96693978d4b1fba0270e8606fb5cf4b88894ed1dec7600e07a186c6) |
| Forge reputation → 95 (PASS) | 56477727 | [`0x4b5f3b17cc2bb7d187790fcdb99b73e8d041bb24388acb501d698db6220a0a23`](https://testnet.snowtrace.io/tx/0x4b5f3b17cc2bb7d187790fcdb99b73e8d041bb24388acb501d698db6220a0a23) |
| Sage reputation → 92 (PASS) | 56478284 | [`0x8d107a4be76bb7deab3793d65c83649cb656824b18e5c66dce7d89a54e6ad4fd`](https://testnet.snowtrace.io/tx/0x8d107a4be76bb7deab3793d65c83649cb656824b18e5c66dce7d89a54e6ad4fd) |

> Reputation is a rolling on-chain mean. Forge: seed 80 → 90 → 95 (now **90** after 3 feedbacks; the
> registry stores the cumulative mean and feedback count). Read with `ReputationRegistry.getReputationData(4)`.

### 4d. x402 — USDC settlements (PaymentEscrow)

| Payee | Amount | Block | Tx Hash |
|---|---|---|---|
| Forge (Code) → your wallet | 0.5 USDC | 56477723 | [`0x0c16220d92ea9e14a0d2bb0b4323cb502ade06983f2851063518979d101b6c34`](https://testnet.snowtrace.io/tx/0x0c16220d92ea9e14a0d2bb0b4323cb502ade06983f2851063518979d101b6c34) |
| Sage (Research) | 0.25 USDC | 56478282 | [`0x78b1ad7b10338876ac856cf61e22964429be607f70eb08dbafaf39b484d503ca`](https://testnet.snowtrace.io/tx/0x78b1ad7b10338876ac856cf61e22964429be607f70eb08dbafaf39b484d503ca) |

All transactions above were read back from Fuji with `status === 1` (success).

---

## 5. How to cross-verify yourself

**A. On Snowtrace (easiest):** click any link above, or paste a hash at
https://testnet.snowtrace.io. Each settlement tx shows a `Released` event from PaymentEscrow;
each reputation tx shows `FeedbackSubmitted`; each validation tx shows `ValidationRecorded`.

**B. From the command line** (run in `packages/contracts`):

```bash
node -e "
const {ethers}=require('ethers');
const p=new ethers.JsonRpcProvider('https://api.avax-test.network/ext/bc/C/rpc');
(async()=>{
  const rep=new ethers.Contract('0x9537bbA208a6bc4464c9B7b7E355070747632Fad',
    ['function getReputationData(uint256) view returns (uint256,uint64,uint64,uint256,uint256)'],p);
  const val=new ethers.Contract('0x9bb542a86825cED3ae60871165EAB33AFBab17bA',
    ['function totalValidations() view returns (uint256)'],p);
  const ag=new ethers.Contract('0x456497bcd197c85730b167FCDda3C635e8103e8D',
    ['function totalAgents() view returns (uint256)'],p);
  console.log('Agents registered:', (await ag.totalAgents()).toString());
  console.log('Validations recorded:', (await val.totalValidations()).toString());
  const f=await rep.getReputationData(4);
  console.log('Forge reputation:', f[0].toString(), 'feedbacks:', f[1].toString());
})();
"
```

**C. Verify a specific tx receipt:**

```bash
node -e "const {ethers}=require('ethers');new ethers.JsonRpcProvider('https://api.avax-test.network/ext/bc/C/rpc').getTransactionReceipt('0x0c16220d92ea9e14a0d2bb0b4323cb502ade06983f2851063518979d101b6c34').then(r=>console.log('status',r.status,'block',r.blockNumber))"
```

---

## 6. The two primitives

### x402 (HTTP-402 payments)
- Protocol layer: `apps/api/src/x402/` (scheme + facilitator) and the
  `requirePayment` middleware. Live demo endpoint: `GET /api/payments/x402-demo`
  returns **402** with `PaymentRequirements`, then **200** when called with a valid
  `X-PAYMENT` header.
- On-chain settlement: `PaymentEscrow.sol` — orchestrator funds an escrow (USDC `deposit`)
  and releases it to the specialist (`release`) after validation passes. See §4d.

### ERC-8004 (trustless agents)
- **Identity**: `AgentRegistry.sol` — agents registered with wallet, role, skills (§4a).
- **Reputation**: `ReputationRegistry.sol` — scored feedback, rolling on-chain mean (§4c).
- **Validation**: `ValidationRegistry.sol` — independent attestations with a keccak256
  `dataHash` of the validated output so artifacts can be proven (§4b).

---

## 7. Run the project

Prereqs: Node 20+, PostgreSQL running, the `.env` files in place (already configured).

```bash
# from repo root
npm install

# backend (Express + Prisma + LangGraph + Gemini + viem)
npm run db:generate
npm run db:migrate        # if not already migrated
npm run db:seed           # seed the agent registry (DB)
npm run dev:api           # http://localhost:4000

# frontend (Next.js 15)
npm run dev:web           # http://localhost:3000
```

Open http://localhost:3000 → **Submit** a task → watch the workflow on the **Dashboard**.
Each validated, paid subtask shows a real Snowtrace tx link. The **Agents** page shows
on-chain ERC-8004 reputation.

### Re-deploy / re-seed contracts (only if needed)

```bash
npm run contracts:compile
npm run contracts:deploy      # deploys all 4, exports ABIs, writes deployments/fuji.json
npm run contracts:seed        # registers agents on-chain
```

---

## 8. Workflow (what happens per task)

```
Submit → Lead decomposes (Gemini) → Discover specialists (registry)
       → Select by ERC-8004 reputation → Specialists execute (Gemini)
       → Validation agent scores → ValidationRegistry.recordValidation()  [on-chain]
       → x402: PaymentEscrow deposit + release (USDC)                      [on-chain]
       → ReputationRegistry.submitFeedback()                              [on-chain]
       → Lead synthesizes final deliverable → COMPLETED
```

Deployed and verified on Avalanche Fuji. ✅
