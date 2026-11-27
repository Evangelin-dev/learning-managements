import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  imageClassName?: string;
  to?: string;
  showText?: boolean;
}

export function Logo({
  className,
  imageClassName,
  to = "/",
  showText = true,
}: LogoProps) {
  return (
    <Link
      to={to}
      className={cn(
        "group inline-flex items-center gap-2.5 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]",
        className
      )}
      aria-label="Vilaiyosai Home"
    >
      <img
        src="/logo.png"
        alt="Vilaiyosai Logo"
        className={cn(
          "h-10 w-10 sm:h-11 sm:w-11 rounded-xl object-contain shadow-sm border border-[#2EC4CC]/40 transition-transform duration-200 group-hover:scale-105",
          imageClassName
        )}
      />
      {showText && (
        <span className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-inherit">
          Vilaiyosai
        </span>
      )}
    </Link>
  );
}