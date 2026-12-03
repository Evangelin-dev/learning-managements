import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState, PageHeader, ProgressBar, StatusBadge } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCourse } from "@/lib/data";
import { fetchEnrollments, type EnrollmentItem } from "@/lib/learning";

export const Route = createFileRoute("/dashboard/courses")({
  head: () => ({ meta: [{ title: "My Courses — Vilaiyosai" }] }),
  component: MyCoursesPage,
});

function MyCoursesPage() {
  const [items, setItems] = useState<EnrollmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetchEnrollments()
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((item) =>
    item.course_title.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <PageHeader title="My Courses" description="All courses you are enrolled in." />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search your courses"
          className="bg-surface pl-9"
        />
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading courses...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses found"
          description="You have not enrolled in any matching courses yet."
          action={
            <Button asChild>
              <Link to="/courses">Explore courses</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const course = getCourse(item.course_id);
            return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-soft"
              >
                {course?.image && (
                  <img src={course.image} alt="" className="aspect-video w-full object-cover" />
                )}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{item.course_title}</p>
                    <StatusBadge status={item.access_status} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Access: {item.expires_label}</p>
                  <ProgressBar value={item.progress} className="mt-4" />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.completed_lessons} of {item.total_lessons} lessons ({item.progress}%)
                  </p>
                  <Button asChild size="sm" className="mt-4 w-full">
                    <Link to="/learn/$courseId" params={{ courseId: item.course_id }}>
                      Open course
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
