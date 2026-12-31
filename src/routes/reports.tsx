import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/components/edge/reports-page";
import { AppFrame } from "@/components/edge/shell";

export const Route = createFileRoute("/reports")({
  head: () => ({ meta: [{ title: "Reports · EDGE" }] }),
  component: function ReportsRoute() {
    return (
      <AppFrame>
        <ReportsPage />
      </AppFrame>
    );
  },
});
