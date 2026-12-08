import { COURSE, faqs } from "@/lib/data";

export const SITE_ORIGIN = "https://[YOUR-DOMAIN]";

export function absoluteUrl(path: string) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_ORIGIN}${normalizedPath}`;
}

export function createPageMeta(title: string, description: string) {
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
  ];
}

function createBreadcrumbSchema(pathname: string) {
  const labels: Record<string, string> = {
    courses: "Courses",
    "ai-agentic": "ETF Investing",
    contact: "Contact",
    faq: "FAQs",
    about: "About",
    instructors: "Instructors",
    "refund-policy": "Refund Policy",
    terms: "Terms",
    privacy: "Privacy",
    disclaimer: "Disclaimer",
  };
  const segments = pathname.split("/").filter(Boolean);
  const crumbs = [{ name: "Home", path: "/" }];
  let currentPath = "";

  for (const segment of segments) {
    currentPath += `/${segment}`;
    const name =
      labels[segment] ??
      segment.replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
    crumbs.push({ name, path: currentPath });
  }

  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

function createStructuredData(pathname: string) {
  const organization = {
    "@type": "Organization",
    name: "Vilaiyosai",
    url: SITE_ORIGIN,
    logo: absoluteUrl("/favicon.png"),
  };
  const graph: Record<string, unknown>[] = [
    organization,
    createBreadcrumbSchema(pathname),
  ];

  if (pathname === "/courses/ai-agentic") {
    graph.push({
      "@type": "Course",
      name: "ETF Investing",
      description:
        "Learn what an ETF is, how it tracks an index like Nifty 50, and how it differs from a mutual fund. Taught in simple English.",
      provider: {
        "@type": "Organization",
        name: "Vilaiyosai",
        url: SITE_ORIGIN,
      },
      educationalLevel: "Beginner",
      inLanguage: "en",
      teaches: [
        "What an Exchange Traded Fund is",
        "How index ETFs track indexes such as Nifty 50",
        "ETF diversification, expense ratios, tracking error and market risk",
        "Differences between ETFs and mutual funds",
      ],
    });
  }

  if (["/", "/courses/ai-agentic", "/contact", "/faq"].includes(pathname)) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.a,
        },
      })),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function createRootSeoMeta(pathname: string) {
  const title = "ETF Investing Course in India (Simple English) | Vilaiyosai";
  const description =
    "Learn ETF investing in simple English. Understand Nifty 50 ETFs, gold ETFs and diversification with Vilaiyosai's beginner course for India.";

  return [
    { title },
    { name: "description", content: description },
    { name: "robots", content: "index, follow, max-image-preview:large" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "Vilaiyosai" },
    { property: "og:locale", content: "en_IN" },
    { property: "og:url", content: absoluteUrl(pathname) },
    { property: "og:image", content: absoluteUrl(COURSE.image) },
    { property: "og:image:alt", content: "Vilaiyosai ETF Investing course" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: absoluteUrl(COURSE.image) },
    { "script:ld+json": createStructuredData(pathname) },
  ];
}

export function canonicalUrl(pathname: string) {
  return absoluteUrl(pathname || "/");
}
