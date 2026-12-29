import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck, RotateCw } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Logo } from "@/components/site/Logo";
import {
  confirmPasswordResetOtpRequest,
  getDashboardPathForRole,
  requestPasswordResetOtpRequest,
  requestLoginOtpRequest,
  requestSignupOtpRequest,
  useAuth,
  verifyLoginOtpRequest,
  verifySignupOtpRequest,
} from "@/lib/auth";
import { images } from "@/lib/data";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login & Sign Up — Vilaiyosai" },
      { name: "description", content: "Sign in or create an account to access your courses." },
      { property: "og:title", content: "Login & Sign Up — Vilaiyosai" },
      { property: "og:description", content: "Sign in to access your courses." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { user, hydrated } = useAuth();

  const [tab, setTab] = useState("login");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginOtpSent, setLoginOtpSent] = useState(false);
  const [loginOtp, setLoginOtp] = useState("");

  const [signupName, setSignupName] = useState("");
  const [signupPhone, setSignupPhone] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resetOtp, setResetOtp] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && user) {
      navigate({ to: getDashboardPathForRole(user.role), replace: true });
    }
  }, [hydrated, user, navigate]);

  useEffect(() => {
    const handleUrlChange = () => {
      if (typeof window !== "undefined") {
        const param = new URLSearchParams(window.location.search).get("tab");
        if (param === "signup") setTab("signup");
        else if (param === "login") setTab("login");
      }
    };
    handleUrlChange();
    window.addEventListener("popstate", handleUrlChange);
    return () => window.removeEventListener("popstate", handleUrlChange);
  }, []);

  const handleTabChange = (value: string) => {
    setTab(value);
    setErrorMsg(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", value);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const handleLogin = async (e?: FormEvent) => {
    e?.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await requestLoginOtpRequest(loginEmail.trim());
      setLoginOtpSent(true);
      setLoginOtp("");
      toast.success("Login OTP sent to your email.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Login failed.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyLoginOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const session = await verifyLoginOtpRequest({
        email: loginEmail.trim(),
        otp: loginOtp.trim(),
      });
      navigate({ to: getDashboardPathForRole(session.user.role), replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Login OTP verification failed.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await requestSignupOtpRequest({
        full_name: signupName.trim(),
        email: signupEmail.trim(),
        phone: signupPhone.trim(),
        password: signupPassword,
      });
      setOtpSent(true);
      setOtpCode("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send OTP.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const session = await verifySignupOtpRequest({
        email: signupEmail.trim(),
        otp: otpCode.trim(),
      });
      navigate({ to: getDashboardPathForRole(session.user.role), replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "OTP verification failed.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await requestSignupOtpRequest({
        full_name: signupName.trim(),
        email: signupEmail.trim(),
        phone: signupPhone.trim(),
        password: signupPassword,
      });
      setOtpCode("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not resend OTP.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-bold text-[#001C3C]">
            {tab === "login"
              ? "Welcome back"
              : otpSent
                ? "Verify your email"
                : "Create your account"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {tab === "login"
              ? loginOtpSent
                ? `Enter the 6-digit OTP sent to ${loginEmail.trim()}.`
                : "Sign in securely with a one-time code sent to your email."
              : otpSent
                ? `Enter the 6-digit OTP sent to ${signupEmail.trim()}.`
                : "Sign up as a student to start learning."}
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              {errorMsg}
            </div>
          )}

          <Tabs value={tab} onValueChange={handleTabChange} className="mt-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="signup">Sign up</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              {!loginOtpSent ? (
                <form onSubmit={handleLogin} className="mt-4 space-y-4">
                  <div>
                    <Label className="mb-1.5 block text-[#001C3C]">Email</Label>
                    <Input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="name@example.com"
                      autoComplete="email"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#0056B3] hover:bg-[#004494]"
                    size="lg"
                  >
                    {submitting ? "Sending OTP..." : "Send Login OTP"}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyLoginOtp} className="mt-4 space-y-4">
                  <div className="rounded-xl border border-[#2EC4CC] bg-gradient-to-b from-[#F8FBFD] to-[#D6F5F6]/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0056B3]">
                      <MailCheck className="h-4 w-4 text-[#2EC4CC]" />
                      <span>6-Digit Login OTP</span>
                    </div>
                    <Input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={loginOtp}
                      onChange={(e) => setLoginOtp(e.target.value.replace(/\D/g, ""))}
                      placeholder="000000"
                      className="mt-3 h-12 border-2 border-[#2EC4CC] bg-white text-center font-mono text-2xl font-bold tracking-[0.45em] text-[#001C3C] focus-visible:ring-[#0056B3]"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={submitting || loginOtp.length !== 6}
                    className="w-full bg-[#0056B3] hover:bg-[#004494]"
                    size="lg"
                  >
                    {submitting ? "Verifying..." : "Verify & Login"}
                  </Button>
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setLoginOtpSent(false);
                        setLoginOtp("");
                        setErrorMsg(null);
                      }}
                      className="font-medium text-[#4A5B6E] hover:text-[#001C3C] hover:underline"
                    >
                      Change email
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleLogin}
                      className="inline-flex items-center gap-1 font-semibold text-[#0056B3] hover:underline"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      Resend OTP
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-4 border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setResetOpen((v) => !v);
                    if (!resetEmail && loginEmail) setResetEmail(loginEmail);
                  }}
                  className="text-xs font-medium text-[#0056B3] hover:underline"
                >
                  {resetOpen ? "Hide password reset" : "Forgot or change password?"}
                </button>

                {resetOpen && (
                  <div className="mt-3 space-y-3 rounded-lg border border-border bg-muted/30 p-3.5">
                    {!resetOtpSent ? (
                      <div className="space-y-2.5">
                        <Label className="block text-xs text-[#001C3C]">
                          Account Email
                        </Label>
                        <Input
                          type="email"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="you@example.com"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={resetSubmitting || !resetEmail.trim()}
                          onClick={async () => {
                            setResetSubmitting(true);
                            try {
                              await requestPasswordResetOtpRequest(resetEmail.trim());
                              setResetOtpSent(true);
                              toast.success("OTP sent to your email.");
                            } catch (err) {
                              toast.error(
                                err instanceof Error ? err.message : "Could not send OTP.",
                              );
                            } finally {
                              setResetSubmitting(false);
                            }
                          }}
                        >
                          {resetSubmitting ? "Sending..." : "Send OTP"}
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <p className="text-xs text-muted-foreground">
                          Enter the 6-digit OTP sent to <strong>{resetEmail}</strong>
                        </p>
                        <Input
                          value={resetOtp}
                          onChange={(e) => setResetOtp(e.target.value)}
                          placeholder="6-digit OTP"
                          maxLength={6}
                        />
                        <Input
                          type="password"
                          value={resetPassword}
                          onChange={(e) => setResetPassword(e.target.value)}
                          placeholder="New password (min 8 chars)"
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            disabled={resetSubmitting}
                            onClick={async () => {
                              setResetSubmitting(true);
                              try {
                                await confirmPasswordResetOtpRequest({
                                  email: resetEmail.trim(),
                                  otp: resetOtp.trim(),
                                  new_password: resetPassword,
                                });
                                toast.success("Password updated! You can now log in.");
                                setResetOpen(false);
                                setResetOtpSent(false);
                                setResetOtp("");
                                setResetPassword("");
                                setLoginEmail(resetEmail.trim());
                              } catch (err) {
                                toast.error(
                                  err instanceof Error ? err.message : "Failed to update password.",
                                );
                              } finally {
                                setResetSubmitting(false);
                              }
                            }}
                          >
                            {resetSubmitting ? "Updating..." : "Update Password"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setResetOtpSent(false)}
                          >
                            Back
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </TabsContent>
            <TabsContent value="signup">
              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="mt-4 space-y-4">
                  <div>
                    <Label className="mb-1.5 block text-[#001C3C]">Full name</Label>
                    <Input
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      placeholder="Your full name"
                      autoComplete="name"
                      required
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-[#001C3C]">Mobile number</Label>
                    <Input
                      type="tel"
                      value={signupPhone}
                      onChange={(e) => setSignupPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      autoComplete="tel"
                      required
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-[#001C3C]">Email</Label>
                    <Input
                      type="email"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="name@example.com"
                      autoComplete="email"
                      required
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-[#001C3C]">Password</Label>
                    <Input
                      type="password"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                      minLength={6}
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#0056B3] hover:bg-[#004494]"
                    size="lg"
                  >
                    {submitting ? "Sending OTP..." : "Send OTP"}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="mt-4 space-y-4">
                  <div className="rounded-xl border border-[#2EC4CC] bg-gradient-to-b from-[#F8FBFD] to-[#D6F5F6]/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0056B3]">
                      <MailCheck className="h-4 w-4 text-[#2EC4CC]" />
                      <span>6-Digit Email OTP</span>
                    </div>
                    <Input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="000000"
                      className="mt-3 h-12 border-2 border-[#2EC4CC] bg-white text-center font-mono text-2xl font-bold tracking-[0.45em] text-[#001C3C] focus-visible:ring-[#0056B3]"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={submitting || otpCode.length !== 6}
                    className="w-full bg-[#0056B3] hover:bg-[#004494]"
                    size="lg"
                  >
                    {submitting ? "Verifying..." : "Verify & Create Account"}
                  </Button>
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setOtpSent(false);
                        setOtpCode("");
                        setErrorMsg(null);
                      }}
                      className="font-medium text-[#4A5B6E] hover:text-[#001C3C] hover:underline"
                    >
                      Edit details
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleResendOtp}
                      className="inline-flex items-center gap-1 font-semibold text-[#0056B3] hover:underline"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      Resend OTP
                    </button>
                  </div>
                </form>
              )}
            </TabsContent>
          </Tabs>

          <Link
            to="/"
            className="mt-6 text-center text-sm font-medium text-[#0056B3] hover:underline"
          >
            ← Back to website
          </Link>
        </div>
      </div>
      <div className="relative hidden lg:block">
        <img
          src={images.heroLearner}
          alt=""
          width={1024}
          height={1152}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#001C3C]/85 via-[#001C3C]/20 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-[#FDFEED]">
          <p className="font-script text-3xl text-[#2EC4CC]">Start today</p>
          <p className="mt-2 font-display text-3xl font-semibold leading-tight">
            Learn new skills with expert-led video courses.
          </p>
        </div>
      </div>
    </div>
  );
}
