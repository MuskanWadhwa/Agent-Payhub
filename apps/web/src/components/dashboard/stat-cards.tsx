"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useStats } from "@/hooks/use-agentpayhub";
import { formatUsdc } from "@/lib/utils";
import { Boxes, CheckCircle2, Bot, Coins } from "lucide-react";

export function StatCards() {
  const { data, isLoading } = useStats();

  const items = [
    {
      label: "Total Tasks",
      value: data ? String(data.totalTasks) : "—",
      sub: data ? `${data.completedTasks} completed` : "",
      icon: Boxes,
      color: "text-accent",
    },
    {
      label: "Completed",
      value: data ? String(data.completedTasks) : "—",
      sub: data
        ? `${Math.round(
            (data.completedTasks / Math.max(1, data.totalTasks)) * 100
          )}% success`
        : "",
      icon: CheckCircle2,
      color: "text-success",
    },
    {
      label: "Registered Agents",
      value: data ? String(data.totalAgents) : "—",
      sub: "in registry",
      icon: Bot,
      color: "text-primary",
    },
    {
      label: "USDC Settled",
      value: data ? `$${formatUsdc(data.totalSettledAmount)}` : "—",
      sub: data ? `${data.settledPayments} payments` : "",
      icon: Coins,
      color: "text-warning",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {item.label}
              </CardTitle>
              <Icon className={`size-4 ${item.color}`} />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-bold">{item.value}</div>
              )}
              <p className="text-xs text-muted-foreground">{item.sub}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
