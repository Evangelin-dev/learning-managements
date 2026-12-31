import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BookOpen, KeyRound, Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "@/lib/toast";
import { EmptyState, PageHeader, StatusBadge } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getCourse } from "@/lib/data";
import { fetchEnrollments, redeemAccessKey, type EnrollmentItem } from "@/lib/learning";
import { CourseDisclaimer } from "@/components/site/CourseDisclaimer";

export const Route = createFileRoute("/dashboard/courses")({
  head: () => ({ meta: [{ title: "My Courses — Vilaiyosai" }] }),
  component: MyCoursesPage,
});

function MyCoursesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<EnrollmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [accessKey, setAccessKey] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [disclaimerOpen, setDisclaimerOpen] = useState(false);

  const load = () => {
    setLoading(true);
    fetchEnrollments()
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleRedeem = (e: FormEvent) => {
    e.preventDefault();
    if (!accessKey.trim()) return;
    setDisclaimerAccepted(true);
    setDisclaimerOpen(true);
  };

  const confirmRedeem = async () => {
    if (!accessKey.trim()) return;
    setRedeeming(true);
    try {
      const res = await redeemAccessKey(accessKey.trim(), true, "1.0");
      toast.success(`${res.course_title} unlocked!`);
      setAccessKey("");
      setDisclaimerOpen(false);
      setDisclaimerAccepted(false);
      load();
      navigate({ to: "/learn/$courseId", params: { courseId: res.course_id } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid access key.");
    } finally {
      setRedeeming(false);
    }
  };

  const filtered = items.filter((item) =>
    item.course_title.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <PageHeader title="My Courses" description="All courses you are enrolled in." />

      <form
        onSubmit={handleRedeem}
        className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-4 shadow-soft"
      >
        <KeyRound className="h-4 w-4 text-primary" />
        <Input
          value={accessKey}
          onChange={(e) => setAccessKey(e.target.value)}
          placeholder="Have an access key? Enter VLY-XXXX-XXXX"
          className="max-w-xs bg-surface font-mono uppercase"
        />
        <Button type="submit" size="sm" disabled={redeeming || !accessKey.trim()}>
          {redeeming ? "Unlocking..." : "Unlock Course"}
        </Button>
      </form>

      <Dialog open={disclaimerOpen} onOpenChange={(open) => !redeeming && setDisclaimerOpen(open)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Course Disclaimer &amp; Agreement</DialogTitle>
          </DialogHeader>
          <CourseDisclaimer
            id="dashboard-course-disclaimer"
            checked={disclaimerAccepted}
            onCheckedChange={setDisclaimerAccepted}
          />
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={redeeming}
              onClick={() => setDisclaimerOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={redeeming || !disclaimerAccepted}
              onClick={confirmRedeem}
            >
              {redeeming ? "Unlocking..." : "Accept & Unlock"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
            const thumbnail = item.course_thumbnail || course?.image;
            return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-soft"
              >
                {thumbnail ? (
                  <img
                    src={thumbnail}
                    alt={item.course_title}
                    className="aspect-video w-full object-cover"
                  />
                ) : (
                  <div className="grid aspect-video w-full place-items-center bg-gradient-to-br from-[#D6F5F6] via-[#C4F1F1] to-[#B7D7F4] text-[#007C89]">
                    <BookOpen className="h-8 w-8" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{item.course_title}</p>
                    <StatusBadge status={item.access_status} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Access: {item.expires_label} · {item.total_lessons} lesson
                    {item.total_lessons === 1 ? "" : "s"}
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
