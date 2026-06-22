"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  SubtaskStatusBadge,
  VerdictBadge,
  PaymentStatusBadge,
} from "@/components/shared/status-badge";
import { formatUsdc, shortAddress, fujiTxUrl } from "@/lib/utils";
import type { Subtask } from "@/types";
import { ExternalLink, User } from "lucide-react";

export function SubtaskTree({ subtasks }: { subtasks: Subtask[] }) {
  if (subtasks.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Waiting for the Lead agent to decompose this task…
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {subtasks.map((sub) => {
        const validation = sub.validations?.[sub.validations.length - 1];
        return (
          <Card key={sub.id}>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">
                  <span className="mr-2 text-muted-foreground">
                    #{sub.index + 1}
                  </span>
                  {sub.title}
                </CardTitle>
                <div className="flex items-center gap-2">
                  {validation && <VerdictBadge verdict={validation.verdict} />}
                  <SubtaskStatusBadge status={sub.status} />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{sub.description}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                {sub.requiredSkills.map((s) => (
                  <Badge key={s} variant="outline" className="text-[10px]">
                    {s}
                  </Badge>
                ))}
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <User className="size-4 text-primary" />
                  <span className="font-medium">
                    {sub.agent?.name ?? "Unassigned"}
                  </span>
                  {sub.agent && (
                    <span className="font-mono text-xs text-muted-foreground">
                      {shortAddress(sub.agent.walletAddress)}
                    </span>
                  )}
                </div>
                <span className="text-muted-foreground">
                  Price: ${formatUsdc(sub.price)} USDC
                </span>
              </div>

              {validation && (
                <div className="rounded-md bg-secondary/40 p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      Validation · score {validation.score}/100
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {validation.feedback}
                  </p>
                </div>
              )}

              {sub.output && (
                <details className="rounded-md border border-border">
                  <summary className="cursor-pointer px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground">
                    View specialist output
                  </summary>
                  <Separator />
                  <pre className="max-h-72 overflow-auto whitespace-pre-wrap p-3 text-xs">
                    {sub.output}
                  </pre>
                </details>
              )}

              {sub.payment && (
                <div className="flex items-center gap-2 text-xs">
                  <PaymentStatusBadge status={sub.payment.status} />
                  <span className="text-muted-foreground">
                    ${formatUsdc(sub.payment.amount)} USDC
                  </span>
                  {sub.payment.txHash && (
                    <a
                      href={fujiTxUrl(sub.payment.txHash)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-primary hover:underline"
                    >
                      tx <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
