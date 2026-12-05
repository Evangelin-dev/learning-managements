import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  Award,
  BarChart3,
  Check,
  Clock,
  Globe,
  Infinity as InfinityIcon,
  MonitorSmartphone,
  PlayCircle,
  Star,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { CourseItem } from "@/lib/admin";
import { API_BASE_URL, useAuth } from "@/lib/auth";
import { COURSE, formatNumber, formatPrice, getCourse, lessonCount, type Course } from "@/lib/data";
import { fetchEnrollments } from "@/lib/learning";
import { VideoPlayer } from "@/components/VideoPlayer";
import { AddToCartButton } from "@/components/site/AddToCartButton";
import { removeFromCart } from "@/lib/cart";

export const Route = createFileRoute("/_site/courses/$courseId")({
  loader: async ({ params }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/courses/${params.courseId}/`);
      if (res.ok) {
        const apiCourse = (await res.json()) as CourseItem;
        const mapped: Course = {
          ...COURSE,
          id: apiCourse.slug,
          title: apiCourse.title,
          subtitle: apiCourse.subtitle || "",
          description: apiCourse.description || "",
          price: apiCourse.price,
          discountPrice: apiCourse.discount_price,
          sections:
            apiCourse.lessons.length > 0
              ? [
                {
                  id: "lessons",
                  title: "Course Lessons",
                  lessons: apiCourse.lessons.map((l) => ({
                    id: String(l.id),
                    title: l.title,
                    duration: `${l.videos.length} video${l.videos.length === 1 ? "" : "s"}`,
                    seconds: l.videos[0]?.duration_seconds ?? 0,
                    preview: true,
                  })),
                },
              ]
              : [],
        };
        return { course: mapped, dbId: apiCourse.id };
      }
      if (res.status === 404) {
        // course was deleted in the backend → also drop it from the cart
        removeFromCart(params.courseId);
      }
    } catch {
      // fall back to static course
    }
    const course = getCourse(params.courseId);
    if (!course) throw notFound();
    return { course, dbId: undefined as number | undefined };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
        { title: `${loaderData.course.title} — Vilaiyosai` },
        { name: "description", content: loaderData.course.subtitle },
        { property: "og:title", content: loaderData.course.title },
        { property: "og:description", content: loaderData.course.subtitle },
        { property: "og:type", content: "website" },
      ]
      : [{ title: "Course not found — Vilaiyosai" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => (
    <div className="container-page py-24 text-center">
      <h1 className="text-2xl font-semibold">Course not found</h1>
      <Button asChild className="mt-6">
        <Link to="/">Back to home</Link>
      </Button>
    </div>
  ),
  component: CourseDetail,
});

function CourseDetail() {
  const { course, dbId } = Route.useLoaderData();
  const { user } = useAuth();
  const [preview, setPreview] = useState(false);
  const [purchased, setPurchased] = useState(false);
  // Admins can open every course, but that is access, not a purchase.
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    // Always start from "not purchased" so the result of a previously viewed
    // course never leaks onto this page while the request is still running.
    setPurchased(false);
    if (!user || user.role === "admin") return;

    let cancelled = false;
    fetchEnrollments()
      .then((list) => {
        if (cancelled) return;
        // Match on the slug and on the database id, whichever the API returns.
        const ids = new Set([String(course.id)]);
        if (dbId != null) ids.add(String(dbId));
        setPurchased(
          list.some((e) => ids.has(String(e.course_id)) && e.access_status === "active"),
        );
      })
      .catch(() => {
        if (!cancelled) setPurchased(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, course.id, dbId]);
  const price = course.discountPrice ?? course.price;
  const off = course.discountPrice
    ? Math.round((1 - course.discountPrice / course.price) * 100)
    : 0;

  return (
    <div>
      <section className="bg-[#001C3C] text-white">
        <div className="container-page grid gap-10 py-12 lg:grid-cols-[1fr_380px] lg:py-16">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-sm text-white/70">
              <Link to="/" className="hover:text-[#2EC4CC]">
                Home
              </Link>{" "}
              /{" "}
              <Link to="/courses" className="hover:text-[#2EC4CC]">
                Courses
              </Link>
            </div>
            <Badge variant="teal" className="mt-4">
              Prerecorded Video Course
            </Badge>
            <h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl">{course.title}</h1>
            <p className="mt-3 max-w-2xl text-lg text-white/80">{course.subtitle}</p>
            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/70">
              <span>{lessonCount(course)} lessons</span>
              <span>Self-paced · Lifetime access</span>
            </p>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_380px]">
        <div className="order-2 space-y-10 lg:order-1">
          <section>
            <h2 className="text-xl font-semibold">About this course</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">{course.description}</p>
          </section>

          <section>
            <div className="flex items-end justify-between">
              <h2 className="text-xl font-semibold">Course content</h2>
              <span className="text-sm text-muted-foreground">
                {course.sections.length} sections · {lessonCount(course)} lessons
              </span>
            </div>
            <Accordion
              type="multiple"
              defaultValue={course.sections[0] ? [course.sections[0].id] : []}
              className="mt-4 overflow-hidden rounded-xl border border-border bg-card"
            >
              {course.sections.map((s, i) => (
                <AccordionItem
                  key={s.id}
                  value={s.id}
                  className="border-b border-border last:border-0"
                >
                  <AccordionTrigger className="px-5 hover:no-underline">
                    <span className="text-left">
                      <span className="block text-xs font-medium text-muted-foreground">
                        Section {i + 1}
                      </span>
                      <span className="font-semibold">{s.title}</span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="px-5">
                    <ul className="divide-y divide-border">
                      {s.lessons.map((l) => (
                        <li
                          key={l.id}
                          className="flex items-center justify-between gap-3 py-3 text-sm"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <PlayCircle
                              className={`h-4 w-4 shrink-0 ${l.preview ? "text-primary" : "text-muted-foreground"}`}
                            />
                            <span className="truncate">{l.title}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-3">
                            {l.preview && (
                              <button
                                onClick={() => setPreview(true)}
                                className="text-xs font-semibold text-primary hover:underline"
                              >
                                Preview
                              </button>
                            )}
                            <span className="text-muted-foreground">{l.duration}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>

          <section className="rounded-xl border border-border bg-card p-6 shadow-soft">
            <h2 className="text-xl font-semibold">Your instructor</h2>
            <div className="mt-4 flex items-start gap-4">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-brand-gradient font-display text-lg font-semibold text-primary-foreground">
                {course.instructorInitials}
              </span>
              <div>
                <h3 className="font-semibold">{course.instructorName}</h3>
                <p className="text-sm text-primary">{course.instructorTitle}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
                  <span>★ {course.rating} rating</span>
                  <span>{formatNumber(course.students)} students</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {course.instructorBio}
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside className="order-1 lg:order-2 lg:-mt-64">
          <div className="sticky top-24 overflow-hidden rounded-xl border border-border bg-card shadow-card">
            <button
              onClick={() => setPreview(true)}
              className="group relative block aspect-video w-full overflow-hidden"
            >
              <img
                src={course.image}
                alt={course.title}
                width={1024}
                height={640}
                className="h-full w-full object-cover"
              />
              <span className="absolute inset-0 grid place-items-center bg-ink/40 transition-colors group-hover:bg-ink/55">
                <span className="flex flex-col items-center gap-2 text-sm font-semibold text-ink-foreground">
                  <PlayCircle className="h-14 w-14" /> Preview this course
                </span>
              </span>
            </button>
            <div className="p-6">
              <div className="flex items-baseline gap-3">
                <span className="font-display text-3xl font-bold">{formatPrice(price)}</span>
                <span className="text-muted-foreground line-through">
                  {formatPrice(course.price)}
                </span>
                <Badge variant="success">{off}% off</Badge>
              </div>
              {isAdmin ? (
                <Button asChild size="lg" className="mt-4 w-full bg-success hover:bg-success/90">
                  <Link to="/learn/$courseId" params={{ courseId: course.id }}>
                    Open Course · Admin access
                  </Link>
                </Button>
              ) : purchased ? (
                <Button asChild size="lg" className="mt-4 w-full bg-success hover:bg-success/90">
                  <Link to="/learn/$courseId" params={{ courseId: course.id }}>
                    Purchased · Open Course
                  </Link>
                </Button>
              ) : (
                <Button asChild size="lg" className="mt-4 w-full">
                  <Link to="/checkout/$courseId" params={{ courseId: course.id }}>
                    Buy Now
                  </Link>
                </Button>
              )}
              <AddToCartButton
                size="lg"
                className="mt-3 w-full"
                item={{
                  id: course.id,
                  title: course.title,
                  subtitle: course.subtitle,
                  price,
                  originalPrice: course.discountPrice ? course.price : undefined,
                  image: course.image,
                  lessons: lessonCount(course),
                }}
              />
              <ul className="mt-5 space-y-2.5 text-sm">
                <li className="flex items-center gap-2">
                  <PlayCircle className="h-4 w-4 text-primary" />
                  {lessonCount(course)} video lessons
                </li>
                <li className="flex items-center gap-2">
                  <InfinityIcon className="h-4 w-4 text-primary" />
                  {course.accessDuration} access
                </li>
                <li className="flex items-center gap-2">
                  <MonitorSmartphone className="h-4 w-4 text-primary" />
                  Watch on mobile and desktop
                </li>
                <li className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-primary" />
                  Certificate of completion
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>

      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent className="max-w-3xl p-0 sm:rounded-xl">
          <DialogHeader className="px-6 pt-6">
            <DialogTitle>
              Preview: {course.sections[0]?.lessons[0]?.title ?? course.title}
            </DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-6">
            <VideoPlayer title={course.sections[0]?.lessons[0]?.title ?? course.title} />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}