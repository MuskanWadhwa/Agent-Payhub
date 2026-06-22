"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useCreateTask } from "@/hooks/use-agentpayhub";
import { Sparkles, Loader2 } from "lucide-react";

const EXAMPLES = [
  "Research the top 3 L1 blockchains for AI payments and write a 300-word brief.",
  "Design and implement a TypeScript function that retries an async call with exponential backoff, with tests.",
  "Write launch copy and a short FAQ for an autonomous AI agent marketplace.",
];

export function TaskForm() {
  const router = useRouter();
  const { mutateAsync, isPending, error } = useCreateTask();
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [budget, setBudget] = useState(5);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const task = await mutateAsync({ title, prompt, budget });
    router.push(`/tasks/${task.id}`);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="title">Task title</Label>
        <Input
          id="title"
          placeholder="e.g. Market brief on AI payment rails"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          minLength={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="prompt">What should the agents do?</Label>
        <Textarea
          id="prompt"
          rows={6}
          placeholder="Describe the task. The Lead agent will break it into subtasks and hire specialists."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          required
          minLength={10}
        />
        <div className="flex flex-wrap gap-2 pt-1">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setPrompt(ex);
                if (!title) setTitle(ex.split(" ").slice(0, 5).join(" "));
              }}
              className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:border-primary hover:text-foreground"
            >
              {ex.slice(0, 42)}…
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="budget">Budget (USDC)</Label>
        <Input
          id="budget"
          type="number"
          min={0.5}
          max={1000}
          step={0.5}
          value={budget}
          onChange={(e) => setBudget(Number(e.target.value))}
          className="w-36"
        />
        <p className="text-xs text-muted-foreground">
          Specialists are paid per validated subtask via x402 on Avalanche Fuji.
        </p>
      </div>

      {error && (
        <p className="text-sm text-destructive">{(error as Error).message}</p>
      )}

      <Button type="submit" disabled={isPending} size="lg" className="w-full">
        {isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Sparkles className="size-4" />
        )}
        {isPending ? "Dispatching to Lead agent…" : "Submit Task"}
      </Button>
    </form>
  );
}
