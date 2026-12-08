import { Link } from "@tanstack/react-router";
import { Clock, PlayCircle, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { type Course, formatPrice, getCategory, getInstructor, lessonCount } from "@/lib/data";
import { AddToCartButton } from "@/components/site/AddToCartButton";

export function CourseCard({ course }: { course: Course }) {
  const instructor = getInstructor(course.instructorId);
  const category = getCategory(course.categoryId);
  return (
    <Link
      to="/courses/ai-agentic"
      params={{ courseId: course.id }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all duration-300 ease-out hover:-translate-y-2.5 hover:scale-[1.03] hover:shadow-2xl hover:border-primary/50"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <img
          src={course.image}
          alt={course.title}
          loading="lazy"
          width={1024}
          height={640}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        />
        {course.isFree && <Badge variant="teal" className="absolute left-3 top-3">Free</Badge>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="secondary" className="transition-colors group-hover:bg-primary/10 group-hover:text-primary">
            {category?.name}
          </Badge>
          <span className="flex items-center gap-1 text-xs font-semibold text-foreground">
            <Star className="h-3.5 w-3.5 fill-warning text-warning" /> {course.rating}
          </span>
        </div>
        <h3 className="mt-3 line-clamp-2 text-lg font-semibold leading-snug transition-colors group-hover:text-primary">
          {course.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{course.subtitle}</p>
        <p className="mt-3 text-xs font-medium text-foreground/70">by {instructor?.name}</p>
        <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{course.durationHours} hrs</span>
          <span className="flex items-center gap-1"><PlayCircle className="h-3.5 w-3.5" />{lessonCount(course)} lessons</span>
        </div>
        <div className="mt-auto flex items-baseline gap-2 pt-4">
          <span className="text-lg font-bold text-primary">{formatPrice(course.isFree ? 0 : course.discountPrice ?? course.price)}</span>
          {!course.isFree && course.discountPrice && (
            <span className="text-sm text-muted-foreground line-through">{formatPrice(course.price)}</span>
          )}
        </div>
        {!course.isFree && (
          <AddToCartButton
            size="sm"
            className="mt-4 w-full"
            item={{
              id: course.id,
              title: course.title,
              subtitle: course.subtitle,
              price: course.discountPrice ?? course.price,
              originalPrice: course.discountPrice ? course.price : undefined,
              image: course.image,
              lessons: lessonCount(course),
            }}
          />
        )}
      </div>
    </Link>
  );
}