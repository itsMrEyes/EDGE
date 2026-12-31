import { createFileRoute } from "@tanstack/react-router";
import { FinancePage } from "@/components/edge/finance-page";
import { AppFrame } from "@/components/edge/shell";

export const Route = createFileRoute("/finance")({
  head: () => ({ meta: [{ title: "Finance · EDGE" }] }),
  component: function FinanceRoute() {
    return (
      <AppFrame>
        <FinancePage />
      </AppFrame>
    );
  },
});
