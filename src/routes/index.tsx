import { createFileRoute } from "@tanstack/react-router";
import { OverviewPage } from "@/components/edge/overview-page";
import { AppFrame } from "@/components/edge/shell";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Overview · EDGE" }] }),
  component: function Home() {
    return (
      <AppFrame>
        <OverviewPage />
      </AppFrame>
    );
  },
});
