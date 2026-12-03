import { createFileRoute } from "@tanstack/react-router";
import { LifeBuoy } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeader, StatusBadge } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/data";
import { createSupportTicket, fetchSupportTickets, type SupportTicketItem } from "@/lib/learning";

export const Route = createFileRoute("/dashboard/support")({
  head: () => ({ meta: [{ title: "Support — Vilaiyosai" }] }),
  component: SupportPage,
});

function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<SupportTicketItem["category"]>("general");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchSupportTickets()
      .then(setTickets)
      .catch(() => setTickets([]))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await createSupportTicket({
        subject: subject.trim(),
        category,
        message: message.trim(),
      });
      setTickets((prev) => [created, ...prev]);
      setSubject("");
      setMessage("");
      toast.success("Support ticket submitted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Support" description="Need help? Send a message to our team." />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 rounded-xl border border-border bg-card p-6 shadow-soft"
        >
          <h2 className="font-semibold">New support ticket</h2>
          <div>
            <Label className="mb-1.5 block">Subject</Label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of your issue"
              required
            />
          </div>
          <div>
            <Label className="mb-1.5 block">Category</Label>
            <Select
              value={category}
              onValueChange={(v) => setCategory(v as SupportTicketItem["category"])}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">General</SelectItem>
                <SelectItem value="course">Course Access</SelectItem>
                <SelectItem value="payment">Payment &amp; Billing</SelectItem>
                <SelectItem value="technical">Technical Issue</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-1.5 block">Message</Label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe how we can help..."
              rows={4}
              required
            />
          </div>
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? "Submitting..." : "Submit ticket"}
          </Button>
        </form>

        <div className="space-y-3">
          <h2 className="font-semibold">Your tickets</h2>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading tickets...</p>
          ) : tickets.length === 0 ? (
            <EmptyState
              icon={LifeBuoy}
              title="No support tickets"
              description="Submit the form if you need help with a course or payment."
            />
          ) : (
            tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="rounded-xl border border-border bg-card p-4 shadow-soft"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{ticket.subject}</p>
                  <StatusBadge status={ticket.status} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ticket.category} · {formatDate(ticket.created_at)}
                </p>
                <p className="mt-2 text-sm text-foreground/90">{ticket.message}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
