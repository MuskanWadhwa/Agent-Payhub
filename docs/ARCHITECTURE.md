# AgentPayHub — Architecture

## System overview

```
┌──────────────┐        HTTP/JSON         ┌─────────────────────────────────────┐
│  Next.js 15  │ ───────────────────────► │            Express API              │
│  (App Router)│   /api/tasks, /agents,   │                                     │
│  wagmi+viem  │ ◄─────────────────────── │  Controllers → Services             │
└──────────────┘   tasks, activity, stats │       │                             │
       ▲                                   │       ▼                             │
       │ polling (React Query)             │  Orchestrator ──► LangGraph         │
       │                                   │       │            (state machine)  │
       │                                   │       ▼                             │
       │                              ┌────┴─────────────────────────────┐      │
       │                              │ lead→discover→execute→validate→   │      │
       │                              │ pay→reputation→aggregate          │      │
       │                              └────┬───────────┬──────────┬───────┘      │
       │                                   │           │          │              │
       │                            Gemini 2.5     PostgreSQL   viem (Fuji)       │
       │                            (LLM calls)    (Prisma)     │                 │
       └───────────────────────────────────────────────────────┼─────────────────┘
                                                                ▼
                                       ┌────────────────────────────────────────┐
                                       │  Avalanche Fuji testnet                 │
                                       │  AgentRegistry · ReputationRegistry      │
                                       │  PaymentEscrow · USDC                    │
                                       └────────────────────────────────────────┘
```

## Components

### Frontend (`apps/web`)
- Next.js 15 App Router, server components for pages, client components for live data.
- **React Query** polls the API; views auto-refresh while a task is running.
- **wagmi + viem** for wallet connect and Fuji network switching.
- shadcn/ui + Tailwind design system.

### Backend (`apps/api`)
- **Express** REST API (`/api/tasks`, `/api/agents`, `/api/payments`).
- **Service layer**: `task`, `agent`, `reputation`, `orchestrator`.
- **LangGraph** `StateGraph` drives the 7-node workflow; each node persists state
  and emits an `Activity` row that powers the live feed.
- **Gemini 2.5 Flash** via `gemini/client` (text) and `gemini/structured`
  (Zod-schema-constrained JSON for decomposition & validation).
- **viem** clients sign orchestrator transactions and read on-chain reputation.
- **x402** module builds `PaymentRequirements`, verifies payments, and settles
  via the on-chain escrow.

### Contracts (`packages/contracts`)
- **AgentRegistry** — ERC-8004 Identity Registry: agent id, wallet, role, skills.
- **ReputationRegistry** — ERC-8004 Reputation: authorized clients submit scored
  feedback; rolling mean reputation + success rate; on-chain history.
- **PaymentEscrow** — x402 settlement: `deposit` (USDC pull) → `release`/`refund`,
  gated by an authorized settler.

## Data model (Prisma)

`User · Agent · Task · Subtask · Discovery · Validation · Payment · ReputationLog · Activity`

- Money is `BigInt` in **USDC base units (6 decimals)** everywhere.
- On-chain reputation is the source of truth; `Agent.reputationScore` is a queryable snapshot.
- `Activity` is an append-only event stream consumed by the dashboard.

## Workflow → node → step mapping

| Step | LangGraph node | Persists |
|---|---|---|
| 2–3 decompose | `lead.node` | `Subtask[]`, `TASK_DECOMPOSED` |
| 4–5 discover + select | `discover.node` | `Discovery[]`, assignment, `AGENT_SELECTED` |
| 6 execute | `execute.node` | `Subtask.output`, `SUBTASK_EXECUTED` |
| 7 validate | `validate.node` | `Validation`, `VALIDATION_RUN` |
| 8 pay (x402) | `pay.node` | `Payment` (escrow fund+release), `PAYMENT_SETTLED` |
| 9 reputation | `reputation.node` | `ReputationLog` + on-chain feedback |
| 10 aggregate | `aggregate.node` | `Task.result`, `TASK_COMPLETED` |

## Agent selection (steps 4–5)

For each subtask the lead computes a composite **match score**:

```
matchScore = 60 × (skillCoverage) + 40 × (reputation / 100)
```

where `skillCoverage = |matchedSkills| / |requiredSkills|` and `reputation` is the
on-chain ERC-8004 score (falling back to the DB snapshot). The top-ranked active
specialist is selected; all candidates are recorded as `Discovery` rows.

## Payment flow (step 8)

1. Orchestrator creates a `Payment` (status `PENDING`) with an x402 nonce.
2. `Facilitator.fund` → `PaymentEscrow.deposit` (approve + pull USDC).
3. On `PASS`/`PARTIAL` validation, `Facilitator.settle` → `PaymentEscrow.release`
   sends USDC to the specialist wallet; `Payment` → `SETTLED`, tx hash stored.
4. On `FAIL`, escrow can be refunded; no payment, reputation penalized.

## Resilience

- If chain keys/addresses are absent, the backend runs **off-chain**: the workflow,
  validation, and dashboard work fully; payments and reputation tx are simulated.
- Gemini calls retry; structured output is Zod-validated with JSON recovery.
- Specialist execution failures mark the subtask `FAILED` without crashing the run.
