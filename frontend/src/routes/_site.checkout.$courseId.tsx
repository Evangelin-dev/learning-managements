import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { KeyRound, Lock } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CourseItem } from "@/lib/admin";
import { API_BASE_URL, useAuth } from "@/lib/auth";
import { formatPrice, getCourse } from "@/lib/data";
import { redeemAccessKey } from "@/lib/learning";
import { CourseDisclaimer } from "@/components/site/CourseDisclaimer";

export const Route = createFileRoute("/_site/checkout/$courseId")({
  loader: async ({ params }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/courses/${params.courseId}/`);
      if (res.ok) {
        const c = (await res.json()) as CourseItem;
        return {
          course: {
            id: c.slug,
            title: c.title,
            price: c.price,
            discountPrice: c.discount_price,
          },
        };
      }
    } catch {
      // fallback
    }
    const staticCourse = getCourse(params.courseId);
    if (!staticCourse) throw notFound();
    return {
      course: {
        id: staticCourse.id,
        title: staticCourse.title,
        price: staticCourse.price,
        discountPrice: staticCourse.discountPrice,
      },
    };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `Unlock ${loaderData.course.title} — Vilaiyosai` : "Checkout" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { course } = Route.useLoaderData();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [accessKey, setAccessKey] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);

  const finalPrice = course.discountPrice || course.price;

  const handleRedeem = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please log in first to unlock this course.");
      navigate({ to: "/login" });
      return;
    }
    if (!disclaimerAccepted) {
      toast.error("Please accept the disclaimer before unlocking this course.");
      return;
    }
    if (!accessKey.trim()) return;
    try {
      localStorage.setItem(
        "disclaimer-acceptance",
        JSON.stringify({
          courseName: course.title,
          disclaimerVersion: "1.0",
          accepted: true,
          acceptedAt: new Date().toISOString(),
        }),
      );
    } catch {
      toast.error("Unable to save disclaimer acceptance. Please try again.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await redeemAccessKey(accessKey.trim(), true, "1.0");
      toast.success(`${res.course_title} unlocked!`);
      navigate({ to: "/learn/$courseId", params: { courseId: res.course_id } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid access key.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page py-12">
      <div className="mx-auto max-w-lg rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Lock className="h-4 w-4" />
          <span>Course Unlock</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold">{course.title}</h1>
        <p className="mt-1 text-lg font-semibold text-primary">{formatPrice(finalPrice)}</p>

        <form onSubmit={handleRedeem} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Enter your one-time Access Key
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={accessKey}
                onChange={(e) => setAccessKey(e.target.value)}
                placeholder="VLY-XXXX-XXXX"
                className="pl-9 font-mono uppercase"
                required
              />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Once redeemed, this course is unlocked in your dashboard for 1 year.
            </p>
          </div>
          <CourseDisclaimer
            id="checkout-course-disclaimer"
            checked={disclaimerAccepted}
            onCheckedChange={setDisclaimerAccepted}
          />
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={submitting || !disclaimerAccepted}
          >
            {submitting ? "Unlocking..." : "Unlock & Start Learning"}
          </Button>
        </form>

        <div className="mt-6 border-t border-border pt-4 text-center text-xs text-muted-foreground">
          <Link
            to="/courses/$courseId"
            params={{ courseId: course.id }}
            className="hover:underline"
          >
            ← Back to course
          </Link>
        </div>
      </div>
    </div>
  );
}
