
import { useEffect, useMemo, useState } from "react";
import { PaymentModal } from "@/components/site/PaymentModal";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Award,
  Check,
  Infinity as InfinityIcon,
  MonitorSmartphone,
  PlayCircle,
  BookOpen,
  Video,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

import { API_BASE_URL } from "@/lib/auth";
import { AddToCartButton } from "@/components/site/AddToCartButton";
import type { CartItem } from "@/lib/cart";
import { VideoPlayer } from "@/components/VideoPlayer";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ApiVideo = {
  id: number;
  title: string;
  video_src?: string;
  thumbnail_src?: string;
  duration_seconds: number;
  order: number;
  is_published: boolean;
};

type ApiLesson = {
  id: number;
  title: string;
  order: number;
  is_published: boolean;
  videos: ApiVideo[];
};

type ApiCourse = {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  price: number;
  discount_price: number;
  status: string;
  lessons: ApiLesson[];
};

export const Route = createFileRoute("/_site/courses/ai-agentic")({
  head: () => ({
    meta: [
      { title: "Flagship Course — Vilaiyosai" },
      {
        name: "description",
        content: "Explore our featured course at Vilaiyosai.",
      },
    ],
  }),
  component: Home,
});

const primaryButton =
  "bg-[#0056B3] text-white hover:bg-[#004494] active:bg-[#003A7D]";

const cardClass =
  "rounded-2xl border border-[#E1E8ED] bg-white shadow-[0_3px_16px_rgba(0,28,60,0.05)]";

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

function formatDuration(seconds: number) {
  if (!seconds) return "Duration not available";

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  return `${minutes}m`;
}

function Home() {
  const [course, setCourse] = useState<ApiCourse | null>(null);
  const [courseLoading, setCourseLoading] = useState(true);
  const [courseError, setCourseError] = useState("");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFlagshipCourse() {
      try {
        setCourseLoading(true);
        setCourseError("");

        const response = await fetch(
          `${API_BASE_URL}/api/courses/flagship/`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "No published flagship course is available right now."
              : "Unable to load course details. Please try again later.",
          );
        }

        const data: ApiCourse = await response.json();

        if (!data?.id || !data?.title) {
          throw new Error("The course information returned by the server is invalid.");
        }

        setCourse(data);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;

        setCourse(null);
        setCourseError(
          error instanceof Error
            ? error.message
            : "Unable to load course details.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setCourseLoading(false);
        }
      }
    }

    loadFlagshipCourse();

    return () => controller.abort();
  }, []);

  const publishedLessons = useMemo(
    () =>
      (course?.lessons ?? [])
        .filter((lesson) => lesson.is_published)
        .sort((a, b) => a.order - b.order)
        .map((lesson) => ({
          ...lesson,
          videos: (lesson.videos ?? [])
            .filter((video) => video.is_published)
            .sort((a, b) => a.order - b.order),
        })),
    [course],
  );

  const videos = publishedLessons.flatMap((lesson) => lesson.videos);
  const previewVideo = videos.find((video) => video.video_src);
  const totalDuration = videos.reduce(
    (total, video) => total + (video.duration_seconds || 0),
    0,
  );

  const payablePrice = course
    ? course.discount_price > 0
      ? course.discount_price
      : course.price
    : 0;

  const discountPercent =
    course && course.price > 0 && payablePrice < course.price
      ? Math.round((1 - payablePrice / course.price) * 100)
      : 0;

  const cartItem: Omit<CartItem, "quantity"> | null = course
    ? {
        id: course.slug,
        dbId: course.id,
        title: course.title,
        subtitle: course.subtitle,
        price: payablePrice,
        originalPrice: course.price,
        image: videos.find((video) => video.thumbnail_src)?.thumbnail_src ?? "",
        lessons: publishedLessons.length,
      }
    : null;
  const courseThumbnail = videos.find((video) => video.thumbnail_src)?.thumbnail_src;

  if (courseLoading) {
    return (
      <main className="grid min-h-[60vh] place-items-center bg-[#FDFEED] px-5">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#D6F5F6] border-t-[#0056B3]" />
          <p className="mt-4 font-sans text-sm text-[#4A5B6E]">
            Loading course details...
          </p>
        </div>
      </main>
    );
  }

  if (courseError || !course || !cartItem) {
    return (
      <main className="grid min-h-[60vh] place-items-center bg-[#FDFEED] px-5">
        <div className={`${cardClass} max-w-lg p-8 text-center`}>
          <BookOpen className="mx-auto h-10 w-10 text-[#007C89]" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#001C3C]">
            Course unavailable
          </h1>
          <p className="mt-3 font-sans text-sm leading-7 text-[#4A5B6E]">
            {courseError || "Course details could not be loaded."}
          </p>
          <Button
            onClick={() => window.location.reload()}
            className={`mt-6 rounded-full ${primaryButton}`}
          >
            Try again
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-[#FDFEED]">
      <section className="bg-[#001C3C] text-white">
        <div className="container-page py-10 sm:py-12 lg:py-14">
          <div>
            <nav className="flex items-center gap-2 text-sm text-white/60" aria-label="Breadcrumb">
              <Link to="/" className="transition-colors hover:text-white">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/courses" className="transition-colors hover:text-white">Courses</Link>
            </nav>

            <Badge className="mt-4 border-0 bg-[#007C89] px-3 py-1 text-xs font-semibold text-white hover:bg-[#007C89]">
              Prerecorded Video Course
            </Badge>

            <h1 className="mt-3 max-w-3xl font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
              {course.title}
            </h1>

            <p className="mt-3 max-w-2xl font-sans text-base text-white/80">
              {course.subtitle.trim() ||
                "A focused, self-paced learning experience to help you build practical skills."}
            </p>

            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-sans text-xs text-white/75 sm:text-sm">
              <span>
                {publishedLessons.length}{" "}
                {publishedLessons.length === 1 ? "lesson" : "lessons"}
              </span>
              <span>Self-paced · Lifetime access</span>
              {videos.length > 0 && (
                <span>
                  {videos.length} {videos.length === 1 ? "video" : "videos"}
                </span>
              )}
              {totalDuration > 0 && <span>{formatDuration(totalDuration)}</span>}
            </p>
          </div>
        </div>
      </section>

      {/* MOBILE PURCHASE CARD */}

      <div className="container-page relative z-10 py-6 lg:hidden">
        <BuyCard
          course={course}
          cartItem={cartItem}
          thumbnail={courseThumbnail}
          lessonCount={publishedLessons.length}
          videoCount={videos.length}
          payablePrice={payablePrice}
          discountPercent={discountPercent}
          onPreview={previewVideo ? () => setPreviewOpen(true) : undefined}
          onBuyNow={() => setPaymentOpen(true)}
        />
      </div>

      {/* COURSE CONTENT */}

      <div className="container-page grid gap-8 py-8 sm:gap-10 sm:py-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div
          id="course-content"
          className="order-2 min-w-0 space-y-10 scroll-mt-24 lg:order-1"
        >
          {/* DESCRIPTION */}

          {course.description && (
            <section>
              <h2 className="font-display text-xl font-semibold text-[#001C3C]">
                About this course
              </h2>
              <p className="mt-3 whitespace-pre-line font-sans leading-relaxed text-[#4A5B6E]">
                {course.description}
              </p>
            </section>
          )}

          {/* CURRICULUM */}

          <section>
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-[#001C3C]">
                Course content
              </h2>
              <span className="text-right font-sans text-sm text-[#4A5B6E]">
                {publishedLessons.length}{" "}
                {publishedLessons.length === 1 ? "lesson" : "lessons"} ·{" "}
                {videos.length} {videos.length === 1 ? "video" : "videos"}
              </span>
            </div>

            {publishedLessons.length > 0 ? (
              <Accordion
                type="multiple"
                defaultValue={
                  publishedLessons[0]
                    ? [`lesson-${publishedLessons[0].id}`]
                    : []
                }
                className={`${cardClass} mt-4 overflow-hidden rounded-xl`}
              >
                {publishedLessons.map((lesson, index) => (
                  <AccordionItem
                    key={lesson.id}
                    value={`lesson-${lesson.id}`}
                    className="border-b border-[#E5EDF3] last:border-0"
                  >
                    <AccordionTrigger className="px-4 py-4 text-left hover:bg-[#F8FCFC] hover:no-underline sm:px-6 sm:py-5">
                      <span>
                        <span className="mb-1 block font-sans text-xs font-medium text-[#007C89]">
                          LESSON {index + 1}
                        </span>
                        <span className="font-display text-base font-semibold text-[#001C3C]">
                          {lesson.title}
                        </span>
                        <span className="mt-1 block text-xs text-[#4A5B6E]">
                          {lesson.videos.length} videos
                        </span>
                      </span>
                    </AccordionTrigger>

                    <AccordionContent className="px-4 sm:px-6">
                      {lesson.videos.length > 0 ? (
                        <ul className="divide-y divide-[#E5EDF3]">
                          {lesson.videos.map((video) => (
                            <li
                              key={video.id}
                              className="flex items-center justify-between gap-3 py-4 font-sans text-sm"
                            >
                              <span className="flex min-w-0 items-center gap-3">
                                <PlayCircle className="h-4 w-4 shrink-0 text-[#007C89]" />
                                <span className="text-[#001C3C]">
                                  {video.title}
                                </span>
                              </span>

                              <span className="shrink-0 text-xs text-[#4A5B6E]">
                                {formatDuration(video.duration_seconds)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="py-4 text-sm text-[#4A5B6E]">
                          No published videos in this lesson yet.
                        </p>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            ) : (
              <div className={`${cardClass} mt-6 p-6`}>
                <p className="font-sans text-sm text-[#4A5B6E]">
                  Lessons have not been published yet.
                </p>
              </div>
            )}
          </section>
        </div>

        <aside className="order-1 hidden lg:order-2 lg:-mt-56 lg:block">
          <div className="sticky top-24">
            <BuyCard
              course={course}
              cartItem={cartItem}
              thumbnail={courseThumbnail}
              lessonCount={publishedLessons.length}
              videoCount={videos.length}
              payablePrice={payablePrice}
              discountPercent={discountPercent}
              onPreview={previewVideo ? () => setPreviewOpen(true) : undefined}
              onBuyNow={() => setPaymentOpen(true)}
            />
          </div>
        </aside>
      </div>

      {/* FINAL CTA */}

      <section className="container-page pb-12 pt-2 sm:pb-20">
        <div className="rounded-3xl border border-[#B8E9EB] bg-gradient-to-br from-[#D6F5F6] to-white p-5 sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="font-script text-2xl text-[#007C89]">
                Your learning journey starts here!
              </p>

              <h2 className="mt-3 font-display text-2xl font-bold text-[#001C3C] sm:text-3xl">
                Ready to start learning?
              </h2>

              <p className="mt-4 font-sans text-sm leading-7 text-[#4A5B6E]">
                Explore the course lessons and start learning at your own pace.
              </p>

              <ul className="mt-6 space-y-3 font-sans text-sm text-[#001C3C]">
                <li className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-[#007C89]" />
                  Access to published course lessons
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-[#007C89]" />
                  Learn at your own pace
                </li>
                <li className="flex items-center gap-3">
                  <Check className="h-5 w-5 text-[#007C89]" />
                  Available on mobile and desktop
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#B8E9EB] bg-white p-5 shadow-[0_8px_30px_rgba(0,28,60,0.08)] sm:p-8">
              <PriceDisplay
                course={course}
                payablePrice={payablePrice}
                discountPercent={discountPercent}
              />

              <Button
                onClick={() => setPaymentOpen(true)}
                size="lg"
                className={`mt-7 h-12 w-full rounded-full font-semibold ${primaryButton}`}
              >
                Buy Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>

              <AddToCartButton
                size="lg"
                item={cartItem}
                className="mt-3 h-12 w-full"
              />
            </div>
          </div>
        </div>
      </section>

      <PaymentModal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        amount={payablePrice}
        courseName={course.title}
        courseId={course.id}
        onSuccess={() => {
          console.log("Payment successful");
        }}
      />
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl p-0 sm:rounded-xl">
          <DialogHeader className="px-6 pt-6">
            <DialogTitle>Preview: {previewVideo?.title ?? course.title}</DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-6">
            <VideoPlayer
              title={previewVideo?.title ?? course.title}
              src={previewVideo?.video_src}
            />
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}

function PriceDisplay({
  course,
  payablePrice,
  discountPercent,
}: {
  course: ApiCourse;
  payablePrice: number;
  discountPercent: number;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-3">
      <span className="font-display text-3xl font-bold text-[#001C3C] sm:text-4xl">
        {formatPrice(payablePrice)}
      </span>

      {payablePrice < course.price && (
        <>
          <span className="font-sans text-lg text-[#4A5B6E] line-through">
            {formatPrice(course.price)}
          </span>
          {discountPercent > 0 && (
            <Badge className="bg-[#2EC4CC] font-semibold text-[#001C3C] hover:bg-[#2EC4CC]">
              {discountPercent}% OFF
            </Badge>
          )}
        </>
      )}
    </div>
  );
}

function BuyCard({
  course,
  cartItem,
  thumbnail,
  lessonCount,
  videoCount,
  payablePrice,
  discountPercent,
  onPreview,
  onBuyNow,
}: {
  course: ApiCourse;
  cartItem: Omit<CartItem, "quantity">;
  thumbnail?: string;
  lessonCount: number;
  videoCount: number;
  payablePrice: number;
  discountPercent: number;
  onPreview?: () => void;
  onBuyNow: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-white/70 bg-white text-[#001C3C] shadow-[0_24px_70px_rgba(0,0,0,0.24)]">
      <div className="relative grid aspect-video place-items-center overflow-hidden bg-gradient-to-br from-[#D6F5F6] via-[#C4F1F1] to-[#B7D7F4]">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={course.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="relative grid h-full w-full place-items-center overflow-hidden px-6 text-center">
            <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full border-[28px] border-white/30" />
            <div className="absolute -bottom-24 -left-10 h-48 w-48 rounded-full bg-[#0056B3]/10" />
            <div className="relative">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white/80 text-[#007C89] shadow-lg">
                <BookOpen className="h-8 w-8" />
              </span>
              <p className="mt-4 max-w-[240px] font-display text-lg font-semibold text-[#001C3C]">
                {course.title}
              </p>
            </div>
          </div>
        )}
        <span className="absolute left-4 top-4 z-10 rounded-full border border-white/30 bg-[#001C3C]/75 px-3 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur">
          FEATURED COURSE
        </span>
        {onPreview && (
          <button
            type="button"
            onClick={onPreview}
            className="group absolute inset-0 grid place-items-center bg-[#001C3C]/20 text-white transition-colors hover:bg-[#001C3C]/45"
          >
            <span className="flex flex-col items-center gap-2 font-sans text-sm font-semibold drop-shadow">
              <PlayCircle className="h-14 w-14" />
              Preview this course
            </span>
          </button>
        )}
      </div>

      <div className="p-4 sm:p-6">
        <PriceDisplay
          course={course}
          payablePrice={payablePrice}
          discountPercent={discountPercent}
        />

        <Button
          onClick={onBuyNow}
          size="lg"
          className={`mt-4 h-11 w-full rounded-xl font-semibold ${primaryButton}`}
        >
          Buy Now
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>

        <AddToCartButton
          size="lg"
          item={cartItem}
          className="mt-3 h-12 w-full"
        />

        <p className="mt-5 text-center font-sans text-xs text-[#4A5B6E]">
          Course access and content are managed by Vilaiyosai.
        </p>

        <ul className="mt-5 space-y-3 font-sans text-sm text-[#4A5B6E]">
          <li className="flex items-center gap-3">
            <BookOpen className="h-4 w-4 shrink-0 text-[#007C89]" />
            {lessonCount} {lessonCount === 1 ? "course lesson" : "course lessons"}
          </li>
          <li className="flex items-center gap-3">
            <Video className="h-4 w-4 shrink-0 text-[#007C89]" />
            {videoCount} {videoCount === 1 ? "video lesson" : "video lessons"}
          </li>
          <li className="flex items-center gap-3">
            <InfinityIcon className="h-4 w-4 shrink-0 text-[#007C89]" />
            Lifetime access
          </li>
          <li className="flex items-center gap-3">
            <MonitorSmartphone className="h-4 w-4 shrink-0 text-[#007C89]" />
            Watch on mobile and desktop
          </li>
          <li className="flex items-center gap-3">
            <Award className="h-4 w-4 shrink-0 text-[#007C89]" />
            Certificate of completion
          </li>
        </ul>
      </div>
    </div>
  );
}
