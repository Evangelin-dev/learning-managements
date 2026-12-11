import { createFileRoute, Link } from "@tanstack/react-router";
import { PlayCircle, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { PageHero } from "@/components/site/PageHero";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CourseItem } from "@/lib/admin";
import { API_BASE_URL } from "@/lib/auth";
import { COURSE, formatPrice } from "@/lib/data";
import { AddToCartButton } from "@/components/site/AddToCartButton";
import { cartItemFromApi, syncCartWithCourses } from "@/lib/cart";
import { createPageMeta } from "@/lib/seo";

export const Route = createFileRoute("/_site/courses/")({
  head: () => ({
    meta: createPageMeta(
      "ETF Courses Online for Indian Beginners | Vilaiyosai",
      "Explore Vilaiyosai's online ETF course for Indian beginners. Learn how index, gold, silver, bond and international ETFs work, in plain English.",
    ),
  }),
  component: CoursesCatalogPage,
});

function CoursesCatalogPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/courses/`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data: CourseItem[]) => {
        const list = Array.isArray(data) ? data : [];
        setCourses(list);
        // remove deleted / unpublished courses from the cart
        syncCartWithCourses(list as never);
      })
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = courses.filter((c) =>
    `${c.title} ${c.subtitle}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div>
      <PageHero
        eyebrow="ETF Investing for Beginners"
        title="Online ETF courses for beginners"
        subtitle="Explore Vilaiyosai's online ETF course for Indian beginners. Learn how index, gold, silver, bond and international ETFs work, in plain English."
      />

      <section className="container-page py-12">
        <div className="mb-8 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search courses..."
              className="pl-9"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading courses...</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No published courses found.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c) => (
              <article
                key={c.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-shadow hover:shadow-card"
              >
                <img
                  src={c.thumbnail_url || COURSE.image}
                  alt={`${c.title} course cover`}
                  className="aspect-video w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                    <PlayCircle className="h-4 w-4" />
                    <span>Prerecorded · {c.lessons.length} lessons</span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-foreground">{c.title}</h2>
                  {c.subtitle && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.subtitle}</p>
                  )}
                  <div className="mt-auto pt-5">
                    <div>
                      <span className="text-lg font-bold text-foreground">
                        {formatPrice(c.discount_price || c.price)}
                      </span>
                      {c.discount_price > 0 && c.price > c.discount_price && (
                        <span className="ml-2 text-xs text-muted-foreground line-through">
                          {formatPrice(c.price)}
                        </span>
                      )}
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Button asChild size="sm" className="rounded-full">
                        <Link
                          to={c.slug === "ai-agentic" ? "/courses/ai-agentic" : "/courses/$courseId"}
                          params={{ courseId: c.slug }}
                        >
                          View Course
                        </Link>
                      </Button>
                      <AddToCartButton
                        size="sm"
                        item={cartItemFromApi(c as never, c.thumbnail_url || COURSE.image)}
                      />
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
