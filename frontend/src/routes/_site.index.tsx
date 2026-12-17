
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  GraduationCap,
  LineChart,
  Play,
  Quote,
  ShieldCheck,
  Star,
} from "lucide-react";

import { AddToCartButton } from "@/components/site/AddToCartButton";
import { COURSE, faqs, formatNumber, formatPrice, lessonCount, testimonials } from "@/lib/data";
import { API_BASE_URL } from "@/lib/auth";
import type { CourseItem } from "@/lib/admin";
import { cartItemFromApi } from "@/lib/cart";
import { createPageMeta } from "@/lib/seo";

const courseCartItem = {
  id: COURSE.id,
  title: COURSE.title,
  subtitle: COURSE.subtitle,
  price: COURSE.discountPrice ?? COURSE.price,
  originalPrice: COURSE.discountPrice ? COURSE.price : undefined,
  image: COURSE.image,
  lessons: Number(COURSE.includes[1].match(/\d+/)?.[0] ?? lessonCount(COURSE)),
};

const reportedLessonCount = courseCartItem.lessons;

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: createPageMeta(
      "ETF Investing Course in India (Simple English) | Vilaiyosai",
      "Learn ETF investing in simple English. Understand Nifty 50 ETFs, gold ETFs and diversification with Vilaiyosai's beginner course for India.",
    ),
  }),
  component: Home,
});

function Reveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const [visible, setVisible] = useState(false);
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = elementRef.current;
    if (!node) return;

    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={elementRef}
      className={`home-reveal ${visible ? "home-reveal-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

function SectionIntro({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  description: string;
  align?: "left" | "center";
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-2xl"}>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#007C89]">
        {eyebrow}
      </p>
      <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-[-0.04em] text-[#001C3C] sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">
        {description}
      </p>
    </div>
  );
}

function AnimatedNumber({
  value,
  decimals = 0,
  grouped = false,
}: {
  value: number;
  decimals?: number;
  grouped?: boolean;
}) {
  const [count, setCount] = useState(0);
  const numberRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = numberRef.current;
    if (!node) return;

    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setCount(value);
      return;
    }

    let frameId = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();

        const duration = 1400;
        let startTime: number | null = null;

        const animate = (time: number) => {
          if (startTime === null) startTime = time;

          const progress = Math.min((time - startTime) / duration, 1);
          const easedProgress = 1 - (1 - progress) ** 3;

          setCount(value * easedProgress);

          if (progress < 1) {
            frameId = window.requestAnimationFrame(animate);
          }
        };

        frameId = window.requestAnimationFrame(animate);
      },
      { threshold: 0.35 },
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [value]);

  const formattedCount =
    decimals > 0
      ? count.toFixed(decimals)
      : grouped
        ? formatNumber(Math.round(count))
        : String(Math.round(count));

  return <span ref={numberRef}>{formattedCount}</span>;
}

function Home() {
  const [uploadedCourses, setUploadedCourses] = useState<CourseItem[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<string | null>(
    COURSE.sections[0]?.id ?? null,
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [reviewIndex, setReviewIndex] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadCourses() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/courses/`);
        if (!response.ok) {
          throw new Error("Unable to load published courses.");
        }

        const data: unknown = await response.json();
        if (!Array.isArray(data)) {
          throw new Error("The published courses response is invalid.");
        }

        if (active) {
          setUploadedCourses(
            (data as CourseItem[]).filter(
              (course) => course.status === "published",
            ),
          );
        }
      } catch (error) {
        if (active) {
          setCoursesError(
            error instanceof Error
              ? error.message
              : "Unable to load published courses.",
          );
        }
      } finally {
        if (active) setCoursesLoading(false);
      }
    }

    void loadCourses();
    return () => {
      active = false;
    };
  }, []);

  const currentReview = testimonials[reviewIndex];
  const currentPrice = COURSE.discountPrice ?? COURSE.price;
  const featuredCourse = uploadedCourses.length === 1 ? uploadedCourses[0] : null;

  const moveReview = (direction: -1 | 1) => {
    setReviewIndex(
      (index) => (index + direction + testimonials.length) % testimonials.length,
    );
  };

  return (
    <div className="overflow-x-clip bg-[#FDFEED] text-[#001C3C]">
      <section className="home-hero relative isolate overflow-hidden text-[#001C3C]">
        <div className="relative z-10 mx-auto flex min-h-[560px] max-w-[1320px] items-center px-5 py-20 sm:px-8 lg:min-h-[640px] lg:px-12 lg:py-24">
          <div className="relative z-10 w-full max-w-3xl">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#007C89]/20 bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#007C89] shadow-sm backdrop-blur-sm sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-[#2EC4CC]" />
              VILAIYOSAI · ETF INVESTING
            </p>

            <h1 className="max-w-3xl font-display text-4xl font-bold leading-[1.12] tracking-[-0.045em] text-[#001C3C] sm:text-5xl lg:text-6xl xl:text-7xl">
              Invest smarter.
              <span className="text-[#007C89]"> Understand ETFs </span>
              better.
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-[#344B60] sm:text-lg lg:text-xl">
              Discover how Exchange Traded Funds work, explore Nifty 50 and gold ETFs, and
              understand diversification, costs and risks through easy English lessons you can
              follow at your own pace.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="#course"
                className="premium-button inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-[#0056B3] px-8 py-4 text-base font-bold text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:bg-[#004494]"
              >
                Explore the course
                <ArrowRight className="h-5 w-5" />
              </a>

              <a
                href="#learn"
                className="inline-flex min-h-14 items-center justify-center rounded-xl border border-[#0056B3]/20 bg-white/80 px-7 py-4 text-sm font-bold text-[#0056B3] transition-all duration-300 hover:border-[#007C89] hover:bg-white"
              >
                What you'll learn
              </a>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3 text-sm font-semibold text-[#344B60] sm:text-base">
              <span className="inline-flex items-center gap-2">
                <Check className="h-5 w-5 text-[#007C89]" />
                Beginner friendly
              </span>

              <span className="inline-flex items-center gap-2">
                <Check className="h-5 w-5 text-[#007C89]" />
                Learn at your own pace
              </span>

              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#007C89]" />
                Understand risks first
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="relative flex min-h-[311px] items-center bg-[#001C3C] px-5 py-7 sm:px-8 lg:px-12">
        <div className="mx-auto grid w-full max-w-[1320px] grid-cols-2 divide-x divide-white/15 lg:grid-cols-4">
          {[
            {
              value: COURSE.students,
              label: "learners enrolled",
              description: "A growing community learning the markets with clarity.",
              grouped: true,
              suffix: "",
            },
            {
              value: reportedLessonCount,
              label: "lessons",
              description: "A guided curriculum covering core market concepts.",
              suffix: "",
            },
            {
              value: COURSE.durationHours,
              label: "on-demand learning",
              description: "Study when it suits you, at your own pace.",
              suffix: "hrs",
            },
            {
              value: COURSE.rating,
              label: "course rating",
              description: `Rated ${COURSE.rating.toFixed(1)} out of 5 by learners.`,
              decimals: 1,
              suffix: "/ 5",
            },
          ].map(({ value, label, description, grouped, decimals, suffix }, index) => (
            <div
              key={label}
              className={`px-5 py-6 text-center sm:px-7 sm:py-7 lg:px-8 ${
                index > 1 ? "border-t border-white/15 lg:border-t-0" : ""
              }`}
            >
              <p className="font-display text-5xl font-bold leading-none text-white sm:text-6xl">
                <AnimatedNumber value={value} decimals={decimals} grouped={grouped} />
                {suffix && (
                  <span className="ml-1 text-[0.68em] font-semibold text-[#D6F5F6]"> {suffix}</span>
                )}
              </p>

              <p className="mt-4 text-sm font-semibold text-[#2EC4CC]">{label}</p>

              <p className="mt-2 text-sm leading-6 text-[#D6E5E8]">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LEARNING TOPICS */}
      <section
        id="learn"
        className="home-topics scroll-mt-24 bg-white px-5 py-20 pb-12 sm:px-8 lg:px-12 lg:py-28 lg:pb-16"
      >
        <div className="mx-auto max-w-[1320px]">
          <div className="grid overflow-hidden rounded-[2rem] border border-slate-200 bg-white text-[#001C3C] shadow-[0_24px_70px_rgba(0,28,60,0.10)] lg:grid-cols-[0.95fr_1.05fr]">
            <div className="flex flex-col items-start justify-center p-7 sm:p-10 lg:p-14">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#2EC4CC]">
                ETF investing, made clear
              </p>

              <h2 className="mt-4 max-w-xl font-display text-3xl font-bold leading-tight tracking-[-0.04em] text-[#001C3C] sm:text-4xl lg:text-5xl">
                Understand ETFs, one concept at a time.
              </h2>

              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
                Learn what ETFs are, how index ETFs work, and the risks and costs to understand
                before investing.
              </p>
            </div>

            <div className="relative min-h-[260px] overflow-hidden bg-[#0056B3] sm:min-h-[360px] lg:min-h-[440px]">
              <img
                src="/images/2.png"
                alt="Learners collaborating around a table"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/20 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* COURSE SECTION */}
      <section
        id="course"
        className="scroll-mt-20 bg-[#FDFEED] px-5 py-10 sm:px-8 sm:py-12 lg:px-12 lg:py-16"
      >
        <div className="mx-auto max-w-[1220px]">
          <Reveal>
            <SectionIntro
              eyebrow={featuredCourse ? "Featured course" : "Our published courses"}
              title={
                featuredCourse
                  ? `Start learning ${featuredCourse.title}.`
                  : "Choose a course to start learning."
              }
              description={
                featuredCourse?.subtitle ||
                "Explore our available courses and find the right place to begin."
              }
            />
          </Reveal>

          <Reveal className="mt-6">
            {coursesLoading ? (
              <p className="py-12 text-center text-sm text-slate-600">
                Loading published courses...
              </p>
            ) : coursesError ? (
              <p role="alert" className="py-12 text-center text-sm text-red-700">
                {coursesError}
              </p>
            ) : uploadedCourses.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-600">
                No published courses are available yet.
              </p>
            ) : (
              <div
                className={`grid grid-cols-1 gap-4 ${
                  featuredCourse
                    ? "w-full"
                    : "sm:grid-cols-2 lg:grid-cols-4"
                }`}
              >
                {uploadedCourses.map((course) => {
                  const discounted =
                    course.discount_price > 0 &&
                    course.discount_price < course.price;
                  const price = discounted
                    ? course.discount_price
                    : course.price;
                  const coursePath =
                    course.slug === "ai-agentic"
                      ? "/courses/ai-agentic"
                      : "/courses/$courseId";

                  return (
                    <article
                      key={course.id}
                      className={`flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(16,23,43,0.08)] ${
                        featuredCourse
                          ? "sm:grid sm:grid-cols-[1.05fr_0.95fr] sm:items-stretch"
                          : ""
                      }`}
                    >
                      <Link
                        to={coursePath}
                        params={{ courseId: course.slug }}
                        className={`block aspect-video overflow-hidden bg-[#001C3C] ${
                          featuredCourse
                            ? "sm:aspect-auto sm:min-h-[360px] lg:min-h-[420px]"
                            : ""
                        }`}
                      >
                        <img
                          src={course.thumbnail_url || COURSE.image}
                          alt={`${course.title} course cover`}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                      </Link>

                      <div                       className={`flex flex-1 flex-col p-4 ${
                        featuredCourse ? "sm:justify-center sm:p-8 lg:p-10" : ""
                      }`}>
                        <span className="w-fit rounded-full bg-[#D6F5F6] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#007C89]">
                          On-demand course
                        </span>
                        <h3
                          className={`mt-2.5 font-display font-bold leading-tight text-[#001C3C] ${
                            featuredCourse
                              ? "text-xl sm:text-2xl lg:text-3xl"
                              : "text-lg"
                          }`}
                        >
                          {course.title}
                        </h3>
                        {course.subtitle && (
                          <p
                            className={`mt-1.5 text-xs leading-5 text-slate-600 ${
                              featuredCourse
                                ? "line-clamp-3 sm:text-sm sm:leading-6"
                                : "line-clamp-2"
                            }`}
                          >
                            {course.subtitle}
                          </p>
                        )}

                        <div
                          className={`mt-3 flex items-center gap-1.5 font-medium text-slate-500 ${
                            featuredCourse ? "text-xs sm:text-sm" : "text-[11px]"
                          }`}
                        >
                          <BookOpen className="h-3.5 w-3.5 text-[#007C89]" />
                          {course.lessons.length} lessons · Lifetime access
                        </div>

                        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-4">
                          <div>
                            <span
                              className={`font-display font-bold text-[#001C3C] ${
                                featuredCourse ? "text-2xl sm:text-3xl" : "text-xl"
                              }`}
                            >
                              {formatPrice(price)}
                            </span>
                            {discounted && (
                              <span className="ml-1.5 text-xs text-slate-400 line-through">
                                {formatPrice(course.price)}
                              </span>
                            )}
                          </div>
                          <AddToCartButton
                            item={cartItemFromApi(
                              course,
                              course.thumbnail_url || COURSE.image,
                            )}
                            size="sm"
                            variant="solid"
                            buttonLabel="Add to Cart"
                            className={featuredCourse ? "sm:h-10 sm:px-5" : ""}
                          />
                        </div>

                        <Link
                          to={coursePath}
                          params={{ courseId: course.slug }}
                          className={`mt-2 inline-flex items-center gap-1 font-semibold text-[#0056B3] hover:underline ${
                            featuredCourse ? "text-sm" : "text-xs"
                          }`}
                        >
                          View course
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </Reveal>
        </div>
      </section>

      {/* CURRICULUM */}
      <section
        id="curriculum"
        className="scroll-mt-20 bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
      >
        <div className="mx-auto grid max-w-[1220px] gap-12 lg:grid-cols-[0.78fr_1.22fr] lg:gap-20">
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <div>
              <SectionIntro
                align="left"
                eyebrow="Course roadmap"
                title="A guided route through the market."
                description="Open a section to explore the lesson titles included in the course outline. Start with the basics and move at your own pace."
              />

              <div className="mt-8 rounded-2xl border border-[#D6E5E8] bg-[#F8FBFD] p-5">
                <p className="text-sm font-semibold text-[#001C3C]">Course at a glance</p>

                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <p className="font-display text-2xl font-bold text-[#0056B3]">
                      {COURSE.sections.length}
                    </p>
                    <p className="text-xs text-slate-500">sections</p>
                  </div>

                  <div>
                    <p className="font-display text-2xl font-bold text-[#0056B3]">
                      {reportedLessonCount}
                    </p>
                    <p className="text-xs text-slate-500">lessons in course</p>
                  </div>
                </div>

                <p className="mt-4 border-t border-[#D6E5E8] pt-3 text-[11px] leading-5 text-slate-500">
                  Lesson titles below are the available section outline; the course listing gives
                  the total lesson count.
                </p>
              </div>
            </div>
          </Reveal>

          <div className="space-y-3">
            {COURSE.sections.map((section, index) => {
              const isOpen = openSection === section.id;

              return (
                <Reveal key={section.id}>
                  <div
                    className={`overflow-hidden rounded-2xl border transition-colors ${
                      isOpen
                        ? "border-[#2EC4CC] bg-[#FDFEED] shadow-[0_8px_24px_rgba(0,86,179,0.08)]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`section-${section.id}`}
                      onClick={() => setOpenSection(isOpen ? null : section.id)}
                      className="flex w-full items-center gap-4 px-4 py-5 text-left sm:px-6"
                    >
                      <span
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold ${
                          isOpen ? "bg-[#0056B3] text-white" : "bg-[#D6F5F6] text-[#007C89]"
                        }`}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-sm font-semibold text-[#001C3C] sm:text-base">
                          {section.title}
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          {section.lessons.length} lesson titles in this outline
                        </span>
                      </span>

                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-300 ${
                          isOpen ? "rotate-180 text-[#0056B3]" : ""
                        }`}
                      />
                    </button>

                    <div
                      id={`section-${section.id}`}
                      className="grid transition-[grid-template-rows] duration-300 ease-out"
                      style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <ul className="space-y-3 border-t border-slate-100 px-5 py-5 sm:px-7">
                          {section.lessons.map((lesson) => (
                            <li
                              key={lesson.id}
                              className="flex items-start gap-3 text-sm leading-5 text-slate-600"
                            >
                              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#D6F5F6] text-[#007C89]">
                                <Play className="h-2.5 w-2.5 fill-current" />
                              </span>

                              <span className="flex-1">{lesson.title}</span>

                              <span className="shrink-0 text-xs tabular-nums text-slate-400">
                                {lesson.duration}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* COURSE FEATURES STRIP */}
      <div className="relative z-10 my-6 px-5 sm:px-8 md:-my-24 lg:px-12">
        <div className="mx-auto max-w-[1520px] rounded-[2rem] bg-[#001C3C] px-3 py-2 shadow-[0_20px_50px_rgba(0,28,60,0.18)] sm:px-6 sm:py-3">
          <div className="mx-auto grid max-w-[1440px] divide-y divide-white/15 md:grid-cols-3 md:divide-x md:divide-y-0">
            <article className="flex min-h-[72px] items-center gap-4 px-4 py-4 md:px-6 md:py-3">
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center text-[#2EC4CC]"
              >
                <BookOpen className="h-5 w-5" />
              </span>

              <div>
                <h3 className="text-sm font-bold text-white">Stock Market Basics</h3>
                <p className="text-xs text-slate-300">Demat accounts, orders and market cycles</p>
              </div>
            </article>

            <article className="flex min-h-[72px] items-center gap-4 px-4 py-4 md:px-6 md:py-3">
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center text-[#2EC4CC]"
              >
                <LineChart className="h-5 w-5" />
              </span>

              <div>
                <h3 className="text-sm font-bold text-white">Company &amp; Chart Analysis</h3>
                <p className="text-xs text-slate-300">Fundamentals, candlesticks and indicators</p>
              </div>
            </article>

            <article className="flex min-h-[72px] items-center gap-4 px-4 py-4 md:px-6 md:py-3">
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center text-[#2EC4CC]"
              >
                <ShieldCheck className="h-5 w-5" />
              </span>

              <div>
                <h3 className="text-sm font-bold text-white">Risk Management</h3>
                <p className="text-xs text-slate-300">
                  Position sizing, stop losses and psychology
                </p>
              </div>
            </article>
          </div>
        </div>
      </div>

      {/* ABOUT SECTION */}
      <section id="about" className="scroll-mt-20 bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="mx-auto grid max-w-[1220px] items-center gap-12 lg:grid-cols-[1.14fr_0.86fr]">
          <Reveal className="lg:order-2">
            <div className="relative min-h-[420px] sm:min-h-[480px]">
              <div
                aria-hidden="true"
                className="absolute inset-x-6 top-8 bottom-4 rounded-[2rem] bg-[#D6F5F6]"
              />

              <div className="absolute right-0 top-0 h-[78%] w-[88%] overflow-hidden rounded-[2rem] rounded-bl-[5rem] shadow-[0_24px_60px_rgba(0,28,60,0.16)]">
                <img src="/images/2.png" alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#001C3C]/35 via-transparent to-transparent" />
              </div>

              <div
                aria-hidden="true"
                className="absolute left-0 top-[8%] z-10 h-16 w-16 rounded-full border-[8px] border-[#007C89]/75 bg-white/80 sm:h-20 sm:w-20"
              />

              <div className="absolute bottom-3 right-0 z-30 hidden h-28 w-28 place-items-center overflow-hidden rounded-full border-4 border-white bg-[#D6F5F6] shadow-[0_16px_40px_rgba(0,28,60,0.18)] sm:grid sm:h-36 sm:w-36">
                <img
                  src="/images/1.png"
                  alt=""
                  className="h-full w-full object-cover object-center"
                />
              </div>

              <div className="absolute bottom-4 left-0 z-20 w-[calc(100%-5.5rem)] max-w-[390px] rounded-2xl border border-white/80 bg-white/95 p-5 shadow-[0_20px_50px_rgba(16,23,43,0.12)] backdrop-blur sm:p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#007C89]">
                      Learn with context
                    </p>
                    <p className="mt-2 font-display text-xl font-semibold text-[#001C3C]">
                      Markets aren’t magic.
                    </p>
                  </div>

                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#0056B3] text-white">
                    <Compass className="h-6 w-6" />
                  </span>
                </div>

                <div className="mt-5 space-y-3">
                  {[
                    "Understand the idea",
                    "Look at the risks",
                    "Make your own informed choice",
                  ].map((item, index) => (
                    <div
                      key={item}
                      className="flex items-center gap-3 text-sm font-medium text-slate-700"
                    >
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#D6F5F6] text-[10px] font-bold text-[#007C89]">
                        {index + 1}
                      </span>
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal className="lg:order-1">
            <div>
              <SectionIntro
                align="left"
                eyebrow="Why Vilaiyosai"
                title="Learn to think clearly, not chase noise."
                description="A calmer approach to learning the markets—grounded in practical fundamentals and a realistic view of risk."
              />

              <div className="mt-8 space-y-5">
                {[
                  {
                    icon: BookOpen,
                    title: "Built from the basics",
                    detail:
                      "The course starts with how the Indian stock market works and builds toward analysis and investing.",
                  },
                  {
                    icon: Clock3,
                    title: "Learn in your own time",
                    detail: `${COURSE.durationHours} hours of on-demand video and lifetime access, so you can revisit lessons when you need them.`,
                  },
                  {
                    icon: GraduationCap,
                    title: "Learn from an experienced instructor",
                    detail: `${COURSE.instructorName} · ${COURSE.instructorTitle}.`,
                  },
                ].map(({ icon: Icon, title, detail }) => (
                  <div key={title} className="flex gap-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#D6F5F6] text-[#007C89]">
                      <Icon className="h-5 w-5" />
                    </span>

                    <div>
                      <h3 className="font-display text-base font-semibold text-[#001C3C]">
                        {title}
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              <a
                href="#course"
                className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#007C89] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(0,124,137,0.2)] transition hover:-translate-y-0.5 hover:bg-[#006772] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2EC4CC]"
              >
                Explore the course
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="bg-[#FDFEED] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-[1220px]">
          <Reveal>
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <SectionIntro
                align="left"
                eyebrow="From learners"
                title="Learning that feels approachable."
                description="A few words shared by students of the Vilaiyosai course."
              />

              <div className="flex gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => moveReview(-1)}
                  aria-label="Previous testimonial"
                  className="grid h-11 w-11 place-items-center rounded-full border border-slate-200 bg-white text-[#001C3C] transition hover:border-[#0056B3] hover:text-[#0056B3]"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={() => moveReview(1)}
                  aria-label="Next testimonial"
                  className="grid h-11 w-11 place-items-center rounded-full border border-slate-200 bg-white text-[#001C3C] transition hover:border-[#0056B3] hover:text-[#0056B3]"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </Reveal>

          {currentReview && (
            <Reveal key={currentReview.name} className="mt-10">
              <figure className="relative overflow-hidden rounded-[2rem] bg-[#001C3C] p-7 text-white sm:p-10 lg:p-12">
                <Quote className="absolute right-8 top-8 h-20 w-20 text-white/[0.06] sm:right-12 sm:top-10 sm:h-28 sm:w-28" />

                <div className="relative max-w-4xl">
                  <blockquote className="mt-6 font-display text-xl font-medium leading-relaxed tracking-[-0.02em] text-white sm:text-2xl lg:text-3xl">
                    “{currentReview.quote}”
                  </blockquote>

                  <figcaption className="mt-8 flex items-center gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-[#0056B3] text-sm font-bold">
                      {currentReview.initials}
                    </span>

                    <span>
                      <span className="block text-sm font-semibold">{currentReview.name}</span>
                      <span className="mt-0.5 block text-xs text-slate-400">
                        {currentReview.role}
                      </span>
                    </span>

                    <span className="ml-auto hidden text-xs font-medium text-slate-500 sm:block">
                      {String(reviewIndex + 1).padStart(2, "0")} /{" "}
                      {String(testimonials.length).padStart(2, "0")}
                    </span>
                  </figcaption>
                </div>
              </figure>
            </Reveal>
          )}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="mx-auto grid max-w-[1220px] gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20">
          <Reveal>
            <div>
              <SectionIntro
                align="left"
                eyebrow="Questions, answered"
                title="Before you get started."
                description="A few practical details about course access, pace and what you’ll receive."
              />

              <p className="mt-6 text-sm text-slate-500">
                Still wondering about something?{" "}
                <Link to="/contact" className="font-semibold text-[#0056B3] hover:underline">
                  Contact our team <ArrowRight className="inline h-3.5 w-3.5" />
                </Link>
              </p>

              <div
                aria-hidden="true"
                className="relative mt-9 h-64 overflow-hidden rounded-[1.75rem] border border-[#D6E5E8] bg-gradient-to-br from-[#EAFBFC] via-[#F8FBFD] to-[#D6F5F6] sm:h-72"
              >
                <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#2EC4CC]/20 blur-2xl" />
                <div className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-[#0056B3]/10 blur-2xl" />

                <div className="absolute left-6 right-10 top-6 rounded-2xl border border-white/80 bg-white/95 p-5 shadow-[0_16px_40px_rgba(0,28,60,0.10)]">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#D6F5F6] text-[#007C89]">
                      <CircleHelp className="h-6 w-6" />
                    </span>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#007C89]">
                        Course guide
                      </p>
                      <p className="mt-1 font-display text-base font-semibold text-[#001C3C]">
                        A clear place to start
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-[#D6F5F6] text-[#007C89]">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <span className="h-2 w-3/4 rounded-full bg-slate-100" />
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-[#D6F5F6] text-[#007C89]">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <span className="h-2 w-1/2 rounded-full bg-slate-100" />
                    </div>
                  </div>
                </div>

                <div className="absolute bottom-5 right-5 flex items-center gap-2 rounded-xl bg-[#0056B3] px-4 py-3 text-xs font-semibold text-white shadow-lg">
                  <Check className="h-4 w-4" />
                  Guidance when you need it
                </div>
              </div>
            </div>
          </Reveal>

          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;

              return (
                <Reveal key={faq.q}>
                  <div
                    className={`rounded-2xl border transition-colors ${
                      isOpen
                        ? "border-[#2EC4CC] bg-[#FDFEED]"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-${index}`}
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      className="flex w-full items-center gap-3 px-5 py-5 text-left sm:px-6"
                    >
                      <CircleHelp
                        className={`h-5 w-5 shrink-0 ${
                          isOpen ? "text-[#007C89]" : "text-slate-400"
                        }`}
                      />

                      <span className="flex-1 font-display text-sm font-semibold leading-6 text-[#001C3C] sm:text-base">
                        {faq.q}
                      </span>

                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-300 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    <div
                      id={`faq-${index}`}
                      className="grid transition-[grid-template-rows] duration-300 ease-out"
                      style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <p className="border-t border-slate-100 px-5 py-4 pl-[3.25rem] text-sm leading-7 text-slate-600 sm:px-6 sm:pl-[3.75rem]">
                          {faq.a}
                        </p>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINAL CALL TO ACTION */}
      <section className="bg-[#FDFEED] px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="relative isolate mx-auto max-w-[1160px] overflow-hidden rounded-[2rem] bg-[#001C3C] px-6 py-10 text-white shadow-[0_24px_70px_rgba(0,28,60,0.16)] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div
            className="absolute -right-20 -top-36 h-96 w-96 rounded-full bg-[#0056B3]/25 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="absolute -bottom-48 left-1/4 h-96 w-96 rounded-full bg-[#2EC4CC]/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto flex max-w-[1020px] flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#2EC4CC]">
                Start learning
              </p>

              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-0.04em] text-white sm:text-4xl lg:text-5xl">
                Build your market understanding, one lesson at a time.
              </h2>

              <p className="mt-4 text-sm leading-7 text-slate-300 sm:text-base">
                Self-paced learning. Lifetime access. A more thoughtful way to get started.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-5 sm:flex-row sm:items-center sm:gap-7 sm:p-6">
              <div>
                <p className="text-xs text-slate-400">One-time payment</p>
                <p className="mt-1 font-display text-3xl font-bold text-white">
                  {formatPrice(currentPrice)}
                </p>
              </div>

              <AddToCartButton
                item={courseCartItem}
                buttonLabel="Enroll Now"
                variant="solid"
                size="lg"
                className="h-12 rounded-xl bg-[#0056B3] px-6 text-white hover:bg-[#004494]"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
