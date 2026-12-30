import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import {
  BookOpen,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Mail,
  MessageCircle,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Users,
  Video,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { toast } from "@/lib/toast";
import { AppShell, type NavItem } from "@/components/dashboard/AppShell";
import { fetchMeRequest, useAuth } from "@/lib/auth";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Vilaiyosai" },
      { name: "description", content: "Manage courses, videos, users and orders." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});

const nav: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/courses", label: "Courses & Lessons", icon: BookOpen },
  { to: "/admin/videos", label: "Video Management", icon: Video },
  { to: "/admin/doubts", label: "Doubt Management", icon: MessageCircle },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { to: "/admin/disclaimers", label: "Disclaimer Acceptances", icon: ShieldCheck },
  { to: "/admin/payments", label: "Payments & Refunds", icon: CreditCard },
  { to: "/admin/access-keys", label: "Access Keys", icon: KeyRound },
  { to: "/admin/support", label: "Support Tickets", icon: LifeBuoy },
  { to: "/admin/contacts", label: "Contacts", icon: Mail },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

function AdminLayout() {
  const navigate = useNavigate();
  const { user, hydrated } = useAuth();
  const checkedRef = useRef(false);
  const userId = user?.id;
  const userRole = user?.role;

  useEffect(() => {
    if (!hydrated) return;
    if (!userId) {
      navigate({ to: "/admin-login", replace: true });
      return;
    }
    if (userRole !== "admin") {
      toast.error("Admin access required.");
      navigate({ to: "/dashboard", replace: true });
      return;
    }
    if (!checkedRef.current) {
      checkedRef.current = true;
      void fetchMeRequest().then((fresh) => {
        if (!fresh) {
          navigate({ to: "/admin-login", replace: true });
        } else if (fresh.role !== "admin") {
          toast.error("Admin access required.");
          navigate({ to: "/dashboard", replace: true });
        }
      });
    }
  }, [hydrated, userId, userRole, navigate]);

  if (!hydrated || !user || user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Checking admin access...
      </div>
    );
  }

  return (
    <AppShell
      nav={nav}
      groupLabel="Admin"
      user={{ name: user.full_name, email: user.email, initials: user.initials }}
      profileTo="/admin/settings"
    >
      <Outlet />
    </AppShell>
  );
}
