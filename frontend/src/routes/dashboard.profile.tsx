import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "@/lib/toast";
import { PageHeader } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  confirmPasswordResetOtpRequest,
  requestPasswordResetOtpRequest,
  useAuth,
} from "@/lib/auth";
import { updateProfileRequest } from "@/lib/learning";

export const Route = createFileRoute("/dashboard/profile")({
  head: () => ({ meta: [{ title: "Profile — Vilaiyosai" }] }),
  component: ProfilePage,
});

const PHONE_MAX = 30;
const NAME_MAX = 150;
const CITY_MAX = 100;

type FieldErrors = Partial<Record<"full_name" | "phone" | "city", string>>;

function parseApiError(err: unknown): { fields: FieldErrors; general: string } {
  const fields: FieldErrors = {};
  let general = "Could not update profile.";
  if (!(err instanceof Error)) return { fields, general };

  try {
    const data = JSON.parse(err.message) as Record<string, unknown>;
    for (const [key, value] of Object.entries(data)) {
      const text = Array.isArray(value) ? value.join(" ") : String(value);
      if (key === "full_name" || key === "phone" || key === "city") {
        fields[key] = text;
      } else {
        general = text; // e.g. "detail"
      }
    }
    if (Object.keys(fields).length > 0) general = "";
  } catch {
    general = err.message || general; // not JSON, show as is
  }
  return { fields, general };
}

function getInitials(name: string, email?: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (email?.[0] ?? "?").toUpperCase();
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-xs text-destructive" role="alert">
      {message}
    </p>
  );
}

function ProfilePage() {
  const { user } = useAuth();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [saved, setSaved] = useState({ fullName: "", phone: "", city: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [pwOtpSent, setPwOtpSent] = useState(false);
  const [pwOtp, setPwOtp] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwSubmitting, setPwSubmitting] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (user && !initializedRef.current) {
      initializedRef.current = true;
      setFullName(user.full_name);
      setPhone(user.phone || "");
      setCity(user.city || "");
      setSaved({
        fullName: user.full_name,
        phone: user.phone || "",
        city: user.city || "",
      });
    }
  }, [user]);

  const isDirty =
    fullName.trim() !== saved.fullName.trim() ||
    phone.trim() !== saved.phone.trim() ||
    city.trim() !== saved.city.trim();

  const clearError = (field: keyof FieldErrors) => {
    if (errors[field]) setErrors((p) => ({ ...p, [field]: undefined }));
  };

  const handleReset = () => {
    setFullName(saved.fullName);
    setPhone(saved.phone);
    setCity(saved.city);
    setErrors({});
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    const trimmedCity = city.trim();

    // Check in the browser first so the user gets instant feedback
    const clientErrors: FieldErrors = {};
    if (trimmedName.length < 2) clientErrors.full_name = "Please enter your full name.";
    if (trimmedName.length > NAME_MAX)
      clientErrors.full_name = `Name can be at most ${NAME_MAX} characters.`;
    if (trimmedPhone.length > PHONE_MAX)
      clientErrors.phone = `Mobile number can be at most ${PHONE_MAX} characters. You have ${trimmedPhone.length}.`;
    else if (trimmedPhone && !/^[+\d][\d\s\-()]*$/.test(trimmedPhone))
      clientErrors.phone = "Use only digits, spaces, +, - and brackets.";
    if (trimmedCity.length > CITY_MAX)
      clientErrors.city = `City can be at most ${CITY_MAX} characters.`;
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSaving(true);
    try {
      await updateProfileRequest({
        full_name: trimmedName,
        phone: trimmedPhone,
        city: trimmedCity,
      });
      setFullName(trimmedName);
      setPhone(trimmedPhone);
      setCity(trimmedCity);
      setSaved({ fullName: trimmedName, phone: trimmedPhone, city: trimmedCity });
      toast.success("Profile updated.");
    } catch (err) {
      const { fields, general } = parseApiError(err);
      setErrors(fields);
      if (general) toast.error(general);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" description="Manage your personal details." />

      <div className="grid max-w-5xl gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="h-fit rounded-xl border border-border bg-card p-6 text-center shadow-soft">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-2xl font-bold text-primary">
            {getInitials(saved.fullName || fullName, user?.email)}
          </div>
          <h2 className="mt-4 truncate text-lg font-semibold">
            {saved.fullName || "Your name"}
          </h2>
          <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
          <dl className="mt-5 space-y-3 border-t border-border pt-4 text-left text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Mobile</dt>
              <dd className="truncate font-medium">{saved.phone || "Not added"}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">City</dt>
              <dd className="truncate font-medium">{saved.city || "Not added"}</dd>
            </div>
          </dl>
        </aside>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 rounded-xl border border-border bg-card p-6 shadow-soft"
        >
          <div>
            <h2 className="font-semibold">Personal details</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              This is the name and contact info we use for your account.
            </p>
          </div>

          <div>
            <Label className="mb-1.5 block">Email</Label>
            <Input value={user?.email ?? ""} disabled />
            <p className="mt-1 text-xs text-muted-foreground">
              Your email is your login, so it can't be changed here.
            </p>
          </div>

          <div>
            <Label className="mb-1.5 block">Full name</Label>
            <Input
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                clearError("full_name");
              }}
              maxLength={NAME_MAX}
              aria-invalid={!!errors.full_name}
              placeholder="Your full name"
              required
            />
            <FieldError message={errors.full_name} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block">Mobile number</Label>
              <Input
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearError("phone");
                }}
                maxLength={PHONE_MAX}
                aria-invalid={!!errors.phone}
                placeholder="+91 98765 43210"
              />
              <div className="mt-1 flex justify-between gap-3 text-xs">
                <span className="text-destructive" role="alert">
                  {errors.phone}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {phone.length}/{PHONE_MAX}
                </span>
              </div>
            </div>
            <div>
              <Label className="mb-1.5 block">City</Label>
              <Input
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  clearError("city");
                }}
                maxLength={CITY_MAX}
                aria-invalid={!!errors.city}
                placeholder="Chennai"
              />
              <FieldError message={errors.city} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Button type="submit" disabled={saving || !isDirty}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
            {isDirty && !saving && (
              <Button type="button" variant="ghost" onClick={handleReset}>
                Discard changes
              </Button>
            )}
            {!isDirty && (
              <span className="text-xs text-muted-foreground">No changes to save.</span>
            )}
          </div>
        </form>
      </div>

      <div className="max-w-xl rounded-xl border border-border bg-card p-6 shadow-soft">
        <h2 className="text-base font-semibold">Change Password</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Verify your email ({user?.email}) with a 6-digit OTP to set a new password.
        </p>

        {!pwOtpSent ? (
          <div className="mt-4">
            <Button
              type="button"
              variant="outline"
              disabled={pwSubmitting || !user?.email}
              onClick={async () => {
                if (!user?.email) return;
                setPwSubmitting(true);
                try {
                  await requestPasswordResetOtpRequest(user.email);
                  setPwOtpSent(true);
                  toast.success("OTP sent to your email.");
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Could not send OTP.");
                } finally {
                  setPwSubmitting(false);
                }
              }}
            >
              {pwSubmitting ? "Sending OTP..." : "Send OTP to Email"}
            </Button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div>
              <Label className="mb-1.5 block text-xs">6-digit OTP</Label>
              <Input
                value={pwOtp}
                onChange={(e) => setPwOtp(e.target.value)}
                placeholder="Enter OTP from email"
                maxLength={6}
              />
            </div>
            <div>
              <Label className="mb-1.5 block text-xs">New Password</Label>
              <Input
                type="password"
                value={pwNew}
                onChange={(e) => setPwNew(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                disabled={pwSubmitting}
                onClick={async () => {
                  if (!user?.email) return;
                  setPwSubmitting(true);
                  try {
                    await confirmPasswordResetOtpRequest({
                      email: user.email,
                      otp: pwOtp.trim(),
                      new_password: pwNew,
                    });
                    toast.success("Password updated successfully.");
                    setPwOtpSent(false);
                    setPwOtp("");
                    setPwNew("");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Failed to update password.");
                  } finally {
                    setPwSubmitting(false);
                  }
                }}
              >
                {pwSubmitting ? "Updating..." : "Update Password"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setPwOtpSent(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}