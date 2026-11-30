import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  PlayCircle,
  Sparkles,
  Star,
  Users,
  GraduationCap,
  Headphones,
  Award,
  Quote,
  ChevronLeft,
  ChevronRight,
  Code2,
  Cpu,
  Zap,
  ShieldCheck,
  Tv,
  Layers,
  ChevronDown,
  Check,
  Flame,
} from "lucide-react";
import { Button } from "@/components/ui/button";

/* =========================================
   SINGLE FLAGSHIP PRE-RECORDED COURSE DATA
========================================= */

const COURSE = {
  id: "ai-agentic",
  badge: "FLAGSHIP VIDEO MASTERCLASS",
  title: "AI Engineer Agentic Track: Complete Agent & MCP Course",
  shortTitle: "AI Engineer Agentic Track",
  subtitle:
    "Master autonomous AI Agents, multi-agent workflows, and Anthropic Model Context Protocol with 132 pre-recorded, step-by-step HD video lessons and 8 production projects.",
  price: 399,
  originalPrice: 799,
  discountPercent: 50,
  rating: 4.8,
  reviewsCount: "1,240+",
  studentsCount: "10,000+",
  duration: "21h 45m",
  lessonsCount: 132,
  projectsCount: 8,
  format: "100% Pre-Recorded HD Video (Self-Paced)",
  language: "English + Clear Hindi/Hinglish explanations",
  access: "Lifetime Access with free future updates",
};

/* =========================================
   VIDEO PREVIEW IDENTIFIER
========================================= */

const YOUTUBE_PREVIEW_ID = "M7lc1UVf-VE";

/* =========================================
   FOUR BENEFIT PILLARS (STRIP BELOW HERO)
========================================= */

const BENEFIT_PILLARS = [
  {
    icon: Tv,
    title: "100% Pre-Recorded HD",
    subtitle: "Watch anytime at your own speed",
  },
  {
    icon: Code2,
    title: "8 Real Portfolio Projects",
    subtitle: "Full GitHub source code included",
  },
  {
    icon: Award,
    title: "Lifetime Video Access",
    subtitle: "Showcase credentials on LinkedIn",
  },
  {
    icon: Headphones,
    title: "Async Mentor Q&A",
    subtitle: "Dedicated support when you get stuck",
  },
];

/* =========================================
   5-MODULE PRE-RECORDED CURRICULUM
========================================= */

const CURRICULUM_MODULES = [
  {
    number: "01",
    title: "Foundations of LLMs & Modern AI Architecture",
    duration: "2h 45m",
    lessons: 18,
    description:
      "Understand tokenization, context windows, API parameters, embeddings, and how generative models reason under the hood.",
    lessonsList: [
      "1.1 Course Introduction & Dev Environment Setup (VS Code, Python, Node)",
      "1.2 Demystifying Large Language Models: Architecture & Weights",
      "1.3 Connecting to OpenAI, Anthropic Claude & Local Ollama Models",
      "1.4 Tokenomics, Rate Limits & Managing API Spending Effectively",
      "1.5 Hands-on Lab: Building Your First CLI Model Interface",
    ],
  },
  {
    number: "02",
    title: "Prompt Engineering, Function Calling & Structured Data",
    duration: "3h 30m",
    lessons: 24,
    description:
      "Master deterministic structured outputs, Pydantic schemas, and reliable parallel function calling for real-world APIs.",
    lessonsList: [
      "2.1 System Prompting & Few-Shot In-Context Learning",
      "2.2 Strict JSON Output Generation with Zod & Pydantic",
      "2.3 Function Calling Mechanics: Tools, Arguments & Executions",
      "2.4 Handling Model Hallucinations & Self-Correction Loops",
      "2.5 Hands-on Project: Live Financial News & Stock Sentiment Agent",
    ],
  },
  {
    number: "03",
    title: "Building Autonomous Multi-Agent Systems",
    duration: "5h 15m",
    lessons: 32,
    description:
      "Implement ReAct cognitive loops, short and long-term agent memory, and orchestrate cooperating multi-agent teams.",
    lessonsList: [
      "3.1 The ReAct Paradigm: Reason + Act Step-by-Step Execution",
      "3.2 Implementing State & Memory Persistence with SQLite/Postgres",
      "3.3 Vector Embeddings & Semantic Search for Dynamic Knowledge Retrieval",
      "3.4 Planner-Worker-Evaluator Hierarchical Multi-Agent Architectures",
      "3.5 Hands-on Project: Autonomous Full-Stack Code Reviewer & PR Bot",
    ],
  },
  {
    number: "04",
    title: "Model Context Protocol (MCP) Mastery",
    duration: "4h 40m",
    lessons: 28,
    description:
      "Connect your agents to desktop systems, database servers, web browsers, and enterprise APIs using the open MCP standard.",
    lessonsList: [
      "4.1 Understanding Anthropic's Open Model Context Protocol (MCP)",
      "4.2 Exploring Existing Pre-built MCP Servers (Filesystem, Postgres, Slack)",
      "4.3 Building a Custom MCP Server from Scratch in TypeScript",
      "4.4 Connecting Claude Desktop & Custom UI Clients to your MCP Server",
      "4.5 Hands-on Project: Enterprise Database Query & Analytics Agent",
    ],
  },
  {
    number: "05",
    title: "8 Production Projects, Cloud Deployment & Evaluation",
    duration: "5h 35m",
    lessons: 30,
    description:
      "Deploy your autonomous agentic apps to Docker and Fly.io, set up production tracing with Langfuse, and ship portfolio work.",
    lessonsList: [
      "5.1 Containerizing AI Microservices with Docker & Compose",
      "5.2 Observability & Tracing: Debugging Agent Thoughts in Production",
      "5.3 Evaluating Agent Accuracy with Automated Benchmark Test Suites",
      "5.4 Capstone Showcase: 8 Complete Production-Grade Projects Walkthrough",
      "5.5 Final Steps: Production Deployment, Monitoring & Portfolio Optimization",
    ],
  },
];

/* =========================================
   STUDENT REVIEWS SPECIFIC TO VIDEO COURSE
========================================= */

const TESTIMONIALS = [
  {
    name: "Aravind Kumar",
    role: "Full-Stack Developer, Bengaluru",
    content:
      "The pre-recorded format made all the difference for me. I work full-time, so being able to watch the lessons at night, pause to write code, and re-watch the MCP architecture chapter helped me build my first production agent within 3 weeks!",
    rating: 5,
    highlight: "Landed an AI Engineer role",
  },
  {
    name: "Sneha Venkat",
    role: "Product Engineer, Chennai",
    content:
      "Unlike live webinars where 30 minutes are wasted on connection checks, every single video in this track is dense, structured, and right to the point. The GitHub repository for each lesson is pure gold.",
    rating: 5,
    highlight: "Built automated customer support bot",
  },
  {
    name: "Karthik Rajan",
    role: "Computer Science Graduate",
    content:
      "Starting from scratch, I was nervous about Autonomous Agents. The instructor explains complex concepts in simple terms with zero fluff. Having lifetime access means I can always revisit the modules as new models release.",
    rating: 5,
    highlight: "100% Practical & Clear",
  },
];

/* =========================================
   FREQUENTLY ASKED QUESTIONS
========================================= */

const FAQS = [
  {
    question: "Are these pre-recorded videos or live scheduled sessions?",
    answer:
      "100% of the lessons are pre-recorded in crisp 1080p Full HD! You do not need to attend any scheduled live classes. You get instant access immediately upon enrollment, and you can watch and code along at your own pace whenever it suits your schedule.",
  },
  {
    question: "How long do I keep access to the course videos and updates?",
    answer:
      "You get Lifetime Access! Once you enroll, you can access all 132 video lessons, future curriculum updates, downloadable code repositories, and project updates forever with no recurring monthly fees.",
  },
  {
    question: "What happens if I get stuck while writing code?",
    answer:
      "You are never alone! Every enrolled student gets access to our dedicated async Q&A forum and community. You can post your code errors or questions directly under each lesson, and our instructors and mentors respond with clear solutions within hours.",
  },
  {
    question: "Can I watch the lessons on my mobile phone or tablet?",
    answer:
      "Yes! The video player is fully responsive and optimized for mobile phones, tablets, and laptops. You can watch lessons on the go and code on your computer when you're at your desk.",
  },
  {
    question: "Is this course completely self-paced with lifetime access?",
    answer:
      "Yes! You receive instant, unlimited lifetime access to all 132 pre-recorded HD video lessons, downloadable starter code, GitHub repositories, and all future lecture additions. Learn at your own pace without pressure.",
  },
];

/* =========================================
   REVEAL WRAPPER (INTERSECTION OBSERVER)
========================================= */

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.classList.add("is-visible");
          observer.unobserve(element);
        }
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -35px 0px",
      },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={elementRef}
      className={`premium-reveal ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* =========================================
   SECTION HEADING (POPPINS + CAVEAT COMPLIANT)
========================================= */

function SectionHeading({
  eyebrow,
  title,
  description,
  handwritingNote,
}: {
  eyebrow: string;
  title: string;
  description: string;
  handwritingNote?: string;
}) {
  return (
    <Reveal className="mb-12 text-center">
      <span className="inline-block rounded-full bg-[#D6F5F6] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#007C89]">
        {eyebrow}
      </span>

      <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#001C3C] md:text-5xl">
        {title}
      </h2>

      {handwritingNote && (
        <p className="font-handwriting mt-2 text-2xl text-[#007C89]">
          {handwritingNote}
        </p>
      )}

      <p className="mx-auto mt-3 max-w-2xl font-sans text-base leading-7 text-[#4A5B6E]">
        {description}
      </p>
    </Reveal>
  );
}

/* =========================================
   ROUTE DECLARATION
========================================= */

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: [
      {
        title: "Vilaiyosai — AI Engineer Agentic Track (Pre-Recorded Video Masterclass)",
      },
      {
        name: "description",
        content:
          "Master AI Agents and MCP with 132 pre-recorded step-by-step HD video lessons, 8 production projects, and lifetime access.",
      },
    ],
  }),
  component: Home,
});

/* =========================================
   MAIN HOMEPAGE COMPONENT
========================================= */

function Home() {
  const [activeHeroSlide, setActiveHeroSlide] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [activeCurriculumIndex, setActiveCurriculumIndex] = useState(0);
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(0);

  // Auto-advance hero slides every 6 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveHeroSlide((prev) => (prev === 0 ? 1 : 0));
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  const previousHeroSlide = () => {
    setActiveHeroSlide((prev) => (prev === 0 ? 1 : 0));
  };

  const nextHeroSlide = () => {
    setActiveHeroSlide((prev) => (prev === 0 ? 1 : 0));
  };

  return (
    <div className="min-h-screen bg-[#FDFEED] text-[#001C3C]">

      {/* =====================================
          HERO SECTION (TWO HIGH-IMPACT SLIDES)
      ===================================== */}

      <section className="group/hero relative isolate overflow-hidden px-4 py-10 sm:px-6 md:px-10 md:py-16 lg:py-20">

        {/* UDEMY-STYLE VERTICALLY CENTERED SIDE ARROWS */}
        <button
          type="button"
          onClick={previousHeroSlide}
          aria-label="Previous slide"
          className="absolute left-2 top-1/2 z-30 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full border border-[#D6E5E8] bg-white/95 text-[#001C3C] shadow-lg backdrop-blur-md transition-all duration-200 hover:scale-110 hover:border-[#2EC4CC] hover:bg-white hover:shadow-xl active:scale-95 sm:left-4 sm:h-12 sm:w-12 md:left-6 md:h-13 md:w-13"
        >
          <ChevronLeft className="h-5 w-5 stroke-[2.5] md:h-6 md:w-6" />
        </button>

        <button
          type="button"
          onClick={nextHeroSlide}
          aria-label="Next slide"
          className="absolute right-2 top-1/2 z-30 -translate-y-1/2 grid h-10 w-10 place-items-center rounded-full border border-[#D6E5E8] bg-white/95 text-[#001C3C] shadow-lg backdrop-blur-md transition-all duration-200 hover:scale-110 hover:border-[#2EC4CC] hover:bg-white hover:shadow-xl active:scale-95 sm:right-4 sm:h-12 sm:w-12 md:right-6 md:h-13 md:w-13"
        >
          <ChevronRight className="h-5 w-5 stroke-[2.5] md:h-6 md:w-6" />
        </button>

        {/* Ambient background glows */}
        <div className="pointer-events-none absolute -right-32 -top-24 h-96 w-96 rounded-full bg-[#D6F5F6]/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-[#2EC4CC]/10 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-7xl">

          {/* SLIDE ANIMATED CONTAINER */}
          <div
            key={activeHeroSlide}
            className="grid min-h-[460px] items-center gap-8 lg:grid-cols-2 lg:gap-12"
            style={{ animation: "heroSlideFade 0.6s ease both" }}
          >

            {/* LEFT TEXT COLUMN */}
            <div className="relative z-20 order-2 lg:order-1">
              {activeHeroSlide === 0 ? (
                /* SLIDE 1 TEXT */
                <>
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#2EC4CC]/40 bg-white px-3.5 py-1.5 text-xs font-bold text-[#007C89] shadow-sm sm:text-sm">
                    <Sparkles size={16} className="text-[#007C89]" />
                    100% Pre-Recorded Video Masterclass
                  </div>

                  <h1 className="font-display max-w-2xl text-3xl font-extrabold leading-[1.12] tracking-tight text-[#001C3C] sm:text-5xl md:text-6xl">
                    Grow your future
                    <br />
                    with
                    <span className="text-[#007C89]"> Vilaiyosai.</span>
                  </h1>

                  {/* Caveat Handwritten Note as per UI Analysis Rule 3.3 */}
                  <p className="font-handwriting mt-2.5 text-2xl text-[#007C89]">
                    Learn at your own speed — watch anytime, anywhere! ✨
                  </p>

                  <p className="mt-4 max-w-xl font-sans text-base leading-7 text-[#4A5B6E] md:text-lg">
                    Comprehensive, step-by-step pre-recorded HD video lessons in
                    AI Engineering & Agentic Workflows. Build 8 real projects with
                    lifetime access, source code repositories, and doubt assistance.
                  </p>

                  <div className="mt-8 flex flex-wrap gap-3.5 sm:gap-4">
                    <a href="#featured-course">
                      <Button className="btn-primary h-12 rounded-xl px-6 font-sans text-sm font-semibold shadow-md transition-all duration-200 hover:-translate-y-0.5 sm:px-7 sm:text-base">
                        Enroll in Course — ₹399
                        <ArrowRight className="ml-2" size={17} />
                      </Button>
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        const target = document.getElementById("featured-course");
                        target?.scrollIntoView({ behavior: "smooth" });
                        setIsVideoPlaying(true);
                      }}
                      className="btn-outline inline-flex h-12 items-center justify-center rounded-xl px-5 font-sans text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 sm:px-6 sm:text-base"
                    >
                      <PlayCircle className="mr-2" size={18} />
                      Watch Free Preview
                    </button>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-3 text-sm text-[#4A5B6E]">
                    <div className="flex text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} size={15} fill="currentColor" />
                      ))}
                    </div>
                    <span className="font-bold text-[#001C3C]">4.8 / 5.0</span>
                    <span>•</span>
                    <span className="font-medium">10,000+ Enrolled Students</span>
                    <span>•</span>
                    <span className="font-semibold text-[#007C89]">132 Lessons</span>
                  </div>
                </>
              ) : (
                /* SLIDE 2 TEXT */
                <>
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#2EC4CC]/40 bg-white px-3.5 py-1.5 text-xs font-bold text-[#007C89] shadow-sm sm:text-sm">
                    <Cpu size={16} className="text-[#007C89]" />
                    Next-Gen AI Track • 100% Practical
                  </div>

                  <h1 className="font-display max-w-2xl text-3xl font-extrabold leading-[1.12] tracking-tight text-[#001C3C] sm:text-5xl md:text-6xl">
                    Master AI Agents
                    <br />
                    &amp; Model Context Protocol.
                  </h1>

                  {/* Caveat Handwritten Note */}
                  <p className="font-handwriting mt-2.5 text-2xl text-[#007C89]">
                    Zero fluff, 100% code — from basics to autonomous systems! 🚀
                  </p>

                  <p className="mt-4 max-w-xl font-sans text-base leading-7 text-[#4A5B6E] md:text-lg">
                    Stop watching theoretical slide presentations. Dive into 21+ hours
                    of crystal-clear, screen-recorded coding walkthroughs. Build real
                    autonomous agents, custom MCP servers, and cloud microservices.
                  </p>

                  <div className="mt-8 flex flex-wrap gap-3.5 sm:gap-4">
                    <a href="/courses/ai-agentic">
                      <Button className="btn-primary h-12 rounded-xl px-6 font-sans text-sm font-semibold shadow-md transition-all duration-200 hover:-translate-y-0.5 sm:px-7 sm:text-base">
                        Get Instant Video Access — ₹399
                        <ArrowRight className="ml-2" size={17} />
                      </Button>
                    </a>

                    <a href="#curriculum">
                      <button
                        type="button"
                        className="btn-outline inline-flex h-12 items-center justify-center rounded-xl px-5 font-sans text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 sm:px-6 sm:text-base"
                      >
                        <Layers className="mr-2" size={18} />
                        View 5-Module Syllabus
                      </button>
                    </a>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-3 text-sm text-[#4A5B6E]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#001C3C]">
                      <Zap size={16} className="text-amber-500" /> 8 Real Capstones
                    </span>
                    <span>•</span>
                    <span className="font-medium">Full Source Code on GitHub</span>
                    <span>•</span>
                    <span className="font-semibold text-[#007C89]">Self-Paced</span>
                  </div>
                </>
              )}
            </div>

            {/* RIGHT VISUAL HERO (CAREFULLY POSITIONED 4-QUADRANT LAYOUT - ZERO COLLISION) */}
            <div className="relative order-1 mx-auto flex h-[340px] w-full max-w-lg items-center justify-center sm:h-[420px] md:h-[470px] lg:order-2 lg:h-[520px]">

              {/* Ambient Aura & Concentric Rings */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-[78%] w-[78%] rounded-full bg-gradient-to-tr from-[#2EC4CC]/20 via-[#D6F5F6]/70 to-[#0056B3]/10 blur-2xl" />
                <div className="absolute h-[74%] w-[74%] rounded-full border border-[#2EC4CC]/25 pointer-events-none" />
                <div className="absolute h-[62%] w-[62%] rounded-full border border-dashed border-[#0056B3]/20 pointer-events-none" />
              </div>

              {activeHeroSlide === 0 ? (
                /* SLIDE 1 VISUAL (GIRL CHARACTER + 4 DEDICATED QUADRANTS) */
                <div className="relative flex h-full w-full items-center justify-center">

                  {/* CENTER STUDENT IMAGE */}
                  <img
                    src="/images/hero-girl.png"
                    alt="Vilaiyosai Student Learning Online"
                    className="relative z-10 h-full max-h-[92%] w-auto object-contain object-bottom drop-shadow-[0_15px_30px_rgba(0,28,60,0.15)]"
                  />

                  {/* QUADRANT 1: TOP-LEFT COMPACT BADGE (Optimized for zero-overlap on mobile) */}
                  <div className="hero-float-q1 absolute left-0 top-1 z-20 max-w-[155px] rounded-xl border border-white/90 bg-white/95 p-2 shadow-md backdrop-blur-md sm:-left-4 sm:top-5 sm:max-w-[240px] sm:rounded-2xl sm:p-3.5 sm:shadow-lg">
                    <div className="flex items-center gap-2.5">
                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#D6F5F6] text-[#007C89]">
                        <Sparkles size={16} />
                      </div>
                      <div>
                        <div className="flex items-center gap-1 text-xs">
                          <Star size={13} className="fill-amber-400 text-amber-400" />
                          <span className="font-bold text-[#001C3C]">4.8 Rating</span>
                          <span className="text-[10px] text-[#4A5B6E]">(10k+)</span>
                        </div>
                        <p className="text-[11px] font-bold text-[#001C3C]">
                          100% Pre-Recorded Videos
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* QUADRANT 2: TOP-RIGHT PILL (Hidden on small mobile, flex on sm+) */}
                  <div className="hero-float-q2 absolute -right-2 top-3 z-20 hidden items-center gap-2 rounded-full border border-white/90 bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-md sm:flex sm:-right-3 sm:top-6">
                    <Clock size={14} className="text-[#007C89]" />
                    <span className="text-xs font-bold text-[#001C3C]">
                      Self-Paced Learning
                    </span>
                  </div>

                  {/* QUADRANT 3: BOTTOM-RIGHT COMPACT CARD (Lifetime Access instead of certificate) */}
                  <div className="hero-float-q3 absolute right-0 bottom-1 z-20 flex max-w-[150px] items-center gap-2 rounded-xl border border-white/90 bg-white/95 p-2 shadow-md backdrop-blur-md sm:-right-4 sm:bottom-6 sm:max-w-[210px] sm:rounded-2xl sm:p-3 sm:shadow-lg">
                    <div className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#0056B3]/10 text-[#0056B3] sm:h-8 sm:w-8 sm:rounded-xl">
                      <PlayCircle size={15} className="sm:h-[18px] sm:w-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold text-[#001C3C] sm:text-xs">
                        Lifetime Access
                      </p>
                      <p className="text-[9px] text-[#4A5B6E] sm:text-[10px]">
                        Watch anytime
                      </p>
                    </div>
                  </div>

                  {/* QUADRANT 4: BOTTOM-LEFT STATUS PILL (Hidden on small mobile, flex on sm+) */}
                  <div className="hero-float-q4 absolute -left-2 bottom-3 z-20 hidden items-center gap-2 rounded-full border border-white/90 bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-md sm:flex sm:-left-3 sm:bottom-5">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                    </span>
                    <span className="text-xs font-semibold text-[#001C3C]">
                      Instant Access Today
                    </span>
                  </div>
                </div>
              ) : (
                /* SLIDE 2 VISUAL (3D STUDENT BOY + 4 DEDICATED QUADRANTS) */
                <div className="relative flex h-full w-full items-center justify-center">

                  {/* CENTER 3D BOY IMAGE */}
                  <img
                    src="/images/hero-student-boy.png"
                    alt="Vilaiyosai AI Tech Student"
                    className="relative z-10 h-full max-h-[92%] w-auto object-contain object-bottom drop-shadow-[0_20px_35px_rgba(0,28,60,0.18)]"
                  />

                  {/* QUADRANT 1: TOP-LEFT COMPACT BADGE (Optimized for zero-overlap on mobile) */}
                  <div className="hero-float-q1 absolute left-0 top-1 z-20 max-w-[155px] rounded-xl border border-white/90 bg-white/95 p-2 shadow-md backdrop-blur-md sm:-left-4 sm:top-5 sm:max-w-[240px] sm:rounded-2xl sm:p-3.5 sm:shadow-lg">
                    <div className="flex items-center gap-2">
                      <div className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#D6F5F6] text-[#007C89] sm:h-8 sm:w-8 sm:rounded-xl">
                        <Cpu size={14} className="sm:h-4 sm:w-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="rounded bg-[#D6F5F6] px-1 py-0.2 text-[8px] font-extrabold text-[#007C89] sm:text-[9px]">
                          MASTERCLASS
                        </span>
                        <p className="truncate text-[10px] font-extrabold text-[#001C3C] sm:text-xs">
                          AI Agents &amp; MCP
                        </p>
                        <p className="text-[9px] text-[#4A5B6E] sm:text-[10px]">
                          132 HD Lessons
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* QUADRANT 2: TOP-RIGHT PILL (Hidden on mobile <sm, flex on sm+) */}
                  <div className="hero-float-q2 absolute -right-2 top-3 z-20 hidden items-center gap-2 rounded-full border border-white/90 bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-md sm:flex sm:-right-3 sm:top-6">
                    <Code2 size={14} className="text-[#0056B3]" />
                    <span className="text-xs font-bold text-[#001C3C]">
                      Full Source Code
                    </span>
                  </div>

                  {/* QUADRANT 3: BOTTOM-RIGHT COMPACT CARD */}
                  <div className="hero-float-q3 absolute right-0 bottom-1 z-20 flex max-w-[150px] items-center gap-2 rounded-xl border border-white/90 bg-white/95 p-2 shadow-md backdrop-blur-md sm:-right-4 sm:bottom-6 sm:max-w-[210px] sm:rounded-2xl sm:p-3 sm:shadow-lg">
                    <div className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-amber-500/10 text-amber-600 sm:h-8 sm:w-8 sm:rounded-xl">
                      <Zap size={15} className="sm:h-[18px] sm:w-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold text-[#001C3C] sm:text-xs">
                        8 Real Projects
                      </p>
                      <p className="text-[9px] text-[#4A5B6E] sm:text-[10px]">
                        100% Practical Code
                      </p>
                    </div>
                  </div>

                  {/* QUADRANT 4: BOTTOM-LEFT STATUS PILL (Hidden on mobile <sm, flex on sm+) */}
                  <div className="hero-float-q4 absolute -left-2 bottom-3 z-20 hidden items-center gap-2 rounded-full border border-white/90 bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-md sm:flex sm:-left-3 sm:bottom-5">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2EC4CC] opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#007C89]" />
                    </span>
                    <span className="text-xs font-semibold text-[#001C3C]">
                      21+ Hours Pre-Recorded
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM PAGINATION DOTS */}
          <div className="relative z-20 mt-8 flex items-center justify-center gap-2 sm:mt-10">
            {[0, 1].map((index) => (
              <button
                key={index}
                type="button"
                onClick={() => setActiveHeroSlide(index)}
                aria-label={`Go to hero slide ${index + 1}`}
                aria-current={activeHeroSlide === index ? "true" : undefined}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  activeHeroSlide === index
                    ? "w-8 bg-[#007C89] shadow-sm"
                    : "w-2.5 bg-[#2EC4CC]/40 hover:bg-[#007C89]/60 hover:scale-125"
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* =====================================
          BENEFIT STRIP (NAVY #001C3C + CREAM #FDFEED)
      ===================================== */}

      <section className="relative isolate overflow-hidden bg-[#001C3C] px-4 py-8 text-[#FDFEED] sm:px-6 md:px-10">
        <div className="pointer-events-none absolute -right-10 top-0 h-40 w-40 rounded-full bg-[#2EC4CC]/10 blur-3xl" />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
          {BENEFIT_PILLARS.map((item, index) => (
            <Reveal key={item.title} delay={index * 80}>
              <div className="flex items-center gap-3 rounded-xl p-2 transition-all duration-200 hover:bg-white/5">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#2EC4CC] text-[#001C3C] shadow-md">
                  <item.icon size={22} />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-white sm:text-base">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#FDFEED]/75 sm:text-xs">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* =====================================
          NUMBERS / STATS COUNTERS
      ===================================== */}

      <section className="relative isolate overflow-hidden bg-white px-4 py-14 sm:px-6 md:px-10 md:py-16">
        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <div className="text-center">
              <span className="font-display block text-3xl font-extrabold text-[#001C3C] md:text-4xl">
                1
              </span>
              <span className="mt-1 block text-sm font-medium text-[#4A5B6E]">
                Flagship Video Course
              </span>
            </div>
            <div className="text-center">
              <span className="font-display block text-3xl font-extrabold text-[#001C3C] md:text-4xl">
                10,000+
              </span>
              <span className="mt-1 block text-sm font-medium text-[#4A5B6E]">
                Enrolled Students
              </span>
            </div>
            <div className="text-center">
              <span className="font-display block text-3xl font-extrabold text-[#001C3C] md:text-4xl">
                21h 45m
              </span>
              <span className="mt-1 block text-sm font-medium text-[#4A5B6E]">
                Pre-Recorded Content
              </span>
            </div>
            <div className="text-center">
              <span className="font-display block text-3xl font-extrabold text-[#001C3C] md:text-4xl">
                4.8 / 5.0
              </span>
              <span className="mt-1 block text-sm font-medium text-[#4A5B6E]">
                Learner Satisfaction
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================
          FLAGSHIP PRE-RECORDED COURSE SHOWCASE
      ===================================== */}

      <section
        id="featured-course"
        className="relative isolate scroll-mt-20 overflow-hidden bg-[#FDFEED] px-4 py-16 sm:px-6 md:px-10 md:py-24"
      >
        <div className="relative z-10 mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="OUR FLAGSHIP COURSE"
            title="AI Engineer Agentic Track"
            handwritingNote="132 pre-recorded HD videos with lifetime access! ✨"
            description="Everything you need to master AI Agents, Prompt Engineering, and Model Context Protocol — presented in structured, self-paced pre-recorded video lessons."
          />

          <Reveal>
            <div className="course-card-vilaiyosai mx-auto grid max-w-5xl overflow-hidden rounded-3xl md:grid-cols-12">

              {/* VIDEO PLAYER PREVIEW (LEFT 6 COLS) */}
              <div className="relative min-h-[340px] overflow-hidden bg-[#001C3C] sm:min-h-[420px] md:col-span-6 md:min-h-[480px]">
                {isVideoPlaying ? (
                  <iframe
                    className="absolute inset-0 h-full w-full"
                    src={`https://www.youtube-nocookie.com/embed/${YOUTUBE_PREVIEW_ID}?autoplay=1&rel=0`}
                    title="Course Preview Video"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <>
                    <img
                      src={`https://img.youtube.com/vi/${YOUTUBE_PREVIEW_ID}/hqdefault.jpg`}
                      alt="AI Engineering Course Preview"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-[#001C3C]/65" />
                    <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#2EC4CC]/20 blur-3xl" />

                    <div className="relative z-10 flex min-h-[340px] flex-col items-center justify-center p-6 text-center text-white sm:min-h-[420px] md:min-h-[480px]">
                      <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur-md">
                        <Tv size={14} className="text-[#2EC4CC]" />
                        Free Video Preview
                      </span>

                      <button
                        type="button"
                        onClick={() => setIsVideoPlaying(true)}
                        aria-label="Play free preview video"
                        className="grid h-18 w-18 place-items-center rounded-full bg-[#2EC4CC] text-[#001C3C] shadow-2xl transition duration-300 hover:scale-110 hover:bg-white active:scale-95 sm:h-20 sm:w-20"
                      >
                        <PlayCircle size={46} />
                      </button>

                      <p className="mt-5 font-display text-xl font-extrabold sm:text-2xl">
                        Watch Course Overview
                      </p>

                      <p className="mt-1 text-xs text-white/80 sm:text-sm">
                        21h 45m • 132 HD Lessons • 8 Projects
                      </p>

                      <span className="mt-4 inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-sm">
                        Click to play sample lesson
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* COURSE ENROLLMENT DETAILS (RIGHT 6 COLS) */}
              <div className="flex flex-col justify-between bg-white p-6 sm:p-8 md:col-span-6 md:p-10">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#D6F5F6] px-3 py-1 text-xs font-extrabold text-[#007C89]">
                      BEST SELLER &bull; TOP RATED
                    </span>
                    <span className="flex items-center gap-1 text-xs font-bold text-[#001C3C]">
                      <Star size={14} className="fill-amber-400 text-amber-400" />
                      {COURSE.rating} ({COURSE.reviewsCount} reviews)
                    </span>
                  </div>

                  <h3 className="font-display mt-4 text-2xl font-extrabold leading-snug text-[#001C3C] sm:text-3xl">
                    {COURSE.shortTitle}
                  </h3>

                  <p className="mt-3 font-sans text-sm leading-6 text-[#4A5B6E]">
                    {COURSE.subtitle}
                  </p>

                  {/* What is included checklist */}
                  <div className="mt-5 space-y-2 border-t border-[#D6E5E8] pt-4">
                    <div className="flex items-start gap-2 text-xs text-[#001C3C] sm:text-sm">
                      <Check size={16} className="mt-0.5 shrink-0 text-[#007C89] stroke-[2.5]" />
                      <span>132 bite-sized pre-recorded HD video lessons</span>
                    </div>
                    <div className="flex items-start gap-2 text-xs text-[#001C3C] sm:text-sm">
                      <Check size={16} className="mt-0.5 shrink-0 text-[#007C89] stroke-[2.5]" />
                      <span>Complete source code for 8 production capstones</span>
                    </div>
                    <div className="flex items-start gap-2 text-xs text-[#001C3C] sm:text-sm">
                      <Check size={16} className="mt-0.5 shrink-0 text-[#007C89] stroke-[2.5]" />
                      <span>Downloadable architecture blueprints &amp; cheat sheets</span>
                    </div>
                    <div className="flex items-start gap-2 text-xs text-[#001C3C] sm:text-sm">
                      <Check size={16} className="mt-0.5 shrink-0 text-[#007C89] stroke-[2.5]" />
                      <span>Complete GitHub source code for all 8 real-world projects</span>
                    </div>
                    <div className="flex items-start gap-2 text-xs text-[#001C3C] sm:text-sm">
                      <Check size={16} className="mt-0.5 shrink-0 text-[#007C89] stroke-[2.5]" />
                      <span>Lifetime access + dedicated async mentor support</span>
                    </div>
                  </div>
                </div>

                {/* PRICING & ENROLL BUTTON */}
                <div className="mt-6 border-t border-[#D6E5E8] pt-5">
                  <div className="flex items-baseline gap-3">
                    <span className="font-display text-3xl font-extrabold text-[#001C3C] sm:text-4xl">
                      ₹{COURSE.price}
                    </span>
                    <span className="text-base text-[#4A5B6E]/70 line-through sm:text-lg">
                      ₹{COURSE.originalPrice}
                    </span>
                    <span className="rounded-lg bg-[#D6F5F6] px-2.5 py-0.5 text-xs font-bold text-[#007C89]">
                      50% OFF
                    </span>
                  </div>

                  <p className="mt-1 text-[11px] font-medium text-[#4A5B6E]">
                    One-time payment • Instant video access • Lifetime updates
                  </p>

                  <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                    <a href="/courses/ai-agentic" className="flex-1">
                      <Button className="btn-primary h-12 w-full rounded-xl font-sans text-sm font-bold shadow-md hover:-translate-y-0.5 sm:text-base">
                        Enroll Now — Instant Access
                        <ArrowRight className="ml-2" size={17} />
                      </Button>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* =====================================
          INTERACTIVE 5-MODULE SYLLABUS BREAKDOWN
      ===================================== */}

      <section
        id="curriculum"
        className="relative isolate scroll-mt-20 overflow-hidden bg-white px-4 py-16 sm:px-6 md:px-10 md:py-24"
      >
        <div className="relative z-10 mx-auto max-w-5xl">
          <SectionHeading
            eyebrow="COMPLETE CURRICULUM"
            title="Inside the 5-Module Video Track"
            handwritingNote="Zero fluff — structured code walkthroughs from module 1 to 5!"
            description="Every single video lesson is pre-recorded, structured, and focused on real code. No awkward live silences, just high-density practical learning."
          />

          <div className="mt-8 space-y-4">
            {CURRICULUM_MODULES.map((mod, index) => {
              const isOpen = activeCurriculumIndex === index;
              return (
                <Reveal key={mod.number} delay={index * 60}>
                  <div
                    onMouseEnter={() => setActiveCurriculumIndex(index)}
                    className={`overflow-hidden rounded-2xl border transition-all duration-300 ${
                      isOpen
                        ? "border-[#2EC4CC] bg-[#FDFEED] shadow-md ring-1 ring-[#2EC4CC]/20"
                        : "border-[#D6E5E8] bg-white hover:border-[#2EC4CC]/60 hover:shadow-xs"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setActiveCurriculumIndex(isOpen ? -1 : index)
                      }
                      onFocus={() => setActiveCurriculumIndex(index)}
                      className="flex w-full cursor-pointer items-center justify-between p-5 text-left sm:p-6"
                    >
                      <div className="flex items-center gap-3.5 sm:gap-5">
                        <span
                          className={`font-display grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold transition-colors duration-200 sm:h-12 sm:w-12 sm:text-base ${
                            isOpen
                              ? "bg-[#007C89] text-white shadow-xs"
                              : "bg-[#D6F5F6] text-[#007C89]"
                          }`}
                        >
                          {mod.number}
                        </span>

                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#4A5B6E]">
                            <span>{mod.lessons} Lessons</span>
                            <span>&bull;</span>
                            <span>{mod.duration}</span>
                          </div>
                          <h4 className="font-display text-base font-bold text-[#001C3C] sm:text-lg">
                            {mod.title}
                          </h4>
                        </div>
                      </div>

                      <ChevronDown
                        className={`h-5 w-5 text-[#007C89] transition-transform duration-300 ${
                          isOpen ? "rotate-180 text-[#0056B3]" : ""
                        }`}
                      />
                    </button>

                    <div
                      className={`grid transition-all duration-300 ease-in-out ${
                        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="border-t border-[#D6E5E8] px-5 pb-6 pt-4 sm:px-6 sm:pl-[76px]">
                          <p className="font-sans text-sm leading-6 text-[#4A5B6E]">
                            {mod.description}
                          </p>

                          <div className="mt-4 space-y-2">
                            {mod.lessonsList.map((lesson, lIdx) => (
                              <div
                                key={lIdx}
                                className="flex items-center gap-2.5 rounded-lg bg-white/80 px-3 py-2 text-xs font-medium text-[#001C3C] shadow-2xs transition-transform duration-150 hover:translate-x-1 sm:text-sm"
                              >
                                <PlayCircle size={15} className="text-[#007C89] shrink-0" />
                                <span>{lesson}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>

          <div className="mt-8 text-center">
            <a href="/courses/ai-agentic">
              <Button className="btn-primary h-12 rounded-xl px-7 font-sans text-sm font-bold shadow-md hover:-translate-y-0.5 sm:text-base">
                Enroll in Flagship Track — ₹399
                <ArrowRight className="ml-2" size={17} />
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* =====================================
          WHY PRE-RECORDED LEARNING WINS (#ABOUT)
      ===================================== */}

      <section
        id="about"
        className="relative isolate scroll-mt-20 overflow-hidden bg-[#FDFEED] px-4 py-16 sm:px-6 md:px-10 md:py-24"
      >
        <div className="relative z-10 mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="THE VILAIYOSAI ADVANTAGE"
            title="Why Pre-Recorded Learning Beats Live Webinars"
            handwritingNote="Respecting your time with 100% focused, edited content."
            description="No waiting for participants to join, no audio drops, and no irrelevant small talk. Just pure, production-grade learning on your schedule."
          />

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Tv,
                title: "Zero Fluff & High Density",
                description:
                  "Every lecture is scripted, tested, and tightly edited. What takes 2 hours on a live call is taught clearly in 18 minutes.",
              },
              {
                icon: Clock,
                title: "Learn at Your Own Pace",
                description:
                  "Pause to type along on your laptop, re-watch complex loops, or speed up to 1.5x on topics you already know.",
              },
              {
                icon: Code2,
                title: "Complete Code Repositories",
                description:
                  "Every lesson has matching GitHub commits and starter code, so you never get stuck on a missing semicolon.",
              },
              {
                icon: Headphones,
                title: "Async Doubt Assistance",
                description:
                  "Post your code snippets or errors in our dedicated student forum and receive helpful solutions within hours.",
              },
            ].map((card, idx) => (
              <Reveal key={card.title} delay={idx * 80}>
                <div className="card-vilaiyosai flex h-full flex-col justify-between rounded-2xl p-6">
                  <div>
                    <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#D6F5F6] text-[#007C89]">
                      <card.icon size={24} />
                    </div>
                    <h4 className="font-display mt-5 text-lg font-bold text-[#001C3C]">
                      {card.title}
                    </h4>
                    <p className="mt-2 font-sans text-sm leading-6 text-[#4A5B6E]">
                      {card.description}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================
          STUDENT TESTIMONIALS
      ===================================== */}

      <section className="relative isolate overflow-hidden bg-white px-4 py-16 sm:px-6 md:px-10 md:py-24">
        <div className="relative z-10 mx-auto max-w-5xl">
          <SectionHeading
            eyebrow="STUDENT REVIEWS"
            title="What Our Learners Say"
            handwritingNote="Real experiences from developers and students!"
            description="See how our structured pre-recorded lessons helped engineers level up their practical AI skills."
          />

          <div className="grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t, idx) => (
              <Reveal key={t.name} delay={idx * 90}>
                <div className="card-vilaiyosai flex h-full flex-col justify-between rounded-2xl p-6">
                  <div>
                    <div className="flex text-amber-400">
                      {[...Array(t.rating)].map((_, i) => (
                        <Star key={i} size={15} fill="currentColor" />
                      ))}
                    </div>

                    <p className="mt-4 font-sans text-sm italic leading-6 text-[#001C3C]">
                      &ldquo;{t.content}&rdquo;
                    </p>
                  </div>

                  <div className="mt-6 border-t border-[#D6E5E8] pt-4">
                    <p className="font-display text-sm font-bold text-[#001C3C]">
                      {t.name}
                    </p>
                    <p className="text-xs text-[#4A5B6E]">{t.role}</p>
                    <span className="mt-2 inline-block rounded bg-[#D6F5F6] px-2 py-0.5 text-[10px] font-bold text-[#007C89]">
                      {t.highlight}
                    </span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================
          FREQUENTLY ASKED QUESTIONS (FAQ)
      ===================================== */}

      <section
        id="faq"
        className="relative isolate scroll-mt-20 overflow-hidden bg-[#FDFEED] px-4 py-16 sm:px-6 md:px-10 md:py-24"
      >
        <div className="relative z-10 mx-auto max-w-4xl">
          <SectionHeading
            eyebrow="COMMON QUESTIONS"
            title="Frequently Asked Questions"
            handwritingNote="Everything you need to know before enrolling."
            description="Have questions about course access, pre-recorded format, or support? We have got you covered."
          />

          <div className="mt-8 space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = activeFaqIndex === idx;
              return (
                <div
                  key={faq.question}
                  onMouseEnter={() => setActiveFaqIndex(idx)}
                  className={`overflow-hidden rounded-2xl border transition-all duration-200 ${
                    isOpen
                      ? "border-[#2EC4CC] bg-[#FDFEED] shadow-xs"
                      : "border-[#D6E5E8] bg-white hover:border-[#2EC4CC]/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveFaqIndex(isOpen ? null : idx)}
                    onFocus={() => setActiveFaqIndex(idx)}
                    className="flex w-full cursor-pointer items-center justify-between p-5 text-left font-display text-base font-bold text-[#001C3C] sm:text-lg"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 text-[#007C89] transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#0056B3]" : ""
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-all duration-300 ease-in-out ${
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-[#D6E5E8] px-5 pb-5 pt-3 font-sans text-sm leading-6 text-[#4A5B6E]">
                        {faq.answer}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================
          FINAL HIGH-IMPACT CTA BANNER
      ===================================== */}

      <section className="relative isolate overflow-hidden px-4 py-16 sm:px-6 md:px-10 md:py-20">
        <div className="relative z-10 mx-auto max-w-5xl overflow-hidden rounded-3xl bg-[#001C3C] px-6 py-14 text-center text-white shadow-xl sm:px-12 md:py-20">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#2EC4CC]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-[#0056B3]/30 blur-3xl" />

          <div className="relative z-10">
            <span className="inline-block rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#2EC4CC] backdrop-blur-md">
              LIMITED-TIME OFFER &bull; 50% OFF
            </span>

            <h2 className="font-display mt-5 text-3xl font-extrabold text-white sm:text-4xl md:text-5xl">
              Ready to Master <span className="text-[#2EC4CC]">AI Engineering?</span>
            </h2>

            <p className="font-handwriting mt-3 text-2xl text-[#2EC4CC]">
              Instant access right after checkout — watch anytime on your laptop or phone! ✨
            </p>

            <p className="mx-auto mt-4 max-w-xl font-sans text-sm leading-7 text-[#FDFEED]/80 sm:text-base">
              Join over 10,000+ developers and learners. Get all 132 pre-recorded
              HD video lessons, 8 real-world projects, and lifetime updates today.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <a href="/courses/ai-agentic">
                <Button className="btn-primary h-12 rounded-xl bg-[#0056B3] px-8 font-sans text-base font-bold shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#004494]">
                  Enroll Now for ₹399
                  <ArrowRight className="ml-2" size={18} />
                </Button>
              </a>

              <a href="#featured-course">
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-white/30 bg-white/10 px-7 font-sans text-base font-semibold text-white backdrop-blur-md transition-all duration-200 hover:bg-white hover:text-[#001C3C]"
                >
                  <PlayCircle className="mr-2" size={18} />
                  Watch Free Preview
                </button>
              </a>
            </div>

            <p className="mt-6 text-xs text-[#FDFEED]/65">
              🔒 Secure payment with Razorpay/UPI &bull; 30-Day Doubt Support &bull; Lifetime Access Included
            </p>
          </div>
        </div>
      </section>

    </div>
  );
}