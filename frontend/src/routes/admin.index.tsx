import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, LifeBuoy, MessageCircle, ShoppingCart, Users } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader, StatCard, StatusBadge } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import {
  fetchAdminCourses,
  fetchAdminDoubts,
  fetchAdminOrders,
  fetchAdminTickets,
  fetchAdminUsers,
  type AdminOrderItem,
  type CourseItem,
  type DoubtThreadItem,
} from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/data";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Dashboard — Admin" }] }),
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [usersCount, setUsersCount] = useState(0);
  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [doubts, setDoubts] = useState<DoubtThreadItem[]>([]);
  const [openTickets, setOpenTickets] = useState(0);

  useEffect(() => {
    Promise.allSettled([
      fetchAdminCourses(),
      fetchAdminUsers(),
      fetchAdminOrders(),
      fetchAdminDoubts({ resolved: "false" }),
      fetchAdminTickets({ status: "open" }),
    ]).then(([c, u, o, d, t]) => {
      if (c.status === "fulfilled") setCourses(c.value);
      if (u.status === "fulfilled") setUsersCount(u.value.length);
      if (o.status === "fulfilled") setOrders(o.value);
      if (d.status === "fulfilled") setDoubts(d.value);
      if (t.status === "fulfilled") setOpenTickets(t.value.length);
    });
  }, []);

  const courseChartData = courses.map((c) => ({
    name: c.title.length > 16 ? `${c.title.slice(0, 16)}…` : c.title,
    lessons: c.lessons.length,
    videos: c.lessons.reduce((n, l) => n + l.videos.length, 0),
  }));

  const orderStatusData = ["paid", "pending", "failed", "refunded"].map((st) => ({
    status: st.toUpperCase(),
    count: orders.filter((o) => o.status === st).length,
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Admin Dashboard" description="Live overview of your platform." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Courses" value={String(courses.length)} icon={BookOpen} />
        <StatCard label="Registered Users" value={String(usersCount)} icon={Users} />
        <StatCard label="Orders" value={String(orders.length)} icon={ShoppingCart} />
        <StatCard label="Open Doubts" value={String(doubts.length)} icon={MessageCircle} />
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-border bg-card p-5 shadow-soft">
          <h2 className="mb-4 text-sm font-semibold">Lessons &amp; Videos by Course</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={courseChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EDF3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="lessons" fill="#0056B3" radius={[6, 6, 0, 0]} name="Lessons" />
                <Bar dataKey="videos" fill="#2EC4CC" radius={[6, 6, 0, 0]} name="Videos" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-border bg-card p-5 shadow-soft">
          <h2 className="mb-4 text-sm font-semibold">Orders by Status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={orderStatusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EDF3" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0056B3" radius={[6, 6, 0, 0]} name="Orders" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-border bg-card p-5 shadow-soft">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent Orders</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin/orders">View all</Link>
            </Button>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-muted-foreground">No orders yet.</p>
          ) : (
            <div className="divide-y divide-border text-sm">
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="flex min-w-0 items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{o.user_name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {o.course_title} · {formatDate(o.created_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-semibold">{formatPrice(o.amount)}</span>
                    <StatusBadge status={o.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 rounded-xl border border-border bg-card p-5 shadow-soft">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Open Doubts &amp; Tickets</h2>
            <div className="flex gap-2">
              <Button asChild variant="ghost" size="sm">
                <Link to="/admin/doubts">Doubts</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link to="/admin/support">
                  <LifeBuoy className="mr-1 h-3.5 w-3.5" />
                  Tickets ({openTickets})
                </Link>
              </Button>
            </div>
          </div>
          {doubts.length === 0 ? (
            <p className="text-xs text-muted-foreground">No open doubts.</p>
          ) : (
            <div className="divide-y divide-border text-sm">
              {doubts.slice(0, 5).map((d) => (
                <div key={d.id} className="py-2.5">
                  <p className="font-medium">{d.student_name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {d.lesson_title} · {d.question}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
