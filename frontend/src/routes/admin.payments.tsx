import { createFileRoute } from "@tanstack/react-router";
import { CreditCard } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/dashboard/common";

export const Route = createFileRoute("/admin/payments")({
  head: () => ({ meta: [{ title: "Payments & Refunds — Admin" }] }),
  component: AdminPaymentsPage,
});

function AdminPaymentsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments & Refunds"
        description="Razorpay payment and refund logs will appear here once connected."
      />
      <EmptyState
        icon={CreditCard}
        title="No payment transactions yet"
        description="Use Access Keys to unlock courses until Razorpay is integrated."
      />
    </div>
  );
}
