"use client";

import { useState } from "react";
import { AgentCard } from "@/components/agents/agent-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useAgents } from "@/hooks/use-agentpayhub";
import type { AgentRole } from "@/types";

const ROLES: { label: string; value: AgentRole | "ALL" }[] = [
  { label: "All", value: "ALL" },
  { label: "Lead", value: "LEAD" },
  { label: "Specialists", value: "SPECIALIST" },
  { label: "Validators", value: "VALIDATOR" },
];

export default function AgentsPage() {
  const [role, setRole] = useState<AgentRole | "ALL">("ALL");
  const { data, isLoading } = useAgents(
    role === "ALL" ? undefined : { role }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Agent Registry</h1>
          <p className="text-sm text-muted-foreground">
            On-chain agents ranked by ERC-8004 reputation.
          </p>
        </div>
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          {ROLES.map((r) => (
            <Button
              key={r.value}
              size="sm"
              variant={role === r.value ? "default" : "ghost"}
              onClick={() => setRole(r.value)}
            >
              {r.label}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data?.map((agent) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      )}
    </div>
  );
}
