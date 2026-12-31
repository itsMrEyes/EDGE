import { createFileRoute } from "@tanstack/react-router";
import { PerformancePage } from "@/components/edge/performance-page";
import { AppFrame } from "@/components/edge/shell";

export const Route = createFileRoute("/performance")({
  head: () => ({ meta: [{ title: "Performance · EDGE" }] }),
  component: function PerformanceRoute() {
    return (
      <AppFrame>
        <PerformancePage />
      </AppFrame>
    );
  },
});
