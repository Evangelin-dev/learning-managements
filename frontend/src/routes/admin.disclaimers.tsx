import { createFileRoute } from "@tanstack/react-router";
import { Search, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { EmptyState, PageHeader, StatusBadge } from "@/components/dashboard/common";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  fetchAdminAccessKeys,
  fetchAdminOrders,
} from "@/lib/admin";

export const Route = createFileRoute("/admin/disclaimers")({
  head: () => ({ meta: [{ title: "Disclaimer Acceptances — Admin" }] }),
  component: AdminDisclaimerAcceptancesPage,
});

type AcceptanceRecord = {
  id: string;
  source: "Access Key" | "Order";
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  keyCode: string;
  version: string;
  acceptedAt: string;
};

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

function AdminDisclaimerAcceptancesPage() {
  const [q, setQ] = useState("");
  const [records, setRecords] = useState<AcceptanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchAdminOrders(), fetchAdminAccessKeys()])
      .then(([orders, keys]) => {
        const orderRecords: AcceptanceRecord[] = orders
          .filter((order) => order.disclaimer_accepted && order.disclaimer_accepted_at)
          .map((order) => ({
            id: `order-${order.id}`,
            source: "Order",
            studentName: order.user_name,
            studentEmail: order.user_email,
            courseTitle: order.course_title,
            keyCode: order.transaction_id || "-",
            version: order.disclaimer_version || "1.0",
            acceptedAt: order.disclaimer_accepted_at as string,
          }));

        const keyRecords: AcceptanceRecord[] = keys
          .filter((key) => key.is_used && key.disclaimer_accepted && key.disclaimer_accepted_at)
          .map((key) => ({
            id: `key-${key.id}`,
            source: "Access Key",
            studentName: key.used_by_name || "Unknown user",
            studentEmail: key.used_by_email,
            courseTitle: key.course_title,
            keyCode: key.code,
            version: key.disclaimer_version || "1.0",
            acceptedAt: key.disclaimer_accepted_at as string,
          }));

        setRecords(
          [...orderRecords, ...keyRecords].sort(
            (a, b) =>
              new Date(b.acceptedAt).getTime() - new Date(a.acceptedAt).getTime(),
          ),
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return records;
    return records.filter((record) =>
      [
        record.studentName,
        record.studentEmail,
        record.courseTitle,
        record.keyCode,
        record.source,
      ].some((value) => value.toLowerCase().includes(term)),
    );
  }, [q, records]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Disclaimer Acceptances"
        description="Students who accepted the investment course disclaimer before unlocking a course."
      />

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Search student, course, source or key"
          className="bg-surface pl-9"
        />
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading disclaimer records...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No disclaimer acceptances found"
          description="Accepted records will appear here after a course is unlocked."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Student</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Key / Reference</TableHead>
                <TableHead>Disclaimer</TableHead>
                <TableHead className="pr-5">Accepted Date & Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="pl-5">
                    <span className="block font-medium">{record.studentName}</span>
                    <span className="block text-xs text-muted-foreground">
                      {record.studentEmail}
                    </span>
                  </TableCell>
                  <TableCell>{record.courseTitle}</TableCell>
                  <TableCell>
                    <StatusBadge status={record.source === "Access Key" ? "active" : "paid"} />
                  </TableCell>
                  <TableCell className="font-mono text-xs">{record.keyCode}</TableCell>
                  <TableCell>
                    <span className="font-medium text-success">Accepted</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      v{record.version}
                    </span>
                  </TableCell>
                  <TableCell className="pr-5 whitespace-nowrap">
                    {formatDateTime(record.acceptedAt)}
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
