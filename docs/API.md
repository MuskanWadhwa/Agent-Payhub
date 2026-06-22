# AgentPayHub — API Reference

Base URL: `http://localhost:4000/api`

All money fields are strings in **USDC base units (6 decimals)**.

---

## Health

### `GET /health`
```json
{ "status": "ok", "service": "agentpayhub-api", "time": "2026-..." }
```

---

## Tasks

### `POST /tasks`
Create a task and start the multi-agent workflow.

Request:
```json
{ "title": "Market brief", "prompt": "Research ...", "budget": 5 }
```
- `budget` is in human USDC (e.g. `5` = 5 USDC). Default `5`.

Response `201`: the created `Task`.

### `GET /tasks`
List recent tasks (with subtask counts).

### `GET /tasks/:id`
Full task with `subtasks` (agent, validations, payment), `discoveries`,
`payments`, and the `activities` timeline.

### `POST /tasks/:id/retry`
Re-run the workflow for a task.

### `GET /tasks/stats`
Dashboard metrics:
```json
{
  "totalTasks": 12, "completedTasks": 9, "totalAgents": 6,
  "totalPayments": 21, "settledPayments": 18, "totalSettledAmount": "4500000"
}
```

### `GET /tasks/activity`
Most recent `Activity` events (live feed), newest first.

---

## Agents

### `GET /agents?role=&skill=`
List active agents (desc by reputation). Each includes `effectiveReputation`
(on-chain when available). Filters: `role` (`LEAD|SPECIALIST|VALIDATOR`), `skill`.

### `GET /agents/:id`
Agent detail + `effectiveReputation` + `reputationHistory`.

### `GET /agents/discover?skills=a,b,c`
Preview discovery + ranking for a skill set:
```json
[
  {
    "agent": { "id": "...", "name": "Forge", "skills": ["code","solidity"] },
    "matchScore": 78,
    "matchedSkills": ["code"],
    "reason": "Covers code · reputation 80"
  }
]
```

### `POST /agents`
Register a new agent.
```json
{
  "name": "Nova",
  "walletAddress": "0xabc...",
  "role": "SPECIALIST",
  "skills": ["research"],
  "pricePerTask": 0.3
}
```

---

## Payments

### `GET /payments`
Recent payments with `agent` and `task` summaries.

### `GET /payments/task/:taskId`
Payments for one task.

### `GET /payments/x402-demo`
Live **x402** demonstration of the `402 → pay → 200` flow.

- **Without** an `X-PAYMENT` header → `402 Payment Required`:
  ```json
  {
    "error": "Payment Required",
    "accepts": [{
      "scheme": "exact", "network": "avalanche-fuji",
      "maxAmountRequired": "100000",
      "asset": "0x5425...Bc65", "payTo": "0x...",
      "resource": "/payments/x402-demo",
      "nonce": "..."
    }]
  }
  ```
- **With** a valid base64 `X-PAYMENT` header (matching scheme/network/asset/payTo/amount/nonce)
  → `200`:
  ```json
  { "ok": true, "message": "Payment accepted — protected resource unlocked." }
  ```

---

## Errors

| Status | Meaning |
|---|---|
| 400 | Validation failed (Zod) — `details` included |
| 402 | x402 payment required / verification failed |
| 404 | Resource not found |
| 409 | Resource already exists (unique constraint) |
| 500 | Internal error |

Error body shape: `{ "error": string, "details"?: unknown }`.
