import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { PageHeader, StatusBadge } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchAdminOrder, updateAdminOrder, type AdminOrderItem } from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/data";

export const Route = createFileRoute("/admin/orders/$orderId")({
  head: () => ({ meta: [{ title: "Order Detail — Admin" }] }),
  component: AdminOrderDetailPage,
});

function AdminOrderDetailPage() {
  const { orderId } = Route.useParams();
  const [order, setOrder] = useState<AdminOrderItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminOrder(orderId)
      .then(setOrder)
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [orderId]);

  const handleStatusChange = async (next: AdminOrderItem["status"]) => {
    if (!order) return;
    try {
      const updated = await updateAdminOrder(order.order_id, { status: next });
      setOrder(updated);
      toast.success(`Order updated to ${updated.status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update order.");
    }
  };

  if (loading) return <p className="text-sm text-muted-foreground">Loading order...</p>;
  if (!order) return <p className="text-sm text-destructive">Order not found.</p>;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/admin/orders">
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to orders
        </Link>
      </Button>

      <PageHeader title={order.order_id} description={`${order.user_name} · ${order.user_email}`} />

      <div className="max-w-xl space-y-4 rounded-xl border border-border bg-card p-6 shadow-soft">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Status</span>
          <StatusBadge status={order.status} />
        </div>
        <div className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
          <div>
            <span className="text-muted-foreground">Course:</span> {order.course_title}
          </div>
          <div>
            <span className="text-muted-foreground">Amount:</span> {formatPrice(order.amount)}
          </div>
          <div>
            <span className="text-muted-foreground">Method:</span> {order.method}
          </div>
          <div>
            <span className="text-muted-foreground">Date:</span> {formatDate(order.created_at)}
          </div>
        </div>
        <div className="border-t border-border pt-4">
          <p className="mb-2 text-xs font-medium text-muted-foreground">Update Order Status</p>
          <Select value={order.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
