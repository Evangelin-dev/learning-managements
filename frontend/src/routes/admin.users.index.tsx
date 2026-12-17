import { createFileRoute, Link } from "@tanstack/react-router";
import { Ban, CheckCircle2, Search, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { EmptyState, PageHeader, StatusBadge, UserAvatar } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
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
import { fetchAdminUsers, updateAdminUser } from "@/lib/admin";
import type { AuthUser } from "@/lib/auth";
import { formatDate } from "@/lib/data";

export const Route = createFileRoute("/admin/users/")({
  head: () => ({
    meta: [{ title: "Users — Admin" }, { name: "description", content: "Registered learners." }],
  }),
  component: UsersPage,
});

function UsersPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [list, setList] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchAdminUsers({ q: q.trim(), status })
      .then(setList)
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [q, status]);

  return (
    <div>
      <PageHeader title="Users" description={`${list.length} registered users`} />
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or email"
            className="bg-surface pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="bg-surface sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All users</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading users...</p>
      ) : list.length === 0 ? (
        <EmptyState icon={Users} title="No users found" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">User</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-5 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="pl-5">
                    <Link
                      to="/admin/users/$userId"
                      params={{ userId: String(u.id) }}
                      className="flex items-center gap-3"
                    >
                      <UserAvatar initials={u.initials} size="sm" />
                      <span>
                        <span className="block font-medium text-primary hover:underline">
                          {u.full_name}
                        </span>
                        <span className="block text-xs text-muted-foreground">{u.email}</span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{u.phone || "—"}</TableCell>
                  <TableCell className="capitalize">{u.role}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(u.date_joined)}</TableCell>
                  <TableCell>
                    <StatusBadge status={u.status} />
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    {u.role !== "admin" && (
                      <Button
                        size="sm"
                        variant={u.status === "active" ? "outline" : "default"}
                        onClick={async () => {
                          const nextStatus = u.status === "active" ? "inactive" : "active";
                          try {
                            const updated = await updateAdminUser(u.id, { status: nextStatus });
                            setList((prev) =>
                              prev.map((x) => (x.id === u.id ? { ...x, ...updated } : x)),
                            );
                            toast.success(
                              nextStatus === "inactive" ? "Student blocked." : "Student unblocked.",
                            );
                          } catch (err) {
                            toast.error(
                              err instanceof Error ? err.message : "Failed to update student",
                            );
                          }
                        }}
                      >
                        {u.status === "active" ? (
                          <>
                            <Ban className="mr-1.5 h-3.5 w-3.5" />
                            Block
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                            Unblock
                          </>
                        )}
                      </Button>
                    )}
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
