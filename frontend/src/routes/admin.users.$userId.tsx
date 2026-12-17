import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { PageHeader, StatusBadge, UserAvatar } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { fetchAdminUser, updateAdminUser } from "@/lib/admin";
import type { AuthUser } from "@/lib/auth";
import { formatDate } from "@/lib/data";

export const Route = createFileRoute("/admin/users/$userId")({
  head: () => ({ meta: [{ title: "User Detail — Admin" }] }),
  component: AdminUserDetailPage,
});

function AdminUserDetailPage() {
  const { userId } = Route.useParams();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchAdminUser(userId)
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [userId]);

  const toggleStatus = async () => {
    if (!user) return;
    setUpdating(true);
    const nextStatus = user.status === "active" ? "inactive" : "active";
    try {
      const updated = await updateAdminUser(user.id, { status: nextStatus });
      setUser(updated);
      toast.success(`User marked as ${updated.status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update user.");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <p className="text-sm text-muted-foreground">Loading user...</p>;
  if (!user) return <p className="text-sm text-destructive">User not found.</p>;

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm">
        <Link to="/admin/users">
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to users
        </Link>
      </Button>

      <PageHeader
        title={user.full_name}
        description={user.email}
        action={
          <Button variant="outline" disabled={updating} onClick={toggleStatus}>
            {user.status === "active" ? "Block user" : "Unblock user"}
          </Button>
        }
      />

      <div className="max-w-xl space-y-4 rounded-xl border border-border bg-card p-6 shadow-soft">
        <div className="flex items-center gap-4">
          <UserAvatar initials={user.initials} size="lg" />
          <div>
            <p className="font-semibold">{user.full_name}</p>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
          <div className="ml-auto">
            <StatusBadge status={user.status} />
          </div>
        </div>
        <div className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
          <div>
            <span className="text-muted-foreground">Phone:</span> {user.phone || "—"}
          </div>
          <div>
            <span className="text-muted-foreground">City:</span> {user.city || "—"}
          </div>
          <div>
            <span className="text-muted-foreground">Role:</span>{" "}
            <span className="capitalize">{user.role}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Joined:</span> {formatDate(user.date_joined)}
          </div>
        </div>
      </div>
    </div>
  );
}
