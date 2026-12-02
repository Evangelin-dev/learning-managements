import { createFileRoute, Link } from "@tanstack/react-router";
import { PlayCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState, PageHeader, ProgressBar } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { fetchEnrollments, type EnrollmentItem } from "@/lib/learning";

export const Route = createFileRoute("/dashboard/learning")({
  head: () => ({ meta: [{ title: "My Learning — Vilaiyosai" }] }),
  component: MyLearningPage,
});

function MyLearningPage() {
  const [items, setItems] = useState<EnrollmentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEnrollments()
      .then((list) => setItems(list.filter((item) => item.access_status === "active")))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="My Learning" description="Pick up right where you left off." />

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading your learning progress...</p>
      ) : items.length === 0 ? (
        <EmptyState
          icon={PlayCircle}
          title="Nothing in progress"
          description="Enroll in a course to track your lesson progress here."
          action={
            <Button asChild>
              <Link to="/courses">Browse courses</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-soft sm:flex-row sm:items-center"
            >
              <div className="flex-1 space-y-2">
                <p className="font-semibold">{item.course_title}</p>
                <ProgressBar value={item.progress} />
                <p className="text-xs text-muted-foreground">
                  {item.completed_lessons} of {item.total_lessons} lessons completed ·{" "}
                  {item.progress}%
                </p>
              </div>
              <Button asChild>
                <Link to="/learn/$courseId" params={{ courseId: item.course_id }}>
                  <PlayCircle className="mr-1.5 h-4 w-4" />
                  Continue learning
                </Link>
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
