import { Link, useNavigate } from "@tanstack/react-router";
import {
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShoppingCart,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getDashboardPathForRole, useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

import { Logo } from "./Logo";

const nav = [
  { to: "/", label: "Home" },
  { to: "/courses", label: "Courses" },
  { to: "/courses/ai-agentic", label: "Flagship Course" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact" },
] as const;

const navLinkClass =
  "relative whitespace-nowrap py-2 font-sans text-sm font-medium text-[#001C3C] transition-colors duration-200 hover:text-[#0056B3] hover:after:absolute hover:after:inset-x-0 hover:after:-bottom-0.5 hover:after:h-0.5 hover:after:rounded-full hover:after:bg-[#2EC4CC]";

const activeNavClass =
  "data-[status=active]:text-[#001C3C] data-[status=active]:after:absolute data-[status=active]:after:inset-x-0 data-[status=active]:after:-bottom-0.5 data-[status=active]:after:h-0.5 data-[status=active]:after:rounded-full data-[status=active]:after:bg-[#2EC4CC]";

interface CartItem {
  id: string;
  title: string;
  price: number;
  quantity: number;
}

function getCartCount() {
  try {
    const cart: CartItem[] = JSON.parse(localStorage.getItem("learning-cart") || "[]");

    return cart.reduce((total, item) => total + (Number(item.quantity) || 1), 0);
  } catch {
    return 0;
  }
}

export function SiteHeader() {
  const navigate = useNavigate();
  const { user, hydrated, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  const dashboardTo = user ? getDashboardPathForRole(user.role) : "/dashboard";
  const dashboardLabel = user?.role === "admin" ? "Admin Panel" : "Dashboard";

  const handleLogout = () => {
    logout();
    setOpen(false);
    toast.success("Logged out");
    navigate({ to: "/login" });
  };

  useEffect(() => {
    const updateCartCount = () => {
      setCartCount(getCartCount());
    };

    // Initial cart count
    updateCartCount();

    // Listen for Add to Cart events
    window.addEventListener("cart-updated", updateCartCount);

    // Update when returning to this browser tab
    window.addEventListener("storage", updateCartCount);

    return () => {
      window.removeEventListener("cart-updated", updateCartCount);
      window.removeEventListener("storage", updateCartCount);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5EDF3] bg-white/95 backdrop-blur-md shadow-[0_2px_12px_rgba(0,28,60,0.06)]">
      <div className="container-page flex h-[72px] sm:h-[76px] items-center justify-between gap-2.5 sm:gap-4 xl:gap-5">
        {/* Brand Logo */}
        <div className="shrink-0">
          <Logo />
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden items-center gap-3.5 xl:flex 2xl:gap-6">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/" || item.to === "/courses" }}
              className={`${navLinkClass} ${activeNavClass}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Tablet & Desktop Actions Container */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Desktop Search Bar (Expandable on focus) */}
          <form
            action="/courses"
            method="get"
            className="group relative hidden md:flex h-11 w-[200px] lg:w-[240px] xl:w-[280px] 2xl:w-[340px] items-center rounded-full border border-[#DCE8EF] bg-[#F8FBFD] px-3.5 shadow-xs transition-all duration-300 hover:border-[#2EC4CC] hover:bg-white hover:shadow-sm focus-within:w-[260px] lg:focus-within:w-[300px] xl:focus-within:w-[340px] 2xl:focus-within:w-[400px] focus-within:border-[#2EC4CC] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#2EC4CC]/20 focus-within:shadow-[0_4px_16px_rgba(46,196,204,0.15)]"
          >
            <Search className="h-4 w-4 shrink-0 text-[#007C89] transition-transform duration-200 group-focus-within:scale-110 group-focus-within:text-[#0056B3]" />
            <input
              type="search"
              name="q"
              placeholder="Search courses, topics..."
              aria-label="Search courses"
              className="ml-2.5 min-w-0 w-full bg-transparent font-sans text-sm text-[#001C3C] outline-none placeholder:text-[#8295A5]"
            />
            <kbd className="pointer-events-none hidden rounded border border-[#DCE8EF] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#8295A5] shadow-2xs group-focus-within:hidden 2xl:inline-block">
              ↵
            </kbd>
          </form>

          {/* My Learning (Desktop only) */}
          <Button
            asChild
            variant="ghost"
            className="hidden whitespace-nowrap font-sans text-sm font-semibold text-[#001C3C] transition-colors hover:bg-[#D6F5F6] hover:text-[#0056B3] xl:inline-flex"
          >
            <Link to="/dashboard">My Learning</Link>
          </Button>

          {/* Shopping Cart Button (Always visible on mobile & desktop) */}
          <Link
            to="/cart"
            aria-label={`Shopping cart, ${cartCount} items`}
            className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#001C3C] transition-all duration-200 hover:bg-[#D6F5F6] hover:text-[#0056B3] hover:scale-105 active:scale-95"
          >
            <ShoppingCart className="h-5 w-5" />

            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#2EC4CC] px-1 text-[10px] font-bold text-[#001C3C] shadow-xs">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          </Link>

          {/* Desktop/Tablet Auth Button Pair */}
          <div className="hidden sm:flex items-center gap-2 pl-2 sm:pl-3">
            {hydrated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="flex items-center gap-2 rounded-full border border-[#DCE8EF] bg-[#F8FBFD] py-1 pl-1 pr-2.5 text-sm font-semibold text-[#001C3C] transition-all duration-200 hover:border-[#0056B3]/40 hover:bg-[#D6F5F6]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3]"
                  >
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-[#0056B3] text-[11px] font-bold text-white">
                      {user.initials ? user.initials : <User className="h-3.5 w-3.5" />}
                    </span>
                    <span className="hidden md:inline max-w-[100px] truncate">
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
                {/* Login - Outline Style */}
                <Button
                  asChild
                  variant="outline"
                  className="h-10 rounded-full border-2 border-[#0056B3] px-4 font-sans text-sm font-semibold text-[#0056B3] transition-all duration-200 hover:bg-[#0056B3] hover:text-white hover:shadow-xs active:bg-[#003A7D] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3]"
                >
                  <Link to="/login">
                    <LogIn className="mr-1.5 h-3.5 w-3.5" />
                    Login
                  </Link>
                </Button>

                {/* Sign Up - Solid CTA Style */}
                <Button
                  asChild
                  className="h-10 rounded-full bg-[#0056B3] px-4.5 font-sans text-sm font-semibold text-white shadow-[0_2px_10px_rgba(0,86,179,0.25)] transition-all duration-200 hover:bg-[#004494] hover:shadow-[0_4px_16px_rgba(0,86,179,0.35)] hover:-translate-y-0.5 active:bg-[#003A7D] active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0056B3]"
                >
                  <Link to="/login" search={{ tab: "signup" } as Record<string, string>}>
                    <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                    Sign Up
                  </Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Trigger */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild className="xl:hidden">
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
              className="flex w-full max-w-[340px] flex-col justify-between border-l border-[#E5EDF3] bg-white p-5 sm:p-6"
            >
              <SheetTitle className="sr-only">Navigation Menu</SheetTitle>

              {/* Top Section */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-[#E5EDF3] pb-4">
                  <Logo />
                </div>

                {/* Mobile Search Bar - High Contrast & Generous Touch Target */}
                <form
                  action="/courses"
                  method="get"
                  onSubmit={() => setOpen(false)}
                  className="relative flex h-12 w-full items-center rounded-2xl border-2 border-[#DCE8EF] bg-[#F8FBFD] px-4 shadow-2xs transition-all focus-within:border-[#2EC4CC] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#2EC4CC]/15"
                >
                  <Search className="h-4.5 w-4.5 shrink-0 text-[#007C89]" />
                  <input
                    type="search"
                    name="q"
                    placeholder="Search courses, topics..."
                    aria-label="Search courses"
                    className="ml-3 w-full min-w-0 bg-transparent font-sans text-sm text-[#001C3C] outline-none placeholder:text-[#8295A5]"
                  />
                </form>

                {/* Navigation Links with Comfortable Spacing */}
                <nav className="flex flex-col gap-1 pt-1">
                  {nav.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpen(false)}
                      activeOptions={{ exact: item.to === "/" || item.to === "/courses" }}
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

              {/* Bottom Actions Section (Auth & Account) */}
              <div className="mt-6 flex flex-col gap-3 border-t border-[#E5EDF3] pt-5">
                {/* Secondary Links: My Learning & Cart */}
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
                    <Link to="/cart" className="flex items-center justify-center">
                      <ShoppingCart className="mr-1.5 h-4 w-4" />
                      Cart ({cartCount})
                    </Link>
                  </Button>
                </div>

                {/* Mobile Auth Button Pair (Large, accessible, finger-friendly) */}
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
                      {/* Mobile Login Button */}
                      <Button
                        asChild
                        variant="outline"
                        onClick={() => setOpen(false)}
                        className="h-12 rounded-xl border-2 border-[#0056B3] font-sans text-sm font-bold text-[#0056B3] transition-colors hover:bg-[#0056B3] hover:text-white active:bg-[#003A7D]"
                      >
                        <Link to="/login">
                          <LogIn className="mr-1.5 h-4 w-4" />
                          Login
                        </Link>
                      </Button>

                      {/* Mobile Sign Up Button */}
                      <Button
                        asChild
                        onClick={() => setOpen(false)}
                        className="h-12 rounded-xl bg-[#0056B3] font-sans text-sm font-bold text-white shadow-md transition-colors hover:bg-[#004494] active:bg-[#003A7D]"
                      >
                        <Link to="/login" search={{ tab: "signup" } as Record<string, string>}>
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
