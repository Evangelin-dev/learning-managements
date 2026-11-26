
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ShieldCheck,
  BookOpen,
  AlertTriangle,
  Info,
  TrendingUp,
  GraduationCap,
  ExternalLink,
  ArrowRight,
  Scale,
  FileText,
} from "lucide-react";

export const Route = createFileRoute("/_site/disclaimer")({
  component: RouteComponent,
});

const disclaimerSections = [
  {
    number: "01",
    title: "Educational Purpose Only",
    icon: BookOpen,
    content: (
      <>
        <p>
          All courses, videos, tutorials, learning materials, examples, and
          information provided by Vilaiyosai are strictly for educational
          and informational purposes only.
        </p>
        <p>
          Our objective is to help students understand financial markets,
          stock market concepts, trading fundamentals, investment principles,
          and related topics through structured educational content.
        </p>
        <p>
          The information provided is intended to improve your knowledge
          and understanding. It should not be treated as personalized
          financial or investment advice.
        </p>
      </>
    ),
  },
  {
    number: "02",
    title: "Not a SEBI-Registered Investment Advisor",
    icon: ShieldCheck,
    content: (
      <>
        <p>
          Vilaiyosai is not registered with the Securities and Exchange
          Board of India (SEBI) as an Investment Adviser (IA).
        </p>
        <p>
          We do not provide personalized investment advice, portfolio
          management services, or recommendations to buy, sell, or hold
          any particular securities or financial instruments.
        </p>
        <p>
          Our courses are designed exclusively for educational and
          informational purposes.
        </p>
      </>
    ),
  },
  {
    number: "03",
    title: "No Stock Recommendations",
    icon: TrendingUp,
    content: (
      <>
        <p>
          Any discussion of stocks, companies, market trends, charts,
          trading strategies, or financial instruments in our courses
          is provided only as an educational example.
        </p>
        <p>
          Nothing on this website or in our courses should be interpreted as:
        </p>
        <ul className="list-disc space-y-2 pl-6 marker:text-[#007C89]">
          <li>A recommendation to buy, sell, or hold any stock.</li>
          <li>A specific investment or trading recommendation.</li>
          <li>A guarantee of financial returns or profits.</li>
          <li>A promise of future market performance.</li>
        </ul>
        <p>
          Students must make their own independent financial decisions
          after conducting appropriate research.
        </p>
      </>
    ),
  },
  {
    number: "04",
    title: "Investment and Market Risks",
    icon: AlertTriangle,
    content: (
      <>
        <p>
          Investing and trading in financial markets involve risks,
          including the possible loss of some or all of your invested
          capital.
        </p>
        <p>
          Stock prices and market conditions can change rapidly.
          Past performance does not guarantee future results.
        </p>
        <p>
          Before making any investment or trading decision, you should
          conduct your own research and consider consulting an appropriately
          qualified and registered financial professional.
        </p>
      </>
    ),
  },
  {
    number: "05",
    title: "No Guarantee of Results",
    icon: GraduationCap,
    content: (
      <>
        <p>
          Vilaiyosai does not guarantee any particular financial results,
          trading profits, investment returns, employment opportunities,
          or career outcomes after completing a course.
        </p>
        <p>
          Individual learning experiences and results may vary depending
          on knowledge, effort, experience, market conditions, and other
          factors.
        </p>
        <p>
          Completing a course does not guarantee financial success or
          professional outcomes.
        </p>
      </>
    ),
  },
  {
    number: "06",
    title: "Accuracy of Educational Content",
    icon: Info,
    content: (
      <>
        <p>
          We make reasonable efforts to provide accurate and relevant
          educational information. However, we do not guarantee that all
          course materials, examples, market information, or website
          content will always be complete, current, or error-free.
        </p>
        <p>
          Financial markets and regulations may change over time.
          Students are encouraged to independently verify important
          information before relying on it.
        </p>
      </>
    ),
  },
  {
    number: "07",
    title: "Student Responsibility",
    icon: Scale,
    content: (
      <>
        <p>
          Students are responsible for how they interpret and use the
          information provided through Vilaiyosai.
        </p>
        <p>
          Any financial, investment, or trading decision made using
          knowledge gained from our courses is solely the student's
          responsibility.
        </p>
        <p>
          To the extent permitted by applicable law, Vilaiyosai shall
          not be responsible for investment losses arising from
          independent decisions made by students based on educational
          content.
        </p>
      </>
    ),
  },
  {
    number: "08",
    title: "Third-Party Information and Links",
    icon: ExternalLink,
    content: (
      <>
        <p>
          Our website or courses may contain references, resources,
          or links to third-party websites and platforms.
        </p>
        <p>
          These are provided for educational convenience only.
          Vilaiyosai does not control or guarantee the accuracy,
          availability, or content of third-party websites.
        </p>
        <p>
          Visiting third-party websites is at your own discretion
          and subject to their respective terms and policies.
        </p>
      </>
    ),
  },
  {
    number: "09",
    title: "Changes to This Disclaimer",
    icon: FileText,
    content: (
      <>
        <p>
          Vilaiyosai reserves the right to update or modify this
          Disclaimer when necessary.
        </p>
        <p>
          Any changes will be published on this page with an updated
          revision date. Students and visitors are encouraged to review
          this page periodically.
        </p>
      </>
    ),
  },
];

function RouteComponent() {
  return (
    <main className="min-h-screen bg-[#FDFEED] text-[#001C3C]">

      {/* Hero Section - Light Background */}
      <section className="relative overflow-hidden bg-[#FDFEED] px-5 py-16 md:py-20">

        {/* Decorative Background Effects */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#2EC4CC]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-[#0056B3]/5 blur-3xl" />

        <div className="relative mx-auto max-w-5xl text-center animate-[fadeUp_0.7s_ease-out_both]">

          {/* Icon */}
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#2EC4CC]/40 bg-[#2EC4CC]/15 shadow-sm">
            <ShieldCheck className="h-8 w-8 text-[#007C89]" />
          </div>

          {/* Label */}
          <span className="mb-5 inline-block rounded-full border border-[#2EC4CC]/40 bg-[#D6F5F6] px-5 py-2 text-xs font-bold uppercase tracking-[0.2em] text-[#007C89]">
            Legal Information
          </span>

          {/* Heading */}
          <h1 className="mb-5 text-4xl font-extrabold tracking-tight text-[#001C3C] md:text-6xl">
            Website{" "}
            <span className="text-[#007C89]">Disclaimer</span>
          </h1>

          {/* Description */}
          <p className="mx-auto max-w-2xl text-base leading-8 text-[#4A5B6E] md:text-lg">
            Important information about our educational content,
            financial market learning resources, and your responsibilities
            as a student.
          </p>

          {/* Last Updated */}
          <p className="mt-6 text-sm font-medium text-[#4A5B6E]">
            Last Updated: November 26, 2026
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="px-5 py-12 md:py-16">
        <div className="mx-auto max-w-5xl">

          {/* Introduction */}
          <div className="mb-10 rounded-2xl border border-[#2EC4CC]/30 bg-white p-6 shadow-sm md:p-8 animate-[fadeUp_0.8s_ease-out_both]">

            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2EC4CC]/15">
                <Info className="h-5 w-5 text-[#007C89]" />
              </div>

              <h2 className="text-xl font-bold md:text-2xl">
                Important Notice
              </h2>
            </div>

            <p className="leading-8 text-gray-600">
              Welcome to Vilaiyosai. Please read this Disclaimer carefully
              before accessing our website, purchasing any course, or using
              our educational content.
            </p>

            <p className="mt-3 leading-8 text-gray-600">
              By accessing this website or purchasing our courses, you
              acknowledge that you have read and understood this Disclaimer.
            </p>
          </div>

          {/* SEBI Highlight */}
          <div className="mb-10 rounded-2xl border-l-4 border-amber-500 bg-amber-50 p-6 md:p-8">

            <div className="flex items-start gap-4">
              <AlertTriangle className="mt-1 h-6 w-6 shrink-0 text-amber-600" />

              <div>
                <h2 className="mb-2 text-lg font-bold text-[#001C3C]">
                  Financial Education Disclaimer
                </h2>

                <p className="leading-7 text-gray-700">
                  Vilaiyosai is not registered with SEBI as an Investment
                  Adviser. Our content is intended solely for educational
                  purposes and does not constitute personalized investment
                  advice or stock recommendations.
                </p>
              </div>
            </div>
          </div>

          {/* Disclaimer Sections */}
          <div className="space-y-5">

            {disclaimerSections.map((section, index) => {
              const Icon = section.icon;

              return (
                <article
                  key={section.number}
                  className="group rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#2EC4CC]/60 hover:shadow-lg md:p-8 animate-[fadeUp_0.7s_ease-out_both]"
                  style={{
                    animationDelay: `${index * 90}ms`,
                  }}
                >
                  <div className="flex items-start gap-4">

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#2EC4CC]/10 transition-colors duration-300 group-hover:bg-[#2EC4CC]/20">
                      <Icon className="h-6 w-6 text-[#007C89]" />
                    </div>

                    <div className="min-w-0 flex-1">

                      <div className="mb-2 text-xs font-bold tracking-widest text-[#007C89]">
                        SECTION {section.number}
                      </div>

                      <h2 className="mb-4 text-xl font-bold text-[#001C3C] md:text-2xl">
                        {section.title}
                      </h2>

                      <div className="space-y-4 text-sm leading-8 text-gray-600 md:text-base">
                        {section.content}
                      </div>

                    </div>
                  </div>
                </article>
              );
            })}

          </div>

          {/* Contact Section */}
          <section className="mt-10 overflow-hidden rounded-2xl border border-[#2EC4CC]/30 bg-white p-7 shadow-sm md:p-10">

            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">

              <div>
                <div className="mb-3 flex items-center gap-2 text-[#007C89]">
                  <Info className="h-5 w-5" />

                  <span className="text-xs font-bold uppercase tracking-widest">
                    Need Help?
                  </span>
                </div>

                <h2 className="mb-3 text-2xl font-bold text-[#001C3C] md:text-3xl">
                  Contact Us
                </h2>

                <p className="max-w-xl leading-7 text-[#4A5B6E]">
                  If you have any questions regarding this Disclaimer,
                  please contact the Vilaiyosai support team through
                  our Contact Us page.
                </p>
              </div>

              <Link
                to="/contact"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0056B3] px-6 py-3 font-bold text-white transition-all duration-300 hover:-translate-y-1 hover:bg-[#004494] hover:shadow-lg"
              >
                Contact Us
                <ArrowRight className="h-5 w-5" />
              </Link>

            </div>
          </section>

          {/* Final Acknowledgement */}
          <div className="mt-10 rounded-2xl border border-[#2EC4CC]/30 bg-white p-6 text-center shadow-sm md:p-8">

            <ShieldCheck className="mx-auto mb-4 h-9 w-9 text-[#007C89]" />

            <h2 className="mb-3 text-lg font-bold text-[#001C3C]">
              Your Acknowledgement
            </h2>

            <p className="text-sm leading-7 text-gray-600 md:text-base">
              By using this website or purchasing a course, you acknowledge
              that Vilaiyosai's educational content is not personalized
              investment advice or stock recommendations.
            </p>

          </div>

        </div>
      </section>
    </main>
  );
}
