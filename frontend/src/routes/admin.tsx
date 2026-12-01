import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  BookOpen,
  CreditCard,
  FileBarChart,
  FolderTree,
  LayoutDashboard,
  Settings,
  ShoppingCart,
  Users,
  Video,
} from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";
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
  { to: "/admin/courses", label: "Courses", icon: BookOpen },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/videos", label: "Video Management", icon: Video },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { to: "/admin/payments", label: "Payments & Refunds", icon: CreditCard },
  { to: "/admin/analytics", label: "Video Analytics", icon: BarChart3 },
  { to: "/admin/reports", label: "Reports", icon: FileBarChart },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

function AdminLayout() {
  const navigate = useNavigate();
  const { user, hydrated } = useAuth();

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      navigate({ to: "/login", replace: true });
      return;
    }
    if (user.role !== "admin") {
      toast.error("Admin access required.");
      navigate({ to: "/dashboard", replace: true });
      return;
    }
    void fetchMeRequest().then((fresh) => {
      if (!fresh) {
        navigate({ to: "/login", replace: true });
      } else if (fresh.role !== "admin") {
        toast.error("Admin access required.");
        navigate({ to: "/dashboard", replace: true });
      }
    });
  }, [hydrated, user, navigate]);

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
