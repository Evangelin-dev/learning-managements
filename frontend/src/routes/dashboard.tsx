import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import {
  BookOpen,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  MessageCircle,
  PlayCircle,
  User,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { AppShell, type NavItem } from "@/components/dashboard/AppShell";
import { fetchMeRequest, useAuth } from "@/lib/auth";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "My Dashboard — Vilaiyosai" },
      { name: "description", content: "Your courses, progress and payments." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StudentLayout,
});

const nav: NavItem[] = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/dashboard/courses", label: "My Courses", icon: BookOpen },
  { to: "/dashboard/learning", label: "My Learning", icon: PlayCircle },
  { to: "/dashboard/payments", label: "Payment History", icon: CreditCard },
  { to: "/dashboard/profile", label: "Profile", icon: User },
  { to: "/dashboard/support", label: "Support", icon: LifeBuoy },
];

function StudentLayout() {
  const navigate = useNavigate();
  const { user, hydrated } = useAuth();
  const checkedRef = useRef(false);
  const userId = user?.id;

  useEffect(() => {
    if (!hydrated) return;
    if (!userId) {
      navigate({ to: "/login", replace: true });
      return;
    }
    if (user?.role === "admin") {
      navigate({ to: "/admin", replace: true });
      return;
    }
    if (!checkedRef.current) {
      checkedRef.current = true;
      void fetchMeRequest().then((fresh) => {
        if (!fresh) navigate({ to: "/login", replace: true });
      });
    }
  }, [hydrated, userId, navigate]);

  if (!hydrated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Checking session...
      </div>
    );
  }

  return (
    <AppShell
      nav={nav}
      groupLabel="Learning"
      user={{ name: user.full_name, email: user.email, initials: user.initials }}
      profileTo="/dashboard/profile"
    >
      <Outlet />
    </AppShell>
  );
}
