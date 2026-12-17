import { createFileRoute } from "@tanstack/react-router";
import { LifeBuoy, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { EmptyState, PageHeader, StatusBadge } from "@/components/dashboard/common";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchAdminTickets, updateAdminTicket, type AdminTicketItem } from "@/lib/admin";
import { formatDate } from "@/lib/data";

export const Route = createFileRoute("/admin/support")({
  head: () => ({ meta: [{ title: "Support Tickets — Admin" }] }),
  component: AdminSupportPage,
});

function AdminSupportPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [tickets, setTickets] = useState<AdminTicketItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchAdminTickets({ q: q.trim(), status })
      .then(setTickets)
      .catch(() => setTickets([]))
      .finally(() => setLoading(false));
  }, [q, status]);

  const handleStatusChange = async (id: number, next: AdminTicketItem["status"]) => {
    try {
      const updated = await updateAdminTicket(id, { status: next });
      setTickets((prev) => prev.map((t) => (t.id === id ? updated : t)));
      toast.success(`Ticket marked as ${updated.status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update ticket.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Tickets"
        description="View and resolve student support requests."
      />

      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by subject, student, or message"
            className="bg-surface pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="bg-surface sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tickets</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading tickets...</p>
      ) : tickets.length === 0 ? (
        <EmptyState icon={LifeBuoy} title="No support tickets found" />
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="rounded-xl border border-border bg-card p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{t.subject}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.user_name} ({t.user_email}) · {t.category} · {formatDate(t.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={t.status} />
                  <Select
                    value={t.status}
                    onValueChange={(v) => handleStatusChange(t.id, v as AdminTicketItem["status"])}
                  >
                    <SelectTrigger className="h-8 w-36 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <p className="mt-3 text-sm text-foreground/90">{t.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
