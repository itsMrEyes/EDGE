import { createFileRoute } from "@tanstack/react-router";
import { JournalPage } from "@/components/edge/journal-page";
import { AppFrame } from "@/components/edge/shell";

export const Route = createFileRoute("/journal")({
  head: () => ({ meta: [{ title: "Journal · EDGE" }] }),
  component: function JournalRoute() {
    return (
      <AppFrame>
        <JournalPage />
      </AppFrame>
    );
  },
});
