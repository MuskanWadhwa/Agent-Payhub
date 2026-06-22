"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { timeAgo } from "@/lib/utils";
import type { Activity, ActivityType } from "@/types";

const DOT: Record<ActivityType, string> = {
  TASK_CREATED: "bg-accent",
  TASK_DECOMPOSED: "bg-accent",
  AGENT_DISCOVERED: "bg-primary",
  AGENT_SELECTED: "bg-primary",
  SUBTASK_ASSIGNED: "bg-primary",
  SUBTASK_EXECUTED: "bg-warning",
  VALIDATION_RUN: "bg-warning",
  PAYMENT_SETTLED: "bg-success",
  REPUTATION_UPDATED: "bg-primary",
  TASK_COMPLETED: "bg-success",
  TASK_FAILED: "bg-destructive",
  ERROR: "bg-destructive",
};

export function AgentTimeline({ activities }: { activities: Activity[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Agent Timeline</CardTitle>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">No events yet.</p>
        ) : (
          <ol className="relative space-y-4 border-l border-border pl-6">
            {activities.map((a) => (
              <li key={a.id} className="relative">
                <span
                  className={`absolute -left-[1.7rem] top-1 size-3 rounded-full ring-4 ring-background ${
                    DOT[a.type] ?? "bg-muted"
                  }`}
                />
                <p className="text-sm">{a.message}</p>
                <p className="text-xs text-muted-foreground">
                  {a.type} · {timeAgo(a.createdAt)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
