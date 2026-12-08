import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  GraduationCap,
  Layers3,
  LineChart,
  Play,
  Quote,
  ShieldCheck,
  Sparkles,
  Sprout,
  Star,
  Wallet,
} from "lucide-react";

import { AddToCartButton } from "@/components/site/AddToCartButton";
import { COURSE, faqs, formatNumber, formatPrice, lessonCount, testimonials } from "@/lib/data";

const learningTopics = [
  {
    icon: BookOpen,
    number: "01",
    title: "Mutual fund basics",
    description: "Understand how a pooled investment works, who manages it, and what you own as an investor.",
  },
  {
    icon: LineChart,
    number: "02",
    title: "Equity funds",
    description: "Explore how equity-oriented funds invest in shares and why their value can move with markets.",
  },
  {
    icon: ShieldCheck,
    number: "03",
    title: "Debt funds",
    description: "Learn the role of bonds and money-market instruments, along with credit and interest-rate risks.",
  },
  {
    icon: Layers3,
    number: "04",
    title: "Hybrid funds",
    description: "See how funds may combine asset types, and why the mix and mandate matter.",
  },
  {
    icon: Wallet,
    number: "05",
    title: "SIP and lumpsum",
    description: "Compare regular investing with a one-time investment without assuming either will make a profit.",
  },
  {
    icon: Compass,
    number: "06",
    title: "NAV and expense ratio",
    description: "Decode a fund’s per-unit value and the costs that can affect the amount you keep.",
  },
  {
    icon: ShieldCheck,
    number: "07",
    title: "Risk and volatility",
    description: "Recognise that different funds carry different risks—and that market values can fall.",
  },
  {
    icon: Sprout,
    number: "08",
    title: "Asset allocation",
    description: "Understand how spreading investments across asset types can change a portfolio’s risk profile.",
  },
];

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
    meta: [
      { title: "Vilaiyosai — Learn the markets with clarity" },
      {
        name: "description",
        content:
          "Build a practical foundation in the Indian markets with Vilaiyosai’s self-paced Share Market Mastery course.",
      },
    ],
  }),
  component: Home,
});

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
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
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#007C89]">{eyebrow}</p>
      <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-[-0.04em] text-[#001C3C] sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      <p className="mt-4 text-base leading-7 text-slate-600 sm:text-lg">{description}</p>
    </div>
  );
}

function Home() {
  const [openSection, setOpenSection] = useState<string | null>(COURSE.sections[0]?.id ?? null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [reviewIndex, setReviewIndex] = useState(0);
  const currentReview = testimonials[reviewIndex];
  const currentPrice = COURSE.discountPrice ?? COURSE.price;
  const discountPercent = COURSE.discountPrice
    ? Math.round((1 - COURSE.discountPrice / COURSE.price) * 100)
    : 0;

  const moveReview = (direction: -1 | 1) => {
    setReviewIndex((index) => (index + direction + testimonials.length) % testimonials.length);
  };

  return (
    <div className="overflow-hidden bg-[#FDFEED] text-[#001C3C]">
      <section className="home-hero relative isolate overflow-hidden bg-[#001C3C] text-white">
        <div className="home-hero-orb home-hero-orb-one" aria-hidden="true" />
        <div className="home-hero-orb home-hero-orb-two" aria-hidden="true" />
        <div className="home-hero-grid absolute inset-0 opacity-30" aria-hidden="true" />
        <div className="relative mx-auto grid min-h-[690px] max-w-[1320px] items-center gap-8 px-5 pb-16 pt-12 sm:px-8 lg:min-h-[730px] lg:grid-cols-[0.92fr_1.08fr] lg:gap-4 lg:px-12 lg:py-16">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-xs font-semibold tracking-wide text-white/85 backdrop-blur">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-[#2EC4CC]/20 text-[#D6F5F6]">
                <Sparkles className="h-3 w-3" />
              </span>
              FINANCIAL LITERACY, MADE HUMAN
            </div>
            <h1 className="font-display max-w-[700px] text-[2.8rem] font-semibold leading-[1.07] tracking-[-0.055em] text-white sm:text-6xl lg:text-[4.45rem]">
              Understand the markets.
              <span className="mt-1 block bg-gradient-to-r from-[#D6F5F6] via-[#2EC4CC] to-[#FFFFFF] bg-clip-text text-transparent">
                Invest with confidence.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
              Make sense of shares, mutual funds, risk and the decisions behind investing—one
              clear idea at a time. Learn at your own pace, with no promises of quick wins.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="#course"
                className="premium-button inline-flex min-h-13 items-center justify-center gap-2 rounded-xl bg-[#0056B3] px-6 py-3 text-sm font-bold text-white shadow-[0_12px_35px_rgba(0,86,179,0.28)] transition hover:-translate-y-0.5 hover:bg-[#004494] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2EC4CC]"
              >
                Explore the course <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#course-preview"
                className="inline-flex min-h-13 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-6 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/[0.11]"
              >
                <Play className="h-4 w-4 fill-current" /> Watch course preview
              </a>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-300">
              <span className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 text-[#2EC4CC]" /> Beginner friendly
              </span>
              <span className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 text-[#2EC4CC]" /> Learn on your schedule
              </span>
            </div>
          </div>

          <div className="relative mx-auto flex min-h-[370px] w-full max-w-[640px] items-center justify-center sm:min-h-[480px]">
            <div className="absolute left-[12%] top-[12%] h-[72%] w-[74%] rounded-full border border-white/[0.08]" />
            <div className="absolute left-[20%] top-[19%] h-[58%] w-[58%] rounded-full border border-dashed border-[#2EC4CC]/20" />
            <div className="home-chart-panel relative w-full overflow-hidden rounded-[2rem] border border-white/10 bg-[#001C3C]/90 p-5 shadow-[0_28px_90px_rgba(0,0,0,0.34)] backdrop-blur-md sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    A learning lens
                  </p>
                  <p className="mt-2 font-display text-xl font-semibold text-white sm:text-2xl">
                    Follow the fundamentals
                  </p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#2EC4CC]/20 text-[#D6F5F6]">
                  <LineChart className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-7 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#001C3C]/75 p-3 sm:p-4">
                <svg
                  viewBox="0 0 620 280"
                  role="img"
                  aria-label="Decorative illustration of a fluctuating market chart, not historical performance"
                  className="h-auto w-full"
                >
                  <defs>
                    <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#2EC4CC" stopOpacity=".34" />
                      <stop offset="100%" stopColor="#2EC4CC" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="chartStroke" x1="0" x2="1" y1="0" y2="0">
                      <stop offset="0%" stopColor="#2EC4CC" />
                      <stop offset="100%" stopColor="#D6F5F6" />
                    </linearGradient>
                  </defs>
                  {[48, 100, 152, 204].map((y) => (
                    <line key={y} x1="22" x2="598" y1={y} y2={y} stroke="white" strokeOpacity=".08" />
                  ))}
                  {[95, 220, 345, 470].map((x) => (
                    <line key={x} x1={x} x2={x} y1="24" y2="244" stroke="white" strokeOpacity=".06" />
                  ))}
                  <path
                    d="M22 215 C58 204 66 197 94 204 S141 170 169 183 S213 194 238 160 S280 172 307 143 S350 152 378 115 S424 139 448 99 S497 114 525 72 S564 85 598 40 L598 244 L22 244 Z"
                    fill="url(#chartFill)"
                  />
                  <path
                    className="home-chart-line"
                    d="M22 215 C58 204 66 197 94 204 S141 170 169 183 S213 194 238 160 S280 172 307 143 S350 152 378 115 S424 139 448 99 S497 114 525 72 S564 85 598 40"
                    fill="none"
                    stroke="url(#chartStroke)"
                    strokeLinecap="round"
                    strokeWidth="4"
                  />
                  <circle cx="598" cy="40" r="7" fill="#D6F5F6" />
                  <circle cx="598" cy="40" r="15" fill="#D6F5F6" fillOpacity=".15" />
                </svg>
                <div className="mt-1 flex justify-between text-[10px] font-medium uppercase tracking-[0.14em] text-slate-500">
                  <span>Illustrative visual</span>
                  <span>Not historical returns</span>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  ["SIP", "A way to invest regularly"],
                  ["NAV", "A fund’s per-unit value"],
                ].map(([label, sub]) => (
                  <div key={label} className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-3">
                    <p className="text-xs font-bold text-[#D6F5F6]">{label}</p>
                    <p className="mt-1 text-[10px] leading-4 text-slate-400 sm:text-[11px]">{sub}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="home-float-card home-float-one absolute -left-2 top-[18%] hidden rounded-xl border border-white/10 bg-[#003A7D] px-4 py-3 shadow-xl sm:block lg:-left-9">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-400/10 text-emerald-300">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
                <div><p className="text-xs font-semibold text-white">Equity funds</p><p className="text-[10px] text-slate-400">Market-linked investments</p></div>
              </div>
            </div>
            <div className="home-float-card home-float-two absolute -right-1 bottom-[3%] hidden rounded-xl border border-white/10 bg-[#003A7D] px-4 py-3 shadow-xl sm:block lg:-right-5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#2EC4CC]/15 text-[#D6F5F6]">
                  <ArrowDownRight className="h-4 w-4" />
                </span>
                <div><p className="text-xs font-semibold text-white">Investment growth</p><p className="text-[10px] text-slate-400">Illustrations, not promises</p></div>
              </div>
            </div>
          </div>
        </div>
        <div className="relative border-t border-white/10 bg-white/[0.025]">
          <div className="mx-auto grid max-w-[1220px] grid-cols-2 divide-x divide-white/10 px-5 py-5 sm:px-8 lg:grid-cols-4 lg:px-12">
            {[
              [formatNumber(COURSE.students), "learners enrolled"],
              [`${reportedLessonCount}`, "lessons"],
              [`${COURSE.durationHours} hrs`, "on-demand learning"],
              [`${COURSE.rating} / 5`, "course rating"],
            ].map(([value, label], index) => (
              <div key={label} className={`px-3 py-3 text-center sm:px-5 ${index > 1 ? "border-t border-white/10 lg:border-t-0" : ""}`}>
                <p className="font-display text-xl font-bold text-white sm:text-2xl">{value}</p>
                <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="learn" className="home-topics scroll-mt-24 bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="mx-auto max-w-[1220px]">
          <Reveal>
            <SectionIntro
              eyebrow="The language of investing"
              title="Clear concepts. Better questions."
              description="Explore the ideas behind investing, from mutual fund structures to the trade-offs between potential returns and risk."
            />
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {learningTopics.map((topic, index) => (
              <Reveal key={topic.number} className={`h-full home-stagger-${(index % 4) + 1}`}>
                <article className="premium-card group h-full rounded-2xl border border-slate-200/80 bg-[#F8F9FC] p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#D6F5F6] text-[#007C89] transition group-hover:bg-[#0056B3] group-hover:text-white">
                      <topic.icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-xs font-semibold tracking-widest text-slate-300">{topic.number}</span>
                  </div>
                  <h3 className="mt-6 font-display text-lg font-semibold text-[#001C3C]">{topic.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{topic.description}</p>
                </article>
              </Reveal>
            ))}
          </div>
          <p className="mt-7 text-center text-xs leading-5 text-slate-500">
            Educational overview only. This is not a mutual-fund recommendation or investment advice.
          </p>
        </div>
      </section>

      <section id="course" className="scroll-mt-20 bg-[#FDFEED] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="mx-auto max-w-[1220px]">
          <Reveal>
            <SectionIntro
              eyebrow="The Vilaiyosai course"
              title="A practical foundation in the share market."
              description="Follow a structured, self-paced path from market basics to long-term investing—with course details drawn from the existing curriculum."
            />
          </Reveal>
          <Reveal className="mt-12">
            <div className="grid overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_24px_70px_rgba(16,23,43,0.08)] lg:grid-cols-[1.02fr_0.98fr]">
              <Link
                id="course-preview"
                to="/courses/ai-agentic"
                className="group relative min-h-[320px] overflow-hidden bg-[#001C3C] sm:min-h-[430px]"
                aria-label="Open the course page and preview"
              >
                <img
                  src={COURSE.image}
                  alt="A learner studying investing concepts"
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover opacity-75 transition duration-700 group-hover:scale-105 group-hover:opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#001C3C]/90 via-[#001C3C]/10 to-[#001C3C]/10" />
                <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full border border-white/20 bg-[#001C3C]/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
                  <Play className="h-3.5 w-3.5 fill-current" /> Course preview
                </div>
                <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4 text-white sm:bottom-8 sm:left-8 sm:right-8">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#C5BCFF]">{COURSE.level} · self-paced</p>
                    <p className="mt-2 font-display text-2xl font-semibold sm:text-3xl">{COURSE.title}</p>
                  </div>
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-[#0056B3] shadow-lg transition group-hover:scale-105">
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  </span>
                </div>
              </Link>
              <div className="flex flex-col p-6 sm:p-9 lg:p-10">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#D6F5F6] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#007C89]">On-demand course</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {COURSE.rating} · {formatNumber(COURSE.reviews)} reviews
                  </span>
                </div>
                <h3 className="mt-5 font-display text-2xl font-bold leading-tight tracking-tight text-[#001C3C] sm:text-3xl">{COURSE.title}</h3>
                <p className="mt-4 text-sm leading-7 text-slate-600">{COURSE.description}</p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {COURSE.outcomes.slice(0, 4).map((outcome) => (
                    <div key={outcome} className="flex gap-2 text-sm leading-5 text-slate-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#007C89]" /> {outcome}
                    </div>
                  ))}
                </div>
                <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-5 text-xs font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1.5"><BookOpen className="h-4 w-4 text-[#007C89]" /> {COURSE.includes[1]}</span>
                  <span className="inline-flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-[#007C89]" /> {COURSE.durationHours} hours</span>
                  <span className="inline-flex items-center gap-1.5"><GraduationCap className="h-4 w-4 text-[#007C89]" /> Lifetime access</span>
                </div>
                <div className="mt-auto flex flex-col gap-4 pt-7 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-display text-3xl font-bold text-[#001C3C]">{formatPrice(currentPrice)}</span>
                      {discountPercent > 0 && <span className="text-sm text-slate-400 line-through">{formatPrice(COURSE.price)}</span>}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">One-time payment · Lifetime access</p>
                  </div>
                  <AddToCartButton
                    item={courseCartItem}
                    buttonLabel="Enroll Now"
                    variant="solid"
                    size="lg"
                    className="h-12 w-full rounded-xl bg-[#0056B3] px-6 text-white hover:bg-[#004494] sm:w-auto"
                  />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="curriculum" className="scroll-mt-20 bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="mx-auto grid max-w-[1220px] gap-12 lg:grid-cols-[0.78fr_1.22fr] lg:gap-20">
          <Reveal>
            <div className="lg:sticky lg:top-32">
              <SectionIntro
                align="left"
                eyebrow="Course roadmap"
                title="A guided route through the market."
                description="Open a section to explore the lesson titles included in the course outline. Start with the basics and move at your own pace."
              />
              <div className="mt-8 rounded-2xl border border-[#D6E5E8] bg-[#F8FBFD] p-5">
              <p className="text-sm font-semibold text-[#001C3C]">Course at a glance</p>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div><p className="font-display text-2xl font-bold text-[#0056B3]">{COURSE.sections.length}</p><p className="text-xs text-slate-500">sections</p></div>
                  <div><p className="font-display text-2xl font-bold text-[#0056B3]">{reportedLessonCount}</p><p className="text-xs text-slate-500">lessons in course</p></div>
                </div>
                <p className="mt-4 border-t border-[#D6E5E8] pt-3 text-[11px] leading-5 text-slate-500">
                  Lesson titles below are the available section outline; the course listing gives the total lesson count.
                </p>
              </div>
            </div>
          </Reveal>
          <div className="space-y-3">
            {COURSE.sections.map((section, index) => {
              const isOpen = openSection === section.id;
              return (
                <Reveal key={section.id}>
                  <div className={`overflow-hidden rounded-2xl border transition-colors ${isOpen ? "border-[#2EC4CC] bg-[#FDFEED] shadow-[0_8px_24px_rgba(0,86,179,0.08)]" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`section-${section.id}`}
                      onClick={() => setOpenSection(isOpen ? null : section.id)}
                      className="flex w-full items-center gap-4 px-4 py-5 text-left sm:px-6"
                    >
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold ${isOpen ? "bg-[#0056B3] text-white" : "bg-[#D6F5F6] text-[#007C89]"}`}>
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-sm font-semibold text-[#001C3C] sm:text-base">{section.title}</span>
                        <span className="mt-1 block text-xs text-slate-500">{section.lessons.length} lesson titles in this outline</span>
                      </span>
                      <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-300 ${isOpen ? "rotate-180 text-[#0056B3]" : ""}`} />
                    </button>
                    <div
                      id={`section-${section.id}`}
                      className="grid transition-[grid-template-rows] duration-300 ease-out"
                      style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <ul className="space-y-3 border-t border-slate-100 px-5 py-5 sm:px-7">
                          {section.lessons.map((lesson) => (
                            <li key={lesson.id} className="flex items-start gap-3 text-sm leading-5 text-slate-600">
                              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#D6F5F6] text-[#007C89]">
                                <Play className="h-2.5 w-2.5 fill-current" />
                              </span>
                              <span className="flex-1">{lesson.title}</span>
                              <span className="shrink-0 text-xs tabular-nums text-slate-400">{lesson.duration}</span>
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

      <section id="about" className="scroll-mt-20 bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="mx-auto grid max-w-[1220px] items-center gap-12 lg:grid-cols-[0.86fr_1.14fr]">
          <Reveal>
            <div className="relative min-h-[340px] overflow-hidden rounded-[2rem] bg-[#D6F5F6] p-7 sm:min-h-[400px] sm:p-10">
              <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#2EC4CC]/20 blur-2xl" />
              <div className="absolute bottom-8 left-8 right-8 rounded-2xl border border-white/80 bg-white/80 p-5 shadow-[0_20px_50px_rgba(16,23,43,0.08)] backdrop-blur">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#007C89]">Learn with context</p>
                    <p className="mt-2 font-display text-xl font-semibold text-[#001C3C]">Markets aren’t magic.</p>
                  </div>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#0056B3] text-white"><Compass className="h-6 w-6" /></span>
                </div>
                <div className="mt-5 space-y-3">
                  {["Understand the idea", "Look at the risks", "Make your own informed choice"].map((item, index) => (
                    <div key={item} className="flex items-center gap-3 text-sm font-medium text-slate-700">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-[#D6F5F6] text-[10px] font-bold text-[#007C89]">{index + 1}</span>{item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal>
            <div>
              <SectionIntro
                align="left"
                eyebrow="Why Vilaiyosai"
                title="Learn to think clearly, not chase noise."
                description="A calmer approach to learning the markets—grounded in practical fundamentals and a realistic view of risk."
              />
              <div className="mt-8 space-y-5">
                {[
                  { icon: BookOpen, title: "Built from the basics", detail: "The course starts with how the Indian stock market works and builds toward analysis and investing." },
                  { icon: Clock3, title: "Learn in your own time", detail: `${COURSE.durationHours} hours of on-demand video and lifetime access, so you can revisit lessons when you need them.` },
                  { icon: GraduationCap, title: "Learn from an experienced instructor", detail: `${COURSE.instructorName} · ${COURSE.instructorTitle}.` },
                ].map(({ icon: Icon, title, detail }) => (
                  <div key={title} className="flex gap-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#D6F5F6] text-[#007C89]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div><h3 className="font-display text-base font-semibold text-[#001C3C]">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{detail}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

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
                <button type="button" onClick={() => moveReview(-1)} aria-label="Previous testimonial" className="grid h-11 w-11 place-items-center rounded-full border border-slate-200 bg-white text-[#001C3C] transition hover:border-[#0056B3] hover:text-[#0056B3]"><ChevronLeft className="h-5 w-5" /></button>
                <button type="button" onClick={() => moveReview(1)} aria-label="Next testimonial" className="grid h-11 w-11 place-items-center rounded-full border border-slate-200 bg-white text-[#001C3C] transition hover:border-[#0056B3] hover:text-[#0056B3]"><ChevronRight className="h-5 w-5" /></button>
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
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-[#0056B3] text-sm font-bold">{currentReview.initials}</span>
                    <span><span className="block text-sm font-semibold">{currentReview.name}</span><span className="mt-0.5 block text-xs text-slate-400">{currentReview.role}</span></span>
                    <span className="ml-auto hidden text-xs font-medium text-slate-500 sm:block">{String(reviewIndex + 1).padStart(2, "0")} / {String(testimonials.length).padStart(2, "0")}</span>
                  </figcaption>
                </div>
              </figure>
            </Reveal>
          )}
        </div>
      </section>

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
              <p className="mt-6 text-sm text-slate-500">Still wondering about something? <Link to="/contact" className="font-semibold text-[#0056B3] hover:underline">Contact our team <ArrowRight className="inline h-3.5 w-3.5" /></Link></p>
            </div>
          </Reveal>
          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <Reveal key={faq.q}>
                  <div className={`rounded-2xl border transition-colors ${isOpen ? "border-[#2EC4CC] bg-[#FDFEED]" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                    <button type="button" aria-expanded={isOpen} aria-controls={`faq-${index}`} onClick={() => setOpenFaq(isOpen ? null : index)} className="flex w-full items-center gap-3 px-5 py-5 text-left sm:px-6">
                      <CircleHelp className={`h-5 w-5 shrink-0 ${isOpen ? "text-[#007C89]" : "text-slate-400"}`} />
                      <span className="flex-1 font-display text-sm font-semibold leading-6 text-[#001C3C] sm:text-base">{faq.q}</span>
                      <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    <div id={`faq-${index}`} className="grid transition-[grid-template-rows] duration-300 ease-out" style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}>
                      <div className="min-h-0 overflow-hidden">
                        <p className="border-t border-slate-100 px-5 py-4 pl-[3.25rem] text-sm leading-7 text-slate-600 sm:px-6 sm:pl-[3.75rem]">{faq.a}</p>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-[#001C3C] px-5 py-16 text-white sm:px-8 lg:px-12 lg:py-20">
        <div className="absolute -right-20 -top-36 h-96 w-96 rounded-full bg-[#0056B3]/25 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-48 left-1/4 h-96 w-96 rounded-full bg-[#2EC4CC]/10 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto flex max-w-[1220px] flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#2EC4CC]">Start learning</p>
            <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-[-0.04em] text-white sm:text-4xl lg:text-5xl">Build your market understanding, one lesson at a time.</h2>
            <p className="mt-4 text-sm leading-7 text-slate-300 sm:text-base">Self-paced learning. Lifetime access. A more thoughtful way to get started.</p>
          </div>
          <div className="flex shrink-0 flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-5 sm:flex-row sm:items-center sm:gap-7 sm:p-6">
            <div><p className="text-xs text-slate-400">One-time payment</p><p className="mt-1 font-display text-3xl font-bold text-white">{formatPrice(currentPrice)}</p></div>
            <AddToCartButton item={courseCartItem} buttonLabel="Enroll Now" variant="solid" size="lg" className="h-12 rounded-xl bg-[#0056B3] px-6 text-white hover:bg-[#004494]" />
          </div>
        </div>
      </section>
    </div>
  );
}
