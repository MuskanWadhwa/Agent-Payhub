import type {
  Activity,
  Agent,
  AgentMatch,
  DashboardStats,
  Payment,
  Task,
} from "@/types";

const BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:4000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const api = {
  // Tasks
  createTask: (input: { title: string; prompt: string; budget: number }) =>
    request<Task>("/tasks", { method: "POST", body: JSON.stringify(input) }),
  listTasks: () => request<Task[]>("/tasks"),
  getTask: (id: string) => request<Task>(`/tasks/${id}`),
  retryTask: (id: string) =>
    request<{ ok: boolean }>(`/tasks/${id}/retry`, { method: "POST" }),
  stats: () => request<DashboardStats>("/tasks/stats"),
  activity: () => request<Activity[]>("/tasks/activity"),

  // Agents
  listAgents: (params?: { role?: string; skill?: string }) => {
    const q = new URLSearchParams();
    if (params?.role) q.set("role", params.role);
    if (params?.skill) q.set("skill", params.skill);
    const qs = q.toString();
    return request<Agent[]>(`/agents${qs ? `?${qs}` : ""}`);
  },
  getAgent: (id: string) =>
    request<Agent & { reputationHistory: unknown[] }>(`/agents/${id}`),
  discover: (skills: string[]) =>
    request<AgentMatch[]>(`/agents/discover?skills=${skills.join(",")}`),

  // Payments
  listPayments: () => request<Payment[]>("/payments"),
  paymentsByTask: (taskId: string) =>
    request<Payment[]>(`/payments/task/${taskId}`),
};
