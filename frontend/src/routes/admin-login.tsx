import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { adminLoginRequest, useAuth } from "@/lib/auth";
import { toast } from "@/lib/toast";

export const Route = createFileRoute("/admin-login")({
  head: () => ({
    meta: [
      { title: "Admin Login — Vilaiyosai" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const { user, hydrated } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (hydrated && user?.role === "admin") {
      navigate({ to: "/admin", replace: true });
    }
  }, [hydrated, user, navigate]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const session = await adminLoginRequest({
        email: email.trim(),
        password,
      });
      navigate({ to: "/admin", replace: true });
      toast.success(`Welcome back, ${session.user.full_name}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Admin login failed.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF5F8] p-3 sm:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-6xl overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_24px_70px_rgba(0,28,60,0.16)] lg:min-h-[680px] lg:grid-cols-[1.08fr_0.92fr]">
        <section className="relative hidden overflow-hidden bg-[#001C3C] p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -left-28 -top-28 h-80 w-80 rounded-full bg-[#2EC4CC]/20 blur-2xl" />
          <div className="absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-[#0056B3]/60 blur-3xl" />
          <div className="absolute right-10 top-16 h-24 w-24 rounded-full border border-white/10" />
          <div className="absolute bottom-32 right-28 h-10 w-10 rounded-full border border-[#2EC4CC]/30" />

          <div className="relative">
            <Logo
              className="text-white"
              imageClassName="h-11 w-11"
              textClassName="text-white"
            />
          </div>

          <div className="relative max-w-md">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#D6F5F6] backdrop-blur">
              <ShieldCheck className="h-4 w-4" />
              Secure Admin Portal
            </div>
            <h2 className="font-display text-5xl font-bold leading-[1.08] text-white">
              <span className="block text-white">Manage learning.</span>
              <span className="block text-white">Lead with control.</span>
            </h2>
            <p className="mt-5 max-w-sm text-base leading-7 text-white/70">
              Courses, users, payments and student support—all from one secure workspace.
            </p>
          </div>

          <p className="relative text-xs text-white/45">
            © {new Date().getFullYear()} Vilaiyosai Learning Platform
          </p>
        </section>

        <section className="flex min-h-[680px] items-center justify-center px-5 py-8 sm:px-10 lg:min-h-0">
          <div className="w-full max-w-sm">
            <div className="mb-8 lg:hidden">
              <Logo />
            </div>

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#001C3C] text-white shadow-[0_12px_30px_rgba(0,28,60,0.22)]">
              <LockKeyhole className="h-6 w-6" />
            </div>
            <p className="mt-7 text-xs font-bold uppercase tracking-[0.18em] text-[#007C89]">
              Administration
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#001C3C]">
              Welcome back
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#64748B]">
              Enter your administrator credentials to continue.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div>
                <Label className="mb-2 block text-sm font-semibold text-[#001C3C]">
                  Admin email
                </Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@example.com"
                  autoComplete="username"
                  className="h-12 rounded-xl border-[#CBD8E1] bg-[#FBFDFF] px-4 focus-visible:border-[#0056B3] focus-visible:ring-[#0056B3]/15"
                  required
                />
              </div>
              <div>
                <Label className="mb-2 block text-sm font-semibold text-[#001C3C]">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="h-12 rounded-xl border-[#CBD8E1] bg-[#FBFDFF] px-4 pr-12 focus-visible:border-[#0056B3] focus-visible:ring-[#0056B3]/15"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#64748B] transition hover:bg-[#EDF4F7] hover:text-[#001C3C]"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={submitting}
                className="h-12 w-full rounded-xl bg-[#0056B3] text-base font-bold shadow-[0_10px_24px_rgba(0,86,179,0.22)] hover:bg-[#004494]"
              >
                {submitting ? "Signing in..." : "Login to Admin"}
              </Button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#8295A5]">
              <ShieldCheck className="h-4 w-4 text-[#007C89]" />
              Protected administrator access
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
