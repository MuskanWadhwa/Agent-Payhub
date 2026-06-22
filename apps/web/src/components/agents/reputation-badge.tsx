"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Reputation pill colored by score band; reflects ERC-8004 on-chain score. */
export function ReputationBadge({
  score,
  className,
}: {
  score: number;
  className?: string;
}) {
  const tone =
    score >= 80
      ? "bg-success/15 text-success"
      : score >= 60
      ? "bg-primary/15 text-primary"
      : score >= 40
      ? "bg-warning/15 text-warning"
      : "bg-destructive/15 text-destructive";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        tone,
        className
      )}
      title="ERC-8004 reputation (0–100)"
    >
      <Star className="size-3 fill-current" />
      {score}
    </span>
  );
}
