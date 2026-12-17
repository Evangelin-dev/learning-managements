import { createFileRoute } from "@tanstack/react-router";
import { LifeBuoy } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "@/lib/toast";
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

type FieldErrors = Partial<Record<"subject" | "message" | "category", string>>;

function parseApiError(err: unknown): { fields: FieldErrors; general: string } {
  const fields: FieldErrors = {};
  let general = "Could not submit ticket.";
  if (!(err instanceof Error)) return { fields, general };

  try {
    const data = JSON.parse(err.message) as Record<string, unknown>;
    for (const [key, value] of Object.entries(data)) {
      const text = Array.isArray(value) ? value.join(" ") : String(value);
      if (key === "subject" || key === "message" || key === "category") {
        fields[key] = text;
      } else {
        general = text; // e.g. "detail"
      }
    }
    if (Object.keys(fields).length > 0) general = "";
  } catch {
    general = err.message || general; // not JSON, show as is
  }
  return { fields, general };
}

function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<SupportTicketItem["category"]>("general");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    fetchSupportTickets()
      .then(setTickets)
      .catch(() => setTickets([]))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    // Check in the browser first so the user gets instant feedback
    const clientErrors: FieldErrors = {};
    if (trimmedSubject.length < 3) clientErrors.subject = "Please enter a short subject.";
    if (trimmedMessage.length < 10)
      clientErrors.message = `Please describe your issue (at least 10 characters). You have ${trimmedMessage.length}.`;
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      const created = await createSupportTicket({
        subject: trimmedSubject,
        category,
        message: trimmedMessage,
      });
      setTickets((prev) => [created, ...prev]);
      setSubject("");
      setMessage("");
      toast.success("Support ticket submitted.");
    } catch (err) {
      const { fields, general } = parseApiError(err);
      setErrors(fields);
      if (general) toast.error(general);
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
              onChange={(e) => {
                setSubject(e.target.value);
                if (errors.subject) setErrors((p) => ({ ...p, subject: undefined }));
              }}
              placeholder="Brief summary of your issue"
              aria-invalid={!!errors.subject}
              required
            />
            {errors.subject && <p className="mt-1 text-xs text-destructive">{errors.subject}</p>}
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
            {errors.category && <p className="mt-1 text-xs text-destructive">{errors.category}</p>}
          </div>
          <div>
            <Label className="mb-1.5 block">Message</Label>
            <Textarea
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
              }}
              placeholder="Describe how we can help..."
              rows={4}
              aria-invalid={!!errors.message}
              required
            />
            <div className="mt-1 flex justify-between gap-3 text-xs">
              <span className="text-destructive">{errors.message}</span>
              <span className="shrink-0 text-muted-foreground">
                {message.trim().length}/10 minimum
              </span>
            </div>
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