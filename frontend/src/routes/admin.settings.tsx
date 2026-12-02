import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Download,
  Filter,
  Inbox,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Send,
  Trash2,
  User,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader, Panel } from "@/components/dashboard/common";
import { BRAND } from "@/lib/data";

interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  orderId?: string;
  message: string;
  createdAt: string;
  status: "new" | "in-progress" | "resolved";
  priority: "high" | "normal";
  adminNote?: string;
}

const STORAGE_KEY = "vilaiyosai_contacts";

const SEED_INQUIRIES: ContactInquiry[] = [
  {
    id: "CNT-10821",
    name: "Rohan Sharma",
    email: "rohan.sharma@gmail.com",
    phone: "+91 98234 56789",
    topic: "Course enquiry",
    message: "Hi, does the AI Engineering course include lifetime access to pre-recorded videos and future project updates?",
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    status: "new",
    priority: "normal",
  },
  {
    id: "CNT-10819",
    name: "Priya Sundaram",
    email: "priya.s@outlook.com",
    phone: "+91 97112 34567",
    topic: "Payment issue",
    orderId: "ORD-10482",
    message: "Amount was deducted via UPI for ORD-10482 but the order status showed pending. Can you please check and activate the course?",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    status: "new",
    priority: "high",
  },
  {
    id: "CNT-10795",
    name: "Vikram Mehta",
    email: "vikram.mehta@techcorp.in",
    phone: "+91 98760 11223",
    topic: "Enterprise / Bulk access",
    message: "We want to enroll a team of 15 engineers in the AI Agents course. Do you offer corporate invoices with GST?",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 22).toISOString(),
    status: "in-progress",
    priority: "normal",
    adminNote: "Sent enterprise quotation PDF via email on Dec 1.",
  },
  {
    id: "CNT-10780",
    name: "Ananya Iyer",
    email: "ananya.iyer@gmail.com",
    topic: "Technical support",
    message: "Lesson 4 code repository link was showing 404 earlier, but I tried again and it is working now. Thank you!",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    status: "resolved",
    priority: "normal",
  },
];

export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: "Settings & Contacts — Admin" },
      { name: "description", content: "Platform settings and student contact inquiries." },
    ],
  }),
  component: SettingsWithContacts,
});

function SettingsWithContacts() {
  const [activeTab, setActiveTab] = useState("general");
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "new" | "in-progress" | "resolved">("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [selectedInquiry, setSelectedInquiry] = useState<ContactInquiry | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [replyText, setReplyText] = useState("");

  // Check URL query param for default tab (e.g. /admin/settings?tab=contacts)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam && ["general", "payments", "videos", "contacts"].includes(tabParam)) {
        setActiveTab(tabParam);
      }
    }
  }, []);

  // Load inquiries from localStorage + seed
  const loadInquiries = () => {
    try {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setInquiries(parsed);
            return;
          }
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_INQUIRIES));
        setInquiries(SEED_INQUIRIES);
      }
    } catch {
      setInquiries(SEED_INQUIRIES);
    }
  };

  useEffect(() => {
    loadInquiries();
  }, []);

  const saveInquiries = (updated: ContactInquiry[]) => {
    setInquiries(updated);
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }
    } catch (err) {
      console.error("Storage error:", err);
    }
  };

  const updateStatus = (id: string, newStatus: ContactInquiry["status"]) => {
    const updated = inquiries.map((item) =>
      item.id === id ? { ...item, status: newStatus } : item
    );
    saveInquiries(updated);
    if (selectedInquiry && selectedInquiry.id === id) {
      setSelectedInquiry({ ...selectedInquiry, status: newStatus });
    }
    toast.success(`Inquiry marked as ${newStatus}`);
  };

  const saveNote = () => {
    if (!selectedInquiry) return;
    const updated = inquiries.map((item) =>
      item.id === selectedInquiry.id ? { ...item, adminNote } : item
    );
    saveInquiries(updated);
    setSelectedInquiry({ ...selectedInquiry, adminNote });
    toast.success("Admin note saved");
  };

  const deleteInquiry = (id: string) => {
    const updated = inquiries.filter((item) => item.id !== id);
    saveInquiries(updated);
    if (selectedInquiry?.id === id) setSelectedInquiry(null);
    toast.success("Inquiry deleted");
  };

  const addTestInquiry = () => {
    const randomId = Math.floor(10000 + Math.random() * 90000);
    const testItem: ContactInquiry = {
      id: `CNT-${randomId}`,
      name: "Akash Verma",
      email: "akash.verma@example.com",
      phone: "+91 98989 12345",
      topic: "Course enquiry",
      message: "I want to purchase the AI course. Can I watch lessons on both phone and laptop?",
      createdAt: new Date().toISOString(),
      status: "new",
      priority: "normal",
    };
    const updated = [testItem, ...inquiries];
    saveInquiries(updated);
    toast.success("New test inquiry added!");
  };

  const exportCSV = () => {
    if (inquiries.length === 0) return toast.error("No inquiries to export");
    const headers = ["ID", "Name", "Email", "Phone", "Topic", "Order ID", "Status", "Priority", "Created At", "Message", "Admin Note"];
    const rows = inquiries.map((i) => [
      i.id,
      `"${i.name.replace(/"/g, '""')}"`,
      i.email,
      i.phone || "",
      `"${i.topic}"`,
      i.orderId || "",
      i.status,
      i.priority,
      i.createdAt,
      `"${i.message.replace(/"/g, '""')}"`,
      `"${(i.adminNote || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `vilaiyosai-contact-inquiries-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Inquiries exported to CSV");
  };

  // Stats
  const counts = useMemo(() => {
    const total = inquiries.length;
    const newCount = inquiries.filter((i) => i.status === "new").length;
    const inProgressCount = inquiries.filter((i) => i.status === "in-progress").length;
    const resolvedCount = inquiries.filter((i) => i.status === "resolved").length;
    return { total, newCount, inProgressCount, resolvedCount };
  }, [inquiries]);

  // Filtered list
  const filtered = useMemo(() => {
    return inquiries.filter((i) => {
      if (statusFilter !== "all" && i.status !== statusFilter) return false;
      if (topicFilter !== "all" && i.topic !== topicFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesName = i.name.toLowerCase().includes(q);
        const matchesEmail = i.email.toLowerCase().includes(q);
        const matchesMsg = i.message.toLowerCase().includes(q);
        const matchesId = i.id.toLowerCase().includes(q);
        const matchesOrder = i.orderId?.toLowerCase().includes(q);
        if (!matchesName && !matchesEmail && !matchesMsg && !matchesId && !matchesOrder) {
          return false;
        }
      }
      return true;
    });
  }, [inquiries, statusFilter, topicFilter, search]);

  const saveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Settings saved");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Contacts"
        description="Configure platform settings, payment options, and manage student contact submissions."
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-muted/70 p-1">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="videos">Video</TabsTrigger>
          <TabsTrigger value="contacts" className="relative flex items-center gap-2">
            <Mail className="h-4 w-4" />
            <span>Contact Inquiries</span>
            {counts.newCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0056B3] px-1.5 text-[11px] font-bold text-white">
                {counts.newCount}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* =========================================
            TAB 1: GENERAL SETTINGS
        ========================================= */}
        <TabsContent value="general">
          <Panel>
            <form onSubmit={saveSettings} className="grid max-w-xl gap-4">
              <div>
                <Label className="mb-1.5 block">Platform name</Label>
                <Input defaultValue={BRAND.name} />
              </div>
              <div>
                <Label className="mb-1.5 block">Support email</Label>
                <Input defaultValue={BRAND.email} />
              </div>
              <div>
                <Label className="mb-1.5 block">Phone</Label>
                <Input defaultValue={BRAND.phone} />
              </div>
              <Button className="w-fit bg-[#0056B3] hover:bg-[#004494]">Save</Button>
            </form>
          </Panel>
        </TabsContent>

        {/* =========================================
            TAB 2: PAYMENTS SETTINGS
        ========================================= */}
        <TabsContent value="payments">
          <Panel>
            <form onSubmit={saveSettings} className="grid max-w-xl gap-4">
              {["UPI", "Cards", "Net banking", "Wallets"].map((m) => (
                <div key={m} className="flex items-center justify-between">
                  <Label>{m}</Label>
                  <Switch defaultChecked />
                </div>
              ))}
              <div>
                <Label className="mb-1.5 block">Refund window (days)</Label>
                <Input type="number" defaultValue={7} />
              </div>
              <p className="text-xs text-muted-foreground">Payment gateway is not connected yet.</p>
              <Button className="w-fit bg-[#0056B3] hover:bg-[#004494]">Save</Button>
            </form>
          </Panel>
        </TabsContent>

        {/* =========================================
            TAB 3: VIDEO SETTINGS
        ========================================= */}
        <TabsContent value="videos">
          <Panel>
            <form onSubmit={saveSettings} className="grid max-w-xl gap-4">
              <div className="flex items-center justify-between">
                <Label>Allow downloads by default</Label>
                <Switch />
              </div>
              <div className="flex items-center justify-between">
                <Label>Show watermark with learner email</Label>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <Label>Auto-play next lesson</Label>
                <Switch defaultChecked />
              </div>
              <Button className="w-fit bg-[#0056B3] hover:bg-[#004494]">Save</Button>
            </form>
          </Panel>
        </TabsContent>

        {/* =========================================
            TAB 4: CONTACT INQUIRIES (FROM CONTACT US FORM)
        ========================================= */}
        <TabsContent value="contacts" className="space-y-6">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-white p-4 shadow-xs">
              <span className="text-xs font-medium text-muted-foreground">Total Inquiries</span>
              <p className="mt-1 text-2xl font-extrabold text-[#001C3C]">{counts.total}</p>
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 shadow-xs">
              <span className="text-xs font-semibold text-[#0056B3]">New / Unanswered</span>
              <p className="mt-1 text-2xl font-extrabold text-[#0056B3]">{counts.newCount}</p>
            </div>
            <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4 shadow-xs">
              <span className="text-xs font-semibold text-amber-700">In Progress</span>
              <p className="mt-1 text-2xl font-extrabold text-amber-700">{counts.inProgressCount}</p>
            </div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-xs">
              <span className="text-xs font-semibold text-emerald-700">Resolved</span>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">{counts.resolvedCount}</p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-2">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by student name, email, query, or order ID…"
                  className="pl-9 bg-white"
                />
              </div>

              <Select value={topicFilter} onValueChange={setTopicFilter}>
                <SelectTrigger className="w-[170px] bg-white hidden sm:flex">
                  <SelectValue placeholder="All Topics" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Topics</SelectItem>
                  <SelectItem value="Course enquiry">Course enquiry</SelectItem>
                  <SelectItem value="Payment issue">Payment issue</SelectItem>
                  <SelectItem value="Refund request">Refund request</SelectItem>
                  <SelectItem value="Technical support">Technical support</SelectItem>
                  <SelectItem value="Enterprise / Bulk access">Enterprise / Bulk</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={loadInquiries}
                className="gap-1.5 bg-white text-xs"
                title="Refresh messages"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={exportCSV}
                className="gap-1.5 bg-white text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
              <Button
                size="sm"
                onClick={addTestInquiry}
                className="gap-1.5 bg-[#0056B3] hover:bg-[#004494] text-xs text-white"
              >
                + Test Inquiry
              </Button>
            </div>
          </div>

          {/* Status Tabs Filter */}
          <div className="flex gap-2 border-b border-border pb-3">
            {[
              { id: "all", label: "All Messages", count: counts.total },
              { id: "new", label: "New", count: counts.newCount },
              { id: "in-progress", label: "In Progress", count: counts.inProgressCount },
              { id: "resolved", label: "Resolved", count: counts.resolvedCount },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  statusFilter === tab.id
                    ? "bg-[#0056B3] text-white shadow-xs"
                    : "bg-white text-muted-foreground border border-border hover:bg-muted"
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                    statusFilter === tab.id ? "bg-white/20 text-white" : "bg-muted text-foreground"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Inquiries List */}
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
              <Inbox className="mx-auto h-12 w-12 text-muted-foreground/40" />
              <h3 className="mt-3 text-base font-semibold text-[#001C3C]">No inquiries found</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {search || statusFilter !== "all" || topicFilter !== "all"
                  ? "Try resetting your search query or filters."
                  : "When users submit the Contact Us form, inquiries appear here in real time."}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={addTestInquiry}
                className="mt-4 gap-1.5 text-xs"
              >
                Generate a demo inquiry
              </Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
              <div className="divide-y divide-border">
                {filtered.map((item) => {
                  const isNew = item.status === "new";
                  const isHigh = item.priority === "high";

                  return (
                    <div
                      key={item.id}
                      className={`group flex flex-col gap-3 p-4 sm:p-5 transition-colors duration-150 hover:bg-[#FDFEED]/40 sm:flex-row sm:items-center sm:justify-between ${
                        isNew ? "bg-[#D6F5F6]/15" : ""
                      }`}
                    >
                      {/* Left side: Avatar, User Details, Message preview */}
                      <div className="flex items-start gap-3.5 sm:max-w-2xl">
                        <div
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-sm font-bold text-white shadow-xs ${
                            isNew ? "bg-[#0056B3]" : "bg-slate-400"
                          }`}
                        >
                          {item.name.slice(0, 2).toUpperCase()}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-display text-sm font-bold text-[#001C3C]">
                              {item.name}
                            </h4>
                            <span className="text-xs text-muted-foreground font-mono">
                              ({item.id})
                            </span>

                            {isHigh && (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                High Priority
                              </span>
                            )}

                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                item.status === "new"
                                  ? "bg-blue-100 text-blue-700"
                                  : item.status === "in-progress"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-emerald-100 text-emerald-700"
                              }`}
                            >
                              {item.status === "new"
                                ? "New"
                                : item.status === "in-progress"
                                ? "In Progress"
                                : "Resolved"}
                            </span>

                            <span className="rounded-md border border-[#2EC4CC]/40 bg-[#D6F5F6]/40 px-2 py-0.5 text-[10px] font-medium text-[#007C89]">
                              {item.topic}
                            </span>
                          </div>

                          <p className="mt-1 line-clamp-2 text-xs sm:text-sm text-[#001C3C]/80">
                            {item.message}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              <a
                                href={`mailto:${item.email}`}
                                className="hover:text-[#0056B3] hover:underline"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {item.email}
                              </a>
                            </span>

                            {item.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                <span>{item.phone}</span>
                              </span>
                            )}

                            {item.orderId && (
                              <span className="font-mono font-semibold text-[#0056B3]">
                                Ref: {item.orderId}
                              </span>
                            )}

                            <span>• {new Date(item.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right side: Action Buttons */}
                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedInquiry(item);
                            setAdminNote(item.adminNote || "");
                            setReplyText(
                              `Dear ${item.name},\n\nThank you for reaching out to Vilaiyosai Support regarding "${item.topic}".\n\n`
                            );
                          }}
                          className="gap-1 bg-white text-xs font-semibold text-[#0056B3] border-[#0056B3]/30 hover:bg-[#D6F5F6]/40"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          View & Reply
                        </Button>

                        {item.status !== "resolved" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => updateStatus(item.id, "resolved")}
                            className="h-8 w-8 text-emerald-600 hover:bg-emerald-50"
                            title="Mark as Resolved"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => updateStatus(item.id, "in-progress")}
                            className="h-8 w-8 text-amber-600 hover:bg-amber-50"
                            title="Reopen"
                          >
                            <Clock className="h-4 w-4" />
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteInquiry(item.id)}
                          className="h-8 w-8 text-muted-foreground hover:text-rose-600 hover:bg-rose-50"
                          title="Delete inquiry"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* =========================================
          VIEW & REPLY DIALOG MODAL
      ========================================= */}
      {selectedInquiry && (
        <Dialog open={!!selectedInquiry} onOpenChange={(open) => !open && setSelectedInquiry(null)}>
          <DialogContent className="max-w-2xl bg-white sm:p-6">
            <DialogHeader>
              <div className="flex items-center justify-between pr-6">
                <div>
                  <DialogTitle className="font-display text-lg font-bold text-[#001C3C]">
                    Inquiry {selectedInquiry.id}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                    Received on{" "}
                    {new Date(selectedInquiry.createdAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </DialogDescription>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                    selectedInquiry.status === "new"
                      ? "bg-blue-100 text-[#0056B3]"
                      : selectedInquiry.status === "in-progress"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {selectedInquiry.status.toUpperCase()}
                </span>
              </div>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Student Metadata Card */}
              <div className="rounded-xl border border-border bg-[#FDFEED]/60 p-3.5 text-xs text-[#001C3C]">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Student</span>
                    <strong className="text-sm font-bold">{selectedInquiry.name}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Email</span>
                    <a
                      href={`mailto:${selectedInquiry.email}`}
                      className="text-[#0056B3] hover:underline font-medium"
                    >
                      {selectedInquiry.email}
                    </a>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Phone</span>
                    <span>{selectedInquiry.phone || "Not provided"}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Topic</span>
                    <span className="font-semibold text-[#007C89]">{selectedInquiry.topic}</span>
                  </div>
                </div>

                {selectedInquiry.orderId && (
                  <div className="mt-3 border-t border-border/60 pt-2 text-xs">
                    <span className="text-muted-foreground">Linked Order ID: </span>
                    <strong className="font-mono text-[#0056B3]">{selectedInquiry.orderId}</strong>
                  </div>
                )}
              </div>

              {/* Message Body */}
              <div>
                <Label className="text-xs font-semibold text-[#001C3C] mb-1.5 block">
                  Student Message
                </Label>
                <div className="rounded-xl border border-border bg-white p-4 text-xs sm:text-sm leading-relaxed text-[#001C3C] shadow-inner whitespace-pre-wrap">
                  {selectedInquiry.message}
                </div>
              </div>

              {/* Quick Actions (Email & WhatsApp) */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  size="sm"
                  asChild
                  className="gap-1.5 bg-[#0056B3] hover:bg-[#004494] text-xs text-white"
                >
                  <a
                    href={`mailto:${selectedInquiry.email}?subject=${encodeURIComponent(
                      `Vilaiyosai Support: Regarding your inquiry (${selectedInquiry.id})`
                    )}&body=${encodeURIComponent(replyText)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Open Email Client to Reply
                  </a>
                </Button>

                {selectedInquiry.phone && (
                  <Button
                    size="sm"
                    variant="outline"
                    asChild
                    className="gap-1.5 text-xs text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                  >
                    <a
                      href={`https://wa.me/${selectedInquiry.phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                        `Hi ${selectedInquiry.name}, this is Vilaiyosai Support regarding your inquiry (${selectedInquiry.id}).`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Reply on WhatsApp
                    </a>
                  </Button>
                )}

                <div className="ml-auto flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">Status:</span>
                  <Select
                    value={selectedInquiry.status}
                    onValueChange={(val: any) => updateStatus(selectedInquiry.id, val)}
                  >
                    <SelectTrigger className="h-8 w-[130px] text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Internal Admin Note */}
              <div className="border-t border-border pt-3">
                <Label className="text-xs font-semibold text-muted-foreground mb-1 block">
                  Internal Team Note (Private)
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="e.g. Sent refund on Razorpay, waiting for customer confirmation..."
                    className="text-xs"
                  />
                  <Button size="sm" variant="outline" onClick={saveNote} className="text-xs">
                    Save Note
                  </Button>
                </div>
              </div>
            </div>

            <DialogFooter className="border-t border-border pt-3 sm:justify-between">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => deleteInquiry(selectedInquiry.id)}
                className="text-xs text-rose-600 hover:bg-rose-50"
              >
                Delete this inquiry
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedInquiry(null)}
                className="text-xs"
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}