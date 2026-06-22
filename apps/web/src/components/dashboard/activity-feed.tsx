"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useActivity } from "@/hooks/use-agentpayhub";
import { timeAgo } from "@/lib/utils";
import type { Activity, ActivityType } from "@/types";
import {
  FilePlus2,
  Network,
  Search,
  UserCheck,
  Play,
  ShieldCheck,
  Coins,
  Star,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";

const ICONS: Record<ActivityType, { icon: typeof FilePlus2; color: string }> = {
  TASK_CREATED: { icon: FilePlus2, color: "text-accent" },
  TASK_DECOMPOSED: { icon: Network, color: "text-accent" },
  AGENT_DISCOVERED: { icon: Search, color: "text-primary" },
  AGENT_SELECTED: { icon: UserCheck, color: "text-primary" },
  SUBTASK_ASSIGNED: { icon: UserCheck, color: "text-primary" },
  SUBTASK_EXECUTED: { icon: Play, color: "text-warning" },
  VALIDATION_RUN: { icon: ShieldCheck, color: "text-warning" },
  PAYMENT_SETTLED: { icon: Coins, color: "text-success" },
  REPUTATION_UPDATED: { icon: Star, color: "text-primary" },
  TASK_COMPLETED: { icon: CheckCircle2, color: "text-success" },
  TASK_FAILED: { icon: XCircle, color: "text-destructive" },
  ERROR: { icon: AlertTriangle, color: "text-destructive" },
};

export function ActivityFeed() {
  const { data, isLoading } = useActivity();

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-primary" />
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
          Live Activity
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1 max-h-[640px] overflow-y-auto">
        {isLoading &&
          Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        {!isLoading && (!data || data.length === 0) && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No activity yet. Submit a task to see agents collaborate.
          </p>
        )}
        {data?.map((a: Activity) => {
          const meta = ICONS[a.type] ?? ICONS.TASK_CREATED;
          const Icon = meta.icon;
          return (
            <div
              key={a.id}
              className="flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-secondary/50"
            >
              <Icon className={`mt-0.5 size-4 shrink-0 ${meta.color}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{a.message}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{timeAgo(a.createdAt)}</span>
                  {a.task && (
                    <>
                      <span>·</span>
                      <Link
                        href={`/tasks/${a.task.id}`}
                        className="truncate hover:text-foreground"
                      >
                        {a.task.title}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
