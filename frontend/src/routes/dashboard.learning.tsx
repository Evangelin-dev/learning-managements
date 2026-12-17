import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, BookOpenCheck, Flame, PlayCircle, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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

  const stats = useMemo(() => {
    const completedCourses = items.filter((i) => i.progress >= 100).length;
    const inProgress = items.length - completedCourses;
    const lessonsDone = items.reduce((acc, i) => acc + i.completed_lessons, 0);
    const lessonsTotal = items.reduce((acc, i) => acc + i.total_lessons, 0);
    return { completedCourses, inProgress, lessonsDone, lessonsTotal };
  }, [items]);

  const featured = useMemo(
    () => items.find((i) => i.progress < 100) ?? items[0] ?? null,
    [items],
  );

  return (
    <div className="space-y-6">
      <PageHeader title="My Learning" description="Track your study momentum and jump back in." />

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
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-soft">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                <BookOpenCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Lessons Completed</p>
                <p className="text-lg font-bold">
                  {stats.lessonsDone} / {stats.lessonsTotal}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-soft">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-warning/15 text-warning">
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">In Progress</p>
                <p className="text-lg font-bold">{stats.inProgress}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-soft">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-success/15 text-success">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Completed Courses</p>
                <p className="text-lg font-bold">
                  {stats.completedCourses} / {items.length}
                </p>
              </div>
            </div>
          </div>

          {featured && (
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-[#001C3C] to-[#0056B3] p-6 text-white shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal">
                {featured.progress >= 100 ? "Recently Completed" : "Continue Where You Left Off"}
              </p>
              <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex-1 space-y-2">
                  <h2 className="font-display text-xl font-bold">{featured.course_title}</h2>
                  <p className="text-xs text-white/80">
                    {featured.completed_lessons} of {featured.total_lessons} lessons completed ·{" "}
                    {featured.progress}%
                  </p>
                </div>
                <Button asChild size="lg" className="bg-white text-[#001C3C] hover:bg-white/90">
                  <Link to="/learn/$courseId" params={{ courseId: featured.course_id }}>
                    <PlayCircle className="mr-2 h-4 w-4" />
                    {featured.progress >= 100 ? "Review Course" : "Resume Learning"}
                  </Link>
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">All Active Courses</h3>
            {items.map((item) => {
              const done = item.progress >= 100;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-soft transition hover:shadow-card sm:flex-row sm:items-center"
                >
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{item.course_title}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          done
                            ? "bg-success/15 text-success"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        {done ? "Completed" : "In Progress"}
                      </span>
                    </div>
                    <ProgressBar value={item.progress} />
                    <p className="text-xs text-muted-foreground">
                      {item.completed_lessons} of {item.total_lessons} lessons completed ·{" "}
                      {item.progress}%
                    </p>
                  </div>
                  <Button asChild variant={done ? "outline" : "default"}>
                    <Link to="/learn/$courseId" params={{ courseId: item.course_id }}>
                      {done ? (
                        <>
                          <RotateCcw className="mr-1.5 h-4 w-4" />
                          Review
                        </>
                      ) : (
                        <>
                          <PlayCircle className="mr-1.5 h-4 w-4" />
                          Resume
                        </>
                      )}
                    </Link>
                  </Button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
