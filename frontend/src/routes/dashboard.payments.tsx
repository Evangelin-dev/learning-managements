import { createFileRoute } from "@tanstack/react-router";
import { CreditCard } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState, PageHeader, StatusBadge } from "@/components/dashboard/common";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatPrice } from "@/lib/data";
import { fetchPaymentHistory, type PaymentOrderItem } from "@/lib/learning";

export const Route = createFileRoute("/dashboard/payments")({
  head: () => ({ meta: [{ title: "Payment History — Vilaiyosai" }] }),
  component: PaymentHistoryPage,
});

function PaymentHistoryPage() {
  const [orders, setOrders] = useState<PaymentOrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPaymentHistory()
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Payment History" description="Your course orders and receipts." />

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading payment history...</p>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payments yet"
          description="Your completed and pending course orders will appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Order ID</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="pr-5">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="pl-5 font-mono text-xs font-semibold">
                    {order.order_id}
                  </TableCell>
                  <TableCell>{order.course_title}</TableCell>
                  <TableCell className="font-medium">{formatPrice(order.amount)}</TableCell>
                  <TableCell>{order.method}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(order.created_at)}
                  </TableCell>
                  <TableCell className="pr-5">
                    <StatusBadge status={order.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
