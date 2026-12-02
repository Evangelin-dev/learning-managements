
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Filter,
  Inbox,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  StatCard,
  UserAvatar,
} from "@/components/dashboard/common";

import { BRAND, formatDate } from "@/lib/data";
import { API_BASE_URL, getStoredSession } from "@/lib/auth";

export const Route = createFileRoute("/admin/contacts")({
  head: () => ({
    meta: [
      { title: "Contact Inquiries — Admin" },
      {
        name: "description",
        content: "Manage and respond to student inquiries.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminContacts,
});

type InquiryStatus = "new" | "in_progress" | "resolved";

interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
  createdAt: string;
  status: InquiryStatus;
}

const TOPIC_LABELS: Record<string, string> = {
  course_enquiry: "Course enquiry",
  payment_issue: "Payment issue",
  course_access: "Course access problem",
  mentorship: "1:1 Mentorship",
  refund_request: "Refund request",
  other: "Other",
};

const TOPIC_FILTERS = [
  { value: "all", label: "All Topics" },
  { value: "Course enquiry", label: "Course enquiry" },
  { value: "Payment issue", label: "Payment issue" },
  { value: "Course access problem", label: "Course access" },
  { value: "1:1 Mentorship", label: "1:1 Mentorship" },
  { value: "Refund request", label: "Refund request" },
  { value: "Other", label: "Other" },
];

const QUICK_REPLY_TEMPLATES = [
  {
    label: "Payment Verified & Access Given",
    text: "Hello {name},\n\nThank you for reaching out to Vilaiyosai Support. We have verified your transaction and your course access has been activated! You can now log into your account and open 'My Learning'.\n\nHappy Learning,\nVilaiyosai Support Team",
  },
  {
    label: "Pre-recorded Course Information",
    text: "Hello {name},\n\nThank you for your interest in Vilaiyosai. Our lessons are pre-recorded, so you can learn at your own pace.\n\nBest regards,\nVilaiyosai Team",
  },
  {
    label: "Login Account Support",
    text: "Hello {name},\n\nThank you for contacting us. Please log out once and log back in, then check your My Learning section.\n\nBest regards,\nVilaiyosai Team",
  },
  {
    label: "Refund Request Received",
    text: "Hello {name},\n\nWe have received your refund request. Our support team will review it and get back to you.\n\nRegards,\nVilaiyosai Accounts Team",
  },
];

// JWT authentication headers
function getAuthHeaders() {
  const session = getStoredSession();
  const accessToken = session?.tokens?.access;

  if (!accessToken) {
    throw new Error("Your login session has expired. Please login again.");
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  };
}

async function getApiError(response: Response): Promise<string> {
  try {
    const data = await response.json();

    if (typeof data.detail === "string") {
      return data.detail;
    }

    if (typeof data.message === "string") {
      return data.message;
    }

    return "Something went wrong. Please try again.";
  } catch {
    return "Something went wrong. Please try again.";
  }
}

// Fetch contacts from Django database
async function fetchContacts(): Promise<ContactInquiry[]> {
  const response = await fetch(`${API_BASE_URL}/api/contact/list/`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  if (response.status === 401) {
    throw new Error("Login session expired. Please login again.");
  }

  if (response.status === 403) {
    throw new Error("You do not have admin permission to view contacts.");
  }

  if (!response.ok) {
    throw new Error(await getApiError(response));
  }

  const data = await response.json();

  // Supports both normal DRF lists and paginated DRF responses
  const items = Array.isArray(data) ? data : data.results;

  if (!Array.isArray(items)) {
    throw new Error("Invalid contacts response from server.");
  }

  return items.map((item: any) => ({
    id: String(item.id),
    name: item.name || "",
    email: item.email || "",
    phone: item.phone || "",
    topic: TOPIC_LABELS[item.topic] || item.topic || "Other",
    message: item.message || "",
    createdAt: item.created_at,
    status: item.status || "new",
  }));
}

// Update inquiry status
async function saveContactStatus(
  id: string,
  status: InquiryStatus,
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/contact/${id}/status/`,
    {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    },
  );

  if (response.status === 401) {
    throw new Error("Login session expired. Please login again.");
  }

  if (response.status === 403) {
    throw new Error("You do not have permission to update contacts.");
  }

  if (!response.ok) {
    throw new Error(await getApiError(response));
  }
}

// Delete inquiry
async function removeContact(id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/contact/${id}/`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  if (response.status === 401) {
    throw new Error("Login session expired. Please login again.");
  }

  if (response.status === 403) {
    throw new Error("You do not have permission to delete contacts.");
  }

  if (!response.ok) {
    throw new Error(await getApiError(response));
  }
}

function AdminContacts() {
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedInquiry, setSelectedInquiry] =
    useState<ContactInquiry | null>(null);

  const [replyText, setReplyText] = useState("");
  const [dialogStatus, setDialogStatus] =
    useState<InquiryStatus>("new");

  const loadContacts = useCallback(async () => {
    try {
      setLoading(true);
      setApiError("");

      const data = await fetchContacts();
      setInquiries(data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to load contacts.";

      setApiError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadContacts();
  }, [loadContacts]);

  useEffect(() => {
    if (selectedInquiry) {
      setDialogStatus(selectedInquiry.status);
      setReplyText("");
    }
  }, [selectedInquiry]);

  const counts = useMemo(
    () => ({
      total: inquiries.length,
      newCount: inquiries.filter((item) => item.status === "new").length,
      inProgressCount: inquiries.filter(
        (item) => item.status === "in_progress",
      ).length,
      resolvedCount: inquiries.filter(
        (item) => item.status === "resolved",
      ).length,
    }),
    [inquiries],
  );

  const filteredInquiries = useMemo(() => {
    return inquiries.filter((item) => {
      if (activeTab !== "all" && item.status !== activeTab) {
        return false;
      }

      if (topicFilter !== "all" && item.topic !== topicFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();

        return (
          item.name.toLowerCase().includes(query) ||
          item.email.toLowerCase().includes(query) ||
          item.phone.toLowerCase().includes(query) ||
          item.topic.toLowerCase().includes(query) ||
          item.message.toLowerCase().includes(query) ||
          item.id.includes(query)
        );
      }

      return true;
    });
  }, [inquiries, activeTab, topicFilter, searchQuery]);

  const handleStatusChange = async (
    id: string,
    newStatus: InquiryStatus,
  ) => {
    try {
      setUpdatingId(id);

      await saveContactStatus(id, newStatus);

      setInquiries((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, status: newStatus } : item,
        ),
      );

      setSelectedInquiry((previous) =>
        previous?.id === id
          ? { ...previous, status: newStatus }
          : previous,
      );

      setDialogStatus(newStatus);

      toast.success(
        `Inquiry marked as ${newStatus.replace("_", " ")}`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Status update failed.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveStatus = async () => {
    if (!selectedInquiry) return;

    await handleStatusChange(selectedInquiry.id, dialogStatus);
  };

  const handleDelete = async (id: string) => {
    try {
      await removeContact(id);

      setInquiries((previous) =>
        previous.filter((item) => item.id !== id),
      );

      if (selectedInquiry?.id === id) {
        setSelectedInquiry(null);
      }

      toast.success("Contact inquiry deleted successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete inquiry.",
      );
    }
  };

  const handleSendEmailReply = () => {
    if (!selectedInquiry) return;

    if (!replyText.trim()) {
      toast.error("Please enter a reply message.");
      return;
    }

    const subject = encodeURIComponent(
      `Re: [Vilaiyosai Support] ${selectedInquiry.topic}`,
    );

    const body = encodeURIComponent(replyText);

    window.location.href =
      `mailto:${selectedInquiry.email}?subject=${subject}&body=${body}`;

    toast.success("Email application opened. Please send your email there.");
  };

  const applyTemplate = (template: string) => {
    if (!selectedInquiry) return;

    const personalized = template.replace(
      /{name}/g,
      selectedInquiry.name.split(" ")[0],
    );

    setReplyText(personalized);
  };

  const handleExportCSV = () => {
    if (inquiries.length === 0) {
      toast.error("No inquiries to export.");
      return;
    }

    const headers = [
      "Inquiry ID",
      "Name",
      "Email",
      "Phone",
      "Topic",
      "Status",
      "Date",
      "Message",
    ];

    const escapeCSV = (value: string) =>
      `"${String(value).replace(/"/g, '""')}"`;

    const rows = inquiries.map((item) =>
      [
        item.id,
        item.name,
        item.email,
        item.phone,
        item.topic,
        item.status,
        new Date(item.createdAt).toLocaleString(),
        item.message,
      ]
        .map(escapeCSV)
        .join(","),
    );

    const csvContent = [
      headers.join(","),
      ...rows,
    ].join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `vilaiyosai-contact-inquiries-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    anchor.click();
    URL.revokeObjectURL(url);

    toast.success("Contact inquiries exported to CSV.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contact Inquiries"
        description="Review student questions, resolve payment or access queries, and reply directly."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadContacts()}
              disabled={loading}
              className="gap-1.5"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="gap-1.5"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>

            <a
              href={`mailto:${BRAND.email}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#001C3C] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#002d60]"
            >
              <Mail className="h-3.5 w-3.5 text-[#2EC4CC]" />
              Open Support Mailbox
            </a>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Inquiries"
          value={counts.total.toString()}
          icon={Inbox}
          tone="primary"
        />
        <StatCard
          label="New / Unread"
          value={counts.newCount.toString()}
          icon={AlertCircle}
          tone="warning"
        />
        <StatCard
          label="In Progress"
          value={counts.inProgressCount.toString()}
          icon={Clock}
          tone="teal"
        />
        <StatCard
          label="Resolved"
          value={counts.resolvedCount.toString()}
          icon={CheckCircle2}
          tone="success"
        />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="h-auto flex-wrap gap-1 p-1">
            <TabsTrigger value="all" className="text-xs sm:text-sm">
              All ({counts.total})
            </TabsTrigger>
            <TabsTrigger value="new" className="text-xs sm:text-sm">
              New ({counts.newCount})
            </TabsTrigger>
            <TabsTrigger value="in_progress" className="text-xs sm:text-sm">
              In Progress ({counts.inProgressCount})
            </TabsTrigger>
            <TabsTrigger value="resolved" className="text-xs sm:text-sm">
              Resolved ({counts.resolvedCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Select value={topicFilter} onValueChange={setTopicFilter}>
            <SelectTrigger className="h-9 w-full bg-card text-xs sm:w-48">
              <Filter className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
              <SelectValue placeholder="All Topics" />
            </SelectTrigger>
            <SelectContent>
              {TOPIC_FILTERS.map((topic) => (
                <SelectItem key={topic.value} value={topic.value}>
                  {topic.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by name, email..."
              className="h-9 bg-card pl-8.5 text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <RefreshCw className="mx-auto mb-3 h-6 w-6 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">
            Loading enquiries from database...
          </p>
        </div>
      ) : apiError ? (
        <div className="rounded-xl border border-red-200 bg-card p-8 text-center">
          <AlertCircle className="mx-auto mb-3 h-8 w-8 text-red-500" />
          <p className="font-medium text-red-600">{apiError}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadContacts()}
            className="mt-4 gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </Button>
        </div>
      ) : filteredInquiries.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No contact inquiries found"
          description={
            searchQuery || topicFilter !== "all" || activeTab !== "all"
              ? "Try clearing your filters or search keywords."
              : "When users submit the Contact Us form, their enquiries will appear here."
          }
          action={
            (searchQuery ||
              topicFilter !== "all" ||
              activeTab !== "all") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveTab("all");
                  setTopicFilter("all");
                  setSearchQuery("");
                }}
              >
                Clear all filters
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="w-16 pl-4">Status</TableHead>
                <TableHead className="min-w-48">Sender</TableHead>
                <TableHead className="min-w-36">Topic</TableHead>
                <TableHead className="max-w-xs">Message</TableHead>
                <TableHead className="w-32">Received</TableHead>
                <TableHead className="w-40 pr-4 text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {filteredInquiries.map((item) => {
                const initials = item.name
                  .split(" ")
                  .map((word) => word[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer transition-colors hover:bg-muted/20"
                    onClick={() => setSelectedInquiry(item)}
                  >
                    <TableCell className="pl-4">
                      <InquiryStatusBadge status={item.status} />
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-3">
                        <UserAvatar initials={initials} size="sm" />
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">
                            {item.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.email}
                          </p>
                          {item.phone && (
                            <p className="text-[11px] text-muted-foreground/80">
                              {item.phone}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className="inline-block rounded-md bg-secondary/80 px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                        {item.topic}
                      </span>
                    </TableCell>

                    <TableCell className="max-w-xs">
                      <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {item.message}
                      </p>
                    </TableCell>

                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatTimeAgo(item.createdAt)}
                    </TableCell>

                    <TableCell
                      className="pr-4 text-right"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2.5 text-xs text-primary"
                          onClick={() => setSelectedInquiry(item)}
                        >
                          View
                        </Button>

                        {item.status !== "resolved" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Mark as Resolved"
                            disabled={updatingId === item.id}
                            className="h-8 w-8 text-emerald-600"
                            onClick={() =>
                              void handleStatusChange(item.id, "resolved")
                            }
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Mark as In Progress"
                            disabled={updatingId === item.id}
                            className="h-8 w-8 text-amber-600"
                            onClick={() =>
                              void handleStatusChange(item.id, "in_progress")
                            }
                          >
                            <Clock className="h-4 w-4" />
                          </Button>
                        )}

                        <ConfirmDialog
                          title="Delete contact inquiry?"
                          description={`This will permanently delete the inquiry from ${item.name}.`}
                          confirmLabel="Delete"
                          onConfirm={() => handleDelete(item.id)}
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Delete inquiry"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          }
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {selectedInquiry && (
        <Dialog
          open={!!selectedInquiry}
          onOpenChange={(open) => !open && setSelectedInquiry(null)}
        >
          <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
            <DialogHeader className="border-b border-border pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    #{selectedInquiry.id}
                  </span>
                  <InquiryStatusBadge status={selectedInquiry.status} />
                </div>
                <span className="text-xs text-muted-foreground">
                  Received {new Date(selectedInquiry.createdAt).toLocaleString()}
                </span>
              </div>

              <DialogTitle className="mt-2 text-xl font-bold">
                {selectedInquiry.topic}
              </DialogTitle>
              <DialogDescription>
                From {selectedInquiry.name} ({selectedInquiry.email})
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/40 p-3.5 text-xs">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    initials={selectedInquiry.name
                      .split(" ")
                      .map((word) => word[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  />
                  <div>
                    <p className="font-semibold text-foreground">
                      {selectedInquiry.name}
                    </p>
                    <a
                      href={`mailto:${selectedInquiry.email}`}
                      className="text-primary hover:underline"
                    >
                      {selectedInquiry.email}
                    </a>
                    {selectedInquiry.phone && (
                      <p className="text-muted-foreground">
                        {selectedInquiry.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <a
                    href={`mailto:${selectedInquiry.email}`}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium"
                  >
                    <Mail className="h-3 w-3" />
                    Mail
                  </a>

                  {selectedInquiry.phone && (
                    <>
                      <a
                        href={`https://wa.me/${selectedInquiry.phone.replace(/[\s+-]/g, "")}?text=${encodeURIComponent(`Hi ${selectedInquiry.name}, regarding your query on Vilaiyosai...`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
                      >
                        <MessageCircle className="h-3 w-3" />
                        WhatsApp
                      </a>
                      <a
                        href={`tel:${selectedInquiry.phone.replace(/\s/g, "")}`}
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium"
                      >
                        <Phone className="h-3 w-3" />
                        Call
                      </a>
                    </>
                  )}
                </div>
              </div>

              <div>
                <Label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Student Message
                </Label>
                <div className="relative rounded-xl border border-border bg-surface p-4 text-sm leading-relaxed">
                  <p className="whitespace-pre-wrap">
                    {selectedInquiry.message}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(selectedInquiry.message);
                      toast.success("Message copied to clipboard.");
                    }}
                    className="absolute right-3 top-3 rounded-md p-1 text-muted-foreground hover:bg-muted"
                    title="Copy message"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Quick Reply Templates
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    Personalised with student name
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_REPLY_TEMPLATES.map((template) => (
                    <button
                      key={template.label}
                      type="button"
                      onClick={() => applyTemplate(template.text)}
                      className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium transition-all hover:border-primary hover:bg-primary/5 hover:text-primary"
                    >
                      ⚡ {template.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Compose Email Reply
                </Label>
                <Textarea
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  placeholder={`Write your response to ${selectedInquiry.name}...`}
                  rows={5}
                  className="resize-none font-sans text-xs leading-relaxed"
                />
              </div>

              <div>
                <Label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Update Status
                </Label>
                <Select
                  value={dialogStatus}
                  onValueChange={(value) =>
                    setDialogStatus(value as InquiryStatus)
                  }
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="mt-4 border-t border-border pt-4 sm:justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleSaveStatus()}
                disabled={updatingId === selectedInquiry.id}
              >
                Save Status
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedInquiry(null)}
                >
                  Close
                </Button>
                <Button
                  size="sm"
                  onClick={handleSendEmailReply}
                  className="gap-1.5 bg-[#0056B3] text-white hover:bg-[#004494]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Open Email Reply
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  if (status === "new") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2EC4CC]/15 px-2.5 py-0.5 text-xs font-semibold text-[#007C89]">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#2EC4CC]" />
        New
      </span>
    );
  }

  if (status === "in_progress") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
        <Clock className="h-3 w-3" />
        In Progress
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
      <CheckCircle2 className="h-3 w-3" />
      Resolved
    </span>
  );
}

function formatTimeAgo(isoString: string): string {
  try {
    const diffMs = Date.now() - new Date(isoString).getTime();

    if (!Number.isFinite(diffMs)) {
      return formatDate(isoString);
    }

    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 60) {
      return diffMins <= 1 ? "Just now" : `${diffMins}m ago`;
    }

    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }

    if (diffDays === 1) {
      return "Yesterday";
    }

    if (diffDays < 7) {
      return `${diffDays}d ago`;
    }

    return formatDate(isoString);
  } catch {
    return formatDate(isoString);
  }
}
