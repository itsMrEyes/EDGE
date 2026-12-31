import { createFileRoute } from "@tanstack/react-router";
import { AppFrame } from "@/components/edge/shell";
import { TasksPage } from "@/components/edge/tasks-page";

export const Route = createFileRoute("/tasks")({
  head: () => ({ meta: [{ title: "Tasks · EDGE" }] }),
  component: function TasksRoute() {
    return (
      <AppFrame>
        <TasksPage />
      </AppFrame>
    );
  },
});
