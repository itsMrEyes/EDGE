import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/edge/settings-page";
import { AppFrame } from "@/components/edge/shell";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings · EDGE" }] }),
  component: function SettingsRoute() {
    return (
      <AppFrame>
        <SettingsPage />
      </AppFrame>
    );
  },
});
