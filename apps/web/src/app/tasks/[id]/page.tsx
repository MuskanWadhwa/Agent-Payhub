"use client";

import { use } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TaskStatusBadge } from "@/components/shared/status-badge";
import { SubtaskTree } from "@/components/tasks/subtask-tree";
import { AgentTimeline } from "@/components/tasks/agent-timeline";
import { ReputationBadge } from "@/components/agents/reputation-badge";
import { useTask } from "@/hooks/use-agentpayhub";
import { formatUsdc } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";

const WORKFLOW_ORDER = [
  "PENDING",
  "DECOMPOSING",
  "DISCOVERING",
  "EXECUTING",
  "VALIDATING",
  "PAYING",
  "COMPLETED",
];

export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: task, isLoading } = useTask(id);

  if (isLoading || !task) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const progress =
    task.status === "FAILED"
      ? 100
      : Math.round(
          ((WORKFLOW_ORDER.indexOf(task.status) + 1) / WORKFLOW_ORDER.length) *
            100
        );

  return (
    <div className="space-y-6">
      <Link
        href="/tasks"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to tasks
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TaskStatusBadge status={task.status} />
            <h1 className="text-2xl font-bold tracking-tight">{task.title}</h1>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {task.prompt}
          </p>
        </div>
        <div className="text-right text-sm">
          <p className="text-muted-foreground">Budget / Spent</p>
          <p className="font-semibold">
            ${formatUsdc(task.budget)} / ${formatUsdc(task.totalCost)} USDC
          </p>
        </div>
      </div>

      {/* Workflow progress bar */}
      <Card>
        <CardContent className="p-4">
          <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>Workflow</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={`h-full transition-all ${
                task.status === "FAILED" ? "bg-destructive" : "bg-primary"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          {task.error && (
            <p className="mt-2 text-xs text-destructive">{task.error}</p>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="subtasks">
        <TabsList>
          <TabsTrigger value="subtasks">Subtasks & Agents</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="result">Result</TabsTrigger>
        </TabsList>

        <TabsContent value="subtasks">
          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <SubtaskTree subtasks={task.subtasks ?? []} />
            <Card>
              <CardHeader>
                <CardTitle>Discovery & Selection</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(task.discoveries ?? []).length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No discovery records yet.
                  </p>
                )}
                {(task.discoveries ?? [])
                  .sort((a, b) => b.matchScore - a.matchScore)
                  .map((d) => (
                    <div
                      key={d.id}
                      className={`flex items-center justify-between rounded-md border p-2 ${
                        d.selected
                          ? "border-primary/60 bg-primary/5"
                          : "border-border"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {d.agent.name}
                          {d.selected && (
                            <span className="ml-2 text-xs text-primary">
                              selected
                            </span>
                          )}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {d.reason}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <ReputationBadge
                          score={
                            d.agent.effectiveReputation ??
                            d.agent.reputationScore
                          }
                        />
                        <span className="text-xs text-muted-foreground">
                          match {d.matchScore}
                        </span>
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="timeline">
          <AgentTimeline activities={task.activities ?? []} />
        </TabsContent>

        <TabsContent value="result">
          <Card>
            <CardHeader>
              <CardTitle>Final Deliverable</CardTitle>
            </CardHeader>
            <CardContent>
              {task.result ? (
                <pre className="whitespace-pre-wrap text-sm leading-relaxed">
                  {task.result}
                </pre>
              ) : (
                <p className="text-sm text-muted-foreground">
                  The deliverable will appear here once the Lead agent
                  synthesizes the validated outputs.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
