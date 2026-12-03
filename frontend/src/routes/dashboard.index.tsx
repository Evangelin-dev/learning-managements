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
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {enrollments.map((e) => {
            const course = getCourse(e.course_id);
            return (
              <Link
                key={e.id}
                to="/learn/$courseId"
                params={{ courseId: e.course_id }}
                className="overflow-hidden rounded-xl border border-border bg-card shadow-soft transition-shadow hover:shadow-card"
              >
                {course?.image && (
                  <img src={course.image} alt="" className="aspect-video w-full object-cover" />
                )}
                <div className="p-4">
                  <p className="font-semibold">{e.course_title}</p>
                  <ProgressBar value={e.progress} className="mt-3" />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {e.progress}% · Continue learning
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
