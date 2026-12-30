import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState, PageHeader, StatusBadge } from "@/components/dashboard/common";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchAdminOrders, type AdminOrderItem } from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/data";

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const Route = createFileRoute("/admin/orders/")({
  head: () => ({ meta: [{ title: "Orders — Admin" }] }),
  component: AdminOrdersPage,
});

function AdminOrdersPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchAdminOrders({ q: q.trim(), status })
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [q, status]);

  return (
    <div>
      <PageHeader title="Orders" description={`${orders.length} course orders`} />
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by order ID, student name, or email"
            className="bg-surface pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="bg-surface sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="refunded">Refunded</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading orders...</p>
      ) : orders.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="No orders found" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Order ID</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Disclaimer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="pr-5">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="pl-5 font-mono text-xs font-semibold">
                    <Link
                      to="/admin/orders/$orderId"
                      params={{ orderId: o.order_id }}
                      className="text-primary hover:underline"
                    >
                      {o.order_id}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <span className="block font-medium">{o.user_name}</span>
                    <span className="block text-xs text-muted-foreground">{o.user_email}</span>
                  </TableCell>
                  <TableCell>{o.course_title}</TableCell>
                  <TableCell>{formatPrice(o.amount)}</TableCell>
                  <TableCell>{o.method}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {o.disclaimer_accepted ? (
                      <span className="block text-xs">
                        <span className="font-medium text-success">Accepted · v{o.disclaimer_version}</span>
                        {o.disclaimer_accepted_at && (
                          <span className="block text-muted-foreground">
                            {formatDateTime(o.disclaimer_accepted_at)}
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Not recorded</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(o.created_at)}</TableCell>
                  <TableCell className="pr-5">
                    <StatusBadge status={o.status} />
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
