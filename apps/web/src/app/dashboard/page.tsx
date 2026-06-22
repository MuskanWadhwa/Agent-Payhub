import { StatCards } from "@/components/dashboard/stat-cards";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { TaskList } from "@/components/tasks/task-list";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Real-time view of agent activity, validations, and x402 settlements.
        </p>
      </div>

      <StatCards />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            Recent tasks
          </h2>
          <TaskList />
        </div>
        <ActivityFeed />
      </div>
    </div>
  );
}
