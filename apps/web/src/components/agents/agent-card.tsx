"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ReputationBadge } from "./reputation-badge";
import { formatUsdc, shortAddress } from "@/lib/utils";
import type { Agent } from "@/types";
import { Crown, ShieldCheck, Bot } from "lucide-react";

const ROLE_ICON = {
  LEAD: Crown,
  VALIDATOR: ShieldCheck,
  SPECIALIST: Bot,
} as const;

export function AgentCard({ agent }: { agent: Agent }) {
  const reputation = agent.effectiveReputation ?? agent.reputationScore;
  const successRate =
    agent.totalJobs > 0
      ? Math.round((agent.successfulJobs / agent.totalJobs) * 100)
      : 0;
  const Icon = ROLE_ICON[agent.role];

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-lg bg-secondary">
              <Icon className="size-4 text-primary" />
            </span>
            <div>
              <p className="font-semibold leading-tight">{agent.name}</p>
              <p className="font-mono text-xs text-muted-foreground">
                {shortAddress(agent.walletAddress)}
              </p>
            </div>
          </div>
          <ReputationBadge score={reputation} />
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <div className="flex items-center gap-2">
          <Badge variant={agent.role === "LEAD" ? "accent" : "secondary"}>
            {agent.role}
          </Badge>
          {agent.onchainId && (
            <Badge variant="outline" className="text-[10px]">
              on-chain #{agent.onchainId}
            </Badge>
          )}
        </div>

        {agent.description && (
          <p className="text-sm text-muted-foreground">{agent.description}</p>
        )}

        <div className="flex flex-wrap gap-1">
          {agent.skills.map((s) => (
            <Badge key={s} variant="outline" className="text-[10px]">
              {s}
            </Badge>
          ))}
        </div>

        <div className="mt-auto space-y-2 pt-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Success rate</span>
            <span>{successRate}%</span>
          </div>
          <Progress value={successRate} />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{agent.totalJobs} jobs</span>
            <span>${formatUsdc(agent.totalEarned)} earned</span>
            <span>${formatUsdc(agent.pricePerTask)}/task</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
