import { createFileRoute } from "@tanstack/react-router";
import { ChallengesPage } from "@/components/edge/challenges-page";
import { AppFrame } from "@/components/edge/shell";

export const Route = createFileRoute("/challenges")({
  head: () => ({ meta: [{ title: "Challenges · EDGE" }] }),
  component: function ChallengesRoute() {
    return (
      <AppFrame>
        <ChallengesPage />
      </AppFrame>
    );
  },
});
