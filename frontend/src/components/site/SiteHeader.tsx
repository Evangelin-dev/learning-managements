import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  PlayCircle,
  Search,
  ShoppingCart,
  Sparkles,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { toast } from "@/lib/toast";

import type { CourseItem } from "@/lib/admin";
import { API_BASE_URL, getDashboardPathForRole, useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/data";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { Logo } from "./Logo";

const nav = [
  { to: "/", label: "Home" },
  { to: "/courses", label: "Courses" },
  { to: "/courses/ai-agentic", label: "Flagship" },
 
  { to: "/contact", label: "Contact" },
] as const;

const navLinkClass =
  "relative whitespace-nowrap py-2 font-sans text-xs font-medium text-[#001C3C] transition-colors duration-200 hover:text-[#0056B3] hover:after:absolute hover:after:inset-x-0 hover:after:-bottom-0.5 hover:after:h-0.5 hover:after:rounded-full hover:after:bg-[#2EC4CC] xl:text-sm";

const activeNavClass =
  "data-[status=active]:text-[#001C3C] data-[status=active]:after:absolute data-[status=active]:after:inset-x-0 data-[status=active]:after:-bottom-0.5 data-[status=active]:after:h-0.5 data-[status=active]:after:rounded-full data-[status=active]:after:bg-[#2EC4CC]";

/* -------------------------------------------------------------------------- */
/*  Course search                                                              */
/* -------------------------------------------------------------------------- */

const SEARCH_DEBOUNCE_MS = 250;
const MAX_VISIBLE_RESULTS = 6;
const COURSES_CACHE_MS = 60_000;

// The course list is shared by the desktop and mobile search boxes, and cached
// briefly, so opening the dropdown never hits the API on every keystroke.
let coursesCache: CourseItem[] | null = null;
let coursesCachedAt = 0;
let coursesRequest: Promise<CourseItem[]> | null = null;

function loadCourses(): Promise<CourseItem[]> {
  if (coursesCache && Date.now() - coursesCachedAt < COURSES_CACHE_MS) {
    return Promise.resolve(coursesCache);
  }
  if (!coursesRequest) {
    coursesRequest = fetch(`${API_BASE_URL}/api/courses/`)
      .then((r) => (r.ok ? r.json() : []))
      .then((list: unknown) => {
        const courses = Array.isArray(list) ? (list as CourseItem[]) : [];
        coursesCache = courses;
        coursesCachedAt = Date.now();
        return courses;
      })
      .catch(() => coursesCache ?? ([] as CourseItem[]))
      .finally(() => {
        coursesRequest = null;
      });
  }
  return coursesRequest;
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const i = text.toLowerCase().indexOf(query.toLowerCase());
  if (i === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-[#2EC4CC]/30 px-0.5 text-inherit">
        {text.slice(i, i + query.length)}
      </mark>
      {text.slice(i + query.length)}
    </>
  );
}

function CourseSearch({
  variant,
  onNavigate,
}: {
  variant: "desktop" | "mobile";
  onNavigate?: () => void;
}) {
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const [value, setValue] = useState("");
  const [debounced, setDebounced] = useState("");
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  // Debounce what the user types before filtering.
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value]);

  // Close the dropdown when clicking outside of it.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const hasQuery = debounced.length > 0;
  const isTyping = value.trim() !== debounced;

  const results = useMemo(() => {
    const q = debounced.toLowerCase();
    if (!q) return courses;
    return courses.filter((c) => `${c.title} ${c.subtitle ?? ""}`.toLowerCase().includes(q));
  }, [courses, debounced]);

  const visible = results.slice(0, MAX_VISIBLE_RESULTS);

  // Reset keyboard highlight whenever the list changes.
  useEffect(() => {
    setActiveIndex(-1);
  }, [debounced, open]);

  // Keep the highlighted row visible while arrowing through the list.
  useEffect(() => {
    if (activeIndex < 0) return;
    document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, listId]);

  const handleFocus = () => {
    setOpen(true);
    setLoading(true);
    loadCourses()
      .then(setCourses)
      .finally(() => setLoading(false));
  };

  const resetSearch = () => {
    setValue("");
    setDebounced("");
    setOpen(false);
  };

  const goToCourse = (course: CourseItem) => {
    resetSearch();
    inputRef.current?.blur();
    onNavigate?.();
    navigate({ to: "/courses/$courseId", params: { courseId: course.slug } });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = value.trim();
    setOpen(false);
    inputRef.current?.blur();
    onNavigate?.();
    navigate({ to: "/courses", search: { q: q || undefined } });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (visible.length === 0) return;
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => {
        if (e.key === "ArrowDown") return i + 1 >= visible.length ? 0 : i + 1;
        return i <= 0 ? visible.length - 1 : i - 1;
      });
      return;
    }
    if (e.key === "Enter" && open && activeIndex >= 0 && visible[activeIndex]) {
      e.preventDefault();
      goToCourse(visible[activeIndex]);
    }
  };

  const headerText = isTyping
    ? "Searching…"
    : hasQuery
      ? `${results.length} ${results.length === 1 ? "course" : "courses"} found`
      : "All courses";

  const formClass =
    variant === "desktop"
      ? "flex h-11 w-full min-w-0 items-center rounded-full border border-[#DCE8EF] bg-[#F8FBFD] px-3.5 transition-all hover:border-[#2EC4CC] hover:bg-white focus-within:border-[#0056B3] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0056B3]/10"
      : "relative flex h-12 w-full items-center rounded-2xl border-2 border-[#DCE8EF] bg-[#F8FBFD] px-4 shadow-2xs transition-all focus-within:border-[#2EC4CC] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#2EC4CC]/15";

  const panelClass =
    variant === "desktop"
      ? "absolute right-0 top-[calc(100%+8px)] z-50 w-[380px] max-w-[90vw] overflow-hidden rounded-2xl border border-[#DCE8EF] bg-white shadow-[0_12px_32px_rgba(0,28,60,0.14)]"
      : "mt-2 overflow-hidden rounded-2xl border border-[#DCE8EF] bg-white shadow-md";

  return (
    <div ref={rootRef} className="relative">
      <form onSubmit={handleSubmit} role="search" className={formClass}>
        <Search
          className={`shrink-0 text-[#007C89] ${variant === "desktop" ? "h-4 w-4" : "h-4.5 w-4.5"}`}
        />
        <input
          ref={inputRef}
          type="text"
          name="q"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          placeholder={variant === "desktop" ? "Search courses..." : "Search courses, topics..."}
          aria-label="Search courses"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          style={{ outline: "none", boxShadow: "none" }}
          className={`min-w-0 w-full appearance-none border-0 bg-transparent font-sans text-sm text-[#001C3C] shadow-none outline-none ring-0 placeholder:text-[#8295A5] focus:outline-none focus:ring-0 focus-visible:outline-none ${variant === "desktop" ? "ml-2.5" : "ml-3"}`}
        />
        {loading ? (
          <Loader2 className="ml-2 h-4 w-4 shrink-0 animate-spin text-[#007C89]" />
        ) : value ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              resetSearch();
              inputRef.current?.focus();
            }}
            className="ml-2 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[#4A5B6E] transition-colors hover:bg-[#D6F5F6] hover:text-[#0056B3]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </form>

      {open && (
        <div className={panelClass}>
          <div className="px-4 pb-1 pt-3 text-xs font-semibold text-[#4A5B6E]">{headerText}</div>

          {loading && courses.length === 0 ? (
            <div className="flex items-center gap-2 px-4 py-6 text-sm text-[#4A5B6E]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading courses…
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-6 text-sm text-[#4A5B6E]">
              {hasQuery ? (
                <>
                  No courses match “{debounced}”.{" "}
                  <Link
                    to="/courses"
                    onClick={() => {
                      resetSearch();
                      onNavigate?.();
                    }}
                    className="font-semibold text-[#0056B3] hover:underline"
                  >
                    Browse all courses
                  </Link>
                </>
              ) : (
                "No published courses yet."
              )}
            </div>
          ) : (
            <>
              <ul
                id={listId}
                role="listbox"
                aria-label="Course suggestions"
                className="max-h-72 overflow-y-auto p-1.5"
              >
                {visible.map((c, idx) => (
                  <li
                    key={c.id}
                    id={`${listId}-${idx}`}
                    role="option"
                    aria-selected={idx === activeIndex}
                  >
                    <Link
                      to="/courses/$courseId"
                      params={{ courseId: c.slug }}
                      tabIndex={-1}
                      onClick={() => {
                        resetSearch();
                        onNavigate?.();
                      }}
                      className={`flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-[#D6F5F6]/60 ${idx === activeIndex ? "bg-[#D6F5F6]/60" : ""}`}
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#D6F5F6] text-[#007C89]">
                        <PlayCircle className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-[#001C3C]">
                          <Highlight text={c.title} query={debounced} />
                        </span>
                        <span className="block truncate text-xs text-[#4A5B6E]">
                          {c.subtitle
                            ? c.subtitle
                            : `${c.lessons.length} ${c.lessons.length === 1 ? "lesson" : "lessons"}`}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-bold text-[#001C3C]">
                        {formatPrice(c.discount_price || c.price)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              <Link
                to="/courses"
                search={{ q: hasQuery ? debounced : undefined }}
                onClick={() => {
                  setOpen(false);
                  onNavigate?.();
                }}
                className="flex items-center justify-between border-t border-[#E5EDF3] bg-[#F8FBFD] px-4 py-3 text-sm font-semibold text-[#0056B3] transition-colors hover:bg-[#D6F5F6]/50"
              >
                <span>
                  {hasQuery
                    ? `See all ${results.length} ${results.length === 1 ? "result" : "results"}`
                    : `View all ${courses.length} ${courses.length === 1 ? "course" : "courses"}`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Header                                                                     */
/* -------------------------------------------------------------------------- */

export function SiteHeader() {
  const navigate = useNavigate();

  const { user, hydrated, logout } = useAuth();

  // Cart count comes from the shared Django API-backed cart state.
  const { count: cartCount } = useCart();

  const [open, setOpen] = useState(false);

  const dashboardTo = user
    ? getDashboardPathForRole(user.role)
    : "/dashboard";

  const dashboardLabel =
    user?.role === "admin" ? "Admin Panel" : "Dashboard";

  const handleLogout = () => {
    logout();
    setOpen(false);
    toast.success("Logged out");
    navigate({ to: "/login" });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5EDF3] bg-white/95 backdrop-blur-md shadow-[0_2px_12px_rgba(0,28,60,0.06)]">
      <div className="mx-auto flex h-[76px] w-full max-w-[1920px] items-center gap-3 px-4 sm:h-[82px] sm:gap-4 sm:px-6 lg:gap-2 lg:px-4 xl:gap-5 xl:px-8">

        {/* Brand Logo */}
        <div className="shrink-0">
          <Logo />
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden shrink-0 items-center gap-2 lg:flex xl:gap-2.5 2xl:gap-4">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{
                exact: item.to === "/" || item.to === "/courses",
              }}
              className={`${navLinkClass} ${activeNavClass}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Search */}
        <div className="hidden min-w-[120px] flex-1 lg:block xl:min-w-[180px]">
          <CourseSearch variant="desktop" />
        </div>

        {/* Tablet & Desktop Actions */}
        <div className="ml-auto flex items-center gap-2 sm:gap-3 lg:gap-2">
          {/* My Learning */}
          <Button
            asChild
            variant="ghost"
            className="hidden whitespace-nowrap font-sans text-sm font-semibold text-[#001C3C] transition-colors hover:bg-[#D6F5F6] hover:text-[#0056B3] lg:inline-flex lg:px-2 lg:text-xs xl:px-4 xl:text-sm"
          >
            <Link to="/dashboard">My Learning</Link>
          </Button>

          {/* Shopping Cart */}
          <Link
            to="/cart"
            aria-label={`Shopping cart, ${cartCount} items`}
            className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#001C3C] transition-all duration-200 hover:scale-105 hover:bg-[#D6F5F6] hover:text-[#0056B3] active:scale-95"
          >
            <ShoppingCart className="h-5 w-5" />

            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#2EC4CC] px-1 text-[10px] font-bold text-[#001C3C] shadow-xs">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          </Link>

          {/* Desktop / Tablet Authentication */}
          <div className="hidden items-center gap-2 pl-2 sm:flex sm:pl-3 lg:gap-1 lg:pl-1 xl:gap-2 xl:pl-2">
            {hydrated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="flex items-center gap-2 rounded-full border border-[#DCE8EF] bg-[#F8FBFD] py-1 pl-1 pr-2.5 text-sm font-semibold text-[#001C3C] transition-all duration-200 hover:border-[#0056B3]/40 hover:bg-[#D6F5F6]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3]"
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-[#0056B3] text-[11px] font-bold text-white">
                      {user.initials ? (
                        user.initials
                      ) : (
                        <User className="h-3.5 w-3.5" />
                      )}
                    </span>

                    <span className="hidden max-w-[100px] truncate md:inline">
                      {user.full_name.split(" ")[0]}
                    </span>

                    <ChevronDown className="h-3.5 w-3.5 text-[#4A5B6E]" />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <span className="block text-sm font-semibold text-[#001C3C]">
                      {user.full_name}
                    </span>

                    <span className="block text-xs font-normal text-muted-foreground">
                      {user.email}
                    </span>
                  </DropdownMenuLabel>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem asChild>
                    <Link to={dashboardTo} className="cursor-pointer">
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      {dashboardLabel}
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button
                  asChild
                  variant="outline"
                  className="h-10 rounded-lg border-2 border-[#0056B3] px-4 font-sans text-sm font-semibold text-[#0056B3] transition-all duration-200 hover:bg-[#0056B3] hover:text-white hover:shadow-xs active:scale-[0.98] active:bg-[#003A7D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3] lg:px-2 lg:text-xs xl:px-4 xl:text-sm"
                >
                  <Link to="/login">
                    <LogIn className="mr-1.5 h-3.5 w-3.5" />
                    Login
                  </Link>
                </Button>

                <Button
                  asChild
                  className="h-10 rounded-lg bg-[#0056B3] px-4.5 font-sans text-sm font-semibold text-white shadow-[0_2px_10px_rgba(0,86,179,0.25)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#004494] hover:shadow-[0_4px_16px_rgba(0,86,179,0.35)] active:translate-y-0 active:scale-[0.98] active:bg-[#003A7D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3] lg:px-2 lg:text-xs xl:px-4.5 xl:text-sm"
                >
                  <Link
                    to="/login"
                    search={{ tab: "signup" } as Record<string, string>}
                  >
                    <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                    Sign Up
                  </Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild className="lg:hidden">
              <Button
                variant="outline"
                size="icon"
                aria-label="Open menu"
                className="h-10 w-10 border-[#D6F5F6] text-[#001C3C] transition-colors hover:border-[#0056B3] hover:bg-[#D6F5F6] hover:text-[#0056B3]"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>

            <SheetContent
              side="right"
              className="flex w-full max-w-[340px] flex-col justify-between overflow-y-auto border-l border-[#E5EDF3] bg-white p-5 sm:p-6"
            >
              <SheetTitle className="sr-only">
                Navigation Menu
              </SheetTitle>

              {/* Mobile Top Section */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-[#E5EDF3] pb-4">
                  <Logo />
                </div>

                {/* Mobile Search */}
                <CourseSearch variant="mobile" onNavigate={() => setOpen(false)} />

                {/* Mobile Navigation */}
                <nav className="flex flex-col gap-1 pt-1">
                  {nav.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpen(false)}
                      activeOptions={{
                        exact: item.to === "/" || item.to === "/courses",
                      }}
                      className="flex items-center justify-between rounded-xl px-3.5 py-3 font-sans text-base font-semibold text-[#001C3C] transition-colors hover:bg-[#D6F5F6] hover:text-[#0056B3] data-[status=active]:border-l-4 data-[status=active]:border-[#2EC4CC] data-[status=active]:bg-[#D6F5F6]/70 data-[status=active]:text-[#0056B3]"
                    >
                      <span>{item.label}</span>

                      {item.to === "/courses/ai-agentic" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#2EC4CC]/25 px-2 py-0.5 text-[11px] font-bold text-[#007C89]">
                          <Sparkles className="h-3 w-3" />
                          New
                        </span>
                      )}
                    </Link>
                  ))}
                </nav>
              </div>

              {/* Mobile Bottom Actions */}
              <div className="mt-6 flex flex-col gap-3 border-t border-[#E5EDF3] pt-5">

                {/* My Learning & Cart */}
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    asChild
                    variant="outline"
                    onClick={() => setOpen(false)}
                    className="h-11 rounded-xl border border-[#DCE8EF] font-sans text-xs font-semibold text-[#001C3C] hover:bg-[#D6F5F6] hover:text-[#0056B3]"
                  >
                    <Link to="/dashboard">My Learning</Link>
                  </Button>

                  <Button
                    asChild
                    variant="outline"
                    onClick={() => setOpen(false)}
                    className="h-11 rounded-xl border border-[#DCE8EF] font-sans text-xs font-semibold text-[#001C3C] hover:bg-[#D6F5F6] hover:text-[#0056B3]"
                  >
                    <Link
                      to="/cart"
                      className="flex items-center justify-center"
                    >
                      <ShoppingCart className="mr-1.5 h-4 w-4" />
                      Cart ({cartCount})
                    </Link>
                  </Button>
                </div>

                {/* Mobile Authentication */}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {hydrated && user ? (
                    <>
                      <Button
                        asChild
                        variant="outline"
                        onClick={() => setOpen(false)}
                        className="h-12 rounded-xl border-2 border-[#0056B3] font-sans text-sm font-bold text-[#0056B3] transition-colors hover:bg-[#0056B3] hover:text-white"
                      >
                        <Link to={dashboardTo}>
                          <LayoutDashboard className="mr-1.5 h-4 w-4" />
                          {dashboardLabel}
                        </Link>
                      </Button>

                      <Button
                        type="button"
                        onClick={handleLogout}
                        className="h-12 rounded-xl bg-[#0056B3] font-sans text-sm font-bold text-white shadow-md transition-colors hover:bg-[#004494]"
                      >
                        <LogOut className="mr-1.5 h-4 w-4" />
                        Logout
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        asChild
                        variant="outline"
                        onClick={() => setOpen(false)}
                        className="h-12 rounded-xl border-2 border-[#0056B3] font-sans text-sm font-bold text-[#0056B3] transition-colors hover:bg-[#0056B3] hover:text-white"
                      >
                        <Link to="/login">
                          <LogIn className="mr-1.5 h-4 w-4" />
                          Login
                        </Link>
                      </Button>

                      <Button
                        asChild
                        onClick={() => setOpen(false)}
                        className="h-12 rounded-xl bg-[#0056B3] font-sans text-sm font-bold text-white shadow-md transition-colors hover:bg-[#004494] active:bg-[#003A7D]"
                      >
                        <Link
                          to="/login"
                          search={{ tab: "signup" } as Record<string, string>}
                        >
                          <UserPlus className="mr-1.5 h-4 w-4" />
                          Sign Up
                        </Link>
                      </Button>
                    </>
                  )}
                </div>

                <p className="text-center font-sans text-[11px] text-[#4A5B6E]/80">
                  Pre-recorded courses with lifetime access.
                </p>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}