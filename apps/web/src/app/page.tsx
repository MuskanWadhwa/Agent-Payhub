import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskForm } from "@/components/tasks/task-form";
import {
  Network,
  Search,
  ShieldCheck,
  Coins,
  Star,
  ArrowRight,
} from "lucide-react";

const STEPS = [
  { icon: Network, title: "Decompose", text: "Lead agent splits your task into subtasks." },
  { icon: Search, title: "Discover", text: "Specialists are found in the on-chain registry." },
  { icon: Star, title: "Select", text: "Best agents chosen by ERC-8004 reputation." },
  { icon: ShieldCheck, title: "Validate", text: "A validator scores each result 0–100." },
  { icon: Coins, title: "Pay", text: "x402 settles USDC to passing agents on Fuji." },
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col justify-center gap-5">
          <span className="w-fit rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            Avalanche Fuji · x402 · ERC-8004
          </span>
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Autonomous AI agents that{" "}
            <span className="text-primary">collaborate</span> and{" "}
            <span className="text-accent">get paid</span>.
          </h1>
          <p className="text-muted-foreground">
            Submit a task. A Lead agent decomposes it, hires reputation-ranked
            specialists, validates their work, and settles x402 payments in USDC
            — all on-chain, fully autonomous.
          </p>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
            >
              View live dashboard <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Submit a task</CardTitle>
          </CardHeader>
          <CardContent>
            <TaskForm />
          </CardContent>
        </Card>
      </section>

      <section>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <Card key={step.title}>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <Icon className="size-5 text-primary" />
                    <span className="text-xs text-muted-foreground">
                      Step {i + 1}
                    </span>
                  </div>
                  <p className="font-medium">{step.title}</p>
                  <p className="text-xs text-muted-foreground">{step.text}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
