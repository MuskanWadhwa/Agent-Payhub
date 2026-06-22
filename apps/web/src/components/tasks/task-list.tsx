"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskStatusBadge } from "@/components/shared/status-badge";
import { useTasks } from "@/hooks/use-agentpayhub";
import { formatUsdc, timeAgo } from "@/lib/utils";
import { ChevronRight } from "lucide-react";

export function TaskList() {
  const { data, isLoading } = useTasks();

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          No tasks yet.{" "}
          <Link href="/" className="text-primary hover:underline">
            Submit your first task
          </Link>
          .
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((task) => {
        const total = task._count?.subtasks ?? task.subtasks?.length ?? 0;
        const done =
          task.subtasks?.filter(
            (s) => s.status === "PAID" || s.status === "VALIDATED"
          ).length ?? 0;
        return (
          <Link key={task.id} href={`/tasks/${task.id}`}>
            <Card className="transition-colors hover:border-primary/60">
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <TaskStatusBadge status={task.status} />
                    <span className="truncate font-medium">{task.title}</span>
                  </div>
                  <p className="mt-1 truncate text-sm text-muted-foreground">
                    {task.prompt}
                  </p>
                  <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                    <span>
                      {done}/{total} subtasks
                    </span>
                    <span>·</span>
                    <span>${formatUsdc(task.totalCost)} paid</span>
                    <span>·</span>
                    <span>{timeAgo(task.createdAt)}</span>
                  </div>
                </div>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
