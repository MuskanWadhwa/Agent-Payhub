import Link from "next/link";
import { TaskList } from "@/components/tasks/task-list";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function TasksPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            All submitted tasks and their workflow status.
          </p>
        </div>
        <Button asChild>
          <Link href="/">
            <Plus className="size-4" />
            New task
          </Link>
        </Button>
      </div>
      <TaskList />
    </div>
  );
}
