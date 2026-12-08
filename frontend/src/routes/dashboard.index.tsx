import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, CreditCard, LifeBuoy, PlayCircle, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState, PageHeader, ProgressBar, StatCard } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { getCourse } from "@/lib/data";
import { fetchDashboardOverview, type DashboardOverviewResponse } from "@/lib/learning";

export const Route = createFileRoute("/dashboard/")({ component: Overview });

function Overview() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardOverview()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const firstName = user?.full_name.split(" ")[0] || "Learner";
  const enrollments = data?.enrollments ?? [];
  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${firstName}!`}
        description={`${stats?.enrolled_count ?? 0} enrolled course${(stats?.enrolled_count ?? 0) === 1 ? "" : "s"}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Enrolled Courses"
          value={String(stats?.enrolled_count ?? 0)}
          icon={BookOpen}
        />
        <StatCard
          label="Average Progress"
          value={`${stats?.avg_progress ?? 0}%`}
          icon={TrendingUp}
        />
        <StatCard label="Payments" value={String(stats?.total_payments ?? 0)} icon={CreditCard} />
        <StatCard label="Open Tickets" value={String(stats?.open_tickets ?? 0)} icon={LifeBuoy} />
      </div>

      {!loading && enrollments.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-5 shadow-soft lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold">Course Progress Breakdown</h2>
                <p className="text-xs text-muted-foreground">
                  Completion across your {enrollments.length} enrolled course
                  {enrollments.length === 1 ? "" : "s"}
                </p>
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                Avg {stats?.avg_progress ?? 0}%
              </span>
            </div>
            <div className="space-y-3">
              {enrollments.map((e) => (
                <Link
                  key={e.id}
                  to="/learn/$courseId"
                  params={{ courseId: e.course_id }}
                  className="block space-y-1 rounded-lg p-2 transition hover:bg-muted/40"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate font-medium">{e.course_title}</span>
                    <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                      {e.progress}% {e.progress >= 100 ? "· Completed" : "· In progress"}
                    </span>
                  </div>
                  <ProgressBar value={e.progress} />
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-soft">
            <h2 className="text-base font-semibold">Learning Summary</h2>
            <p className="mb-4 text-xs text-muted-foreground">Your overall activity</p>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                <span className="text-muted-foreground">Completed Courses</span>
                <span className="font-semibold">
                  {enrollments.filter((e) => e.progress >= 100).length} / {enrollments.length}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                <span className="text-muted-foreground">In Progress</span>
                <span className="font-semibold">
                  {enrollments.filter((e) => e.progress < 100).length}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                <span className="text-muted-foreground">Total Payments</span>
                <span className="font-semibold">{stats?.total_payments ?? 0}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2">
                <span className="text-muted-foreground">Open Support Tickets</span>
                <span className="font-semibold">{stats?.open_tickets ?? 0}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading your dashboard...</p>
      ) : enrollments.length === 0 ? (
        <EmptyState
          icon={PlayCircle}
          title="No enrolled courses yet"
          description="Explore our courses and start learning at your own pace."
          action={
            <Button asChild>
              <Link to="/courses">Browse courses</Link>
            </Button>
          }
        />
      ) : null}
    </div>
  );
}
