import { useCallback, useEffect, useState } from "react";

export type UserRole = "student" | "admin";
export type UserStatus = "active" | "inactive";

export type AuthUser = {
  id: number;
  email: string;
  full_name: string;
  initials: string;
  phone: string;
  city: string;
  role: UserRole;
  status: UserStatus;
  date_joined: string;
};

export type AuthTokens = {
  access: string;
  refresh: string;
};

export type AuthSession = {
  user: AuthUser;
  tokens: AuthTokens;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type RegisterPayload = {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
  city?: string;
};

export type RequestOtpPayload = {
  full_name: string;
  email: string;
  phone: string;
  password: string;
};

export type VerifyOtpPayload = {
  email: string;
  otp: string;
};

const STORAGE_KEY = "vilaiyosai-auth";
const AUTH_EVENT = "auth-updated";

export const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(
  /\/+$/,
  "",
);

function notifyAuthChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_EVENT));
  }
}

export function getStoredSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.user || !parsed?.tokens?.access) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  notifyAuthChanged();
}

export function clearSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  notifyAuthChanged();
}

function extractApiError(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const record = data as Record<string, unknown>;

  if (typeof record.detail === "string" && record.detail.trim()) {
    return record.detail;
  }
  if (Array.isArray(record.non_field_errors) && typeof record.non_field_errors[0] === "string") {
    return record.non_field_errors[0];
  }

  for (const [field, value] of Object.entries(record)) {
    if (Array.isArray(value) && typeof value[0] === "string") {
      return field === "non_field_errors" ? value[0] : `${field}: ${value[0]}`;
    }
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }
  return fallback;
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function loginRequest(payload: LoginPayload): Promise<AuthSession> {
  const res = await fetch(`${API_BASE_URL}/api/users/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, "Invalid email or password."));
  }
  const session = data as AuthSession;
  saveSession(session);
  return session;
}

export async function adminLoginRequest(payload: LoginPayload): Promise<AuthSession> {
  const res = await fetch(`${API_BASE_URL}/api/users/admin/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, "Invalid admin email or password."));
  }
  const session = data as AuthSession;
  saveSession(session);
  return session;
}

export async function registerRequest(payload: RegisterPayload): Promise<AuthSession> {
  const res = await fetch(`${API_BASE_URL}/api/users/register/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, "Could not create your account."));
  }
  const session = data as AuthSession;
  saveSession(session);
  return session;
}

export async function requestSignupOtpRequest(
  payload: RequestOtpPayload,
): Promise<{ detail: string; email: string; expires_in_minutes: number }> {
  const res = await fetch(`${API_BASE_URL}/api/users/register/request-otp/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, "Could not send verification OTP."));
  }
  return data as { detail: string; email: string; expires_in_minutes: number };
}

export async function verifySignupOtpRequest(payload: VerifyOtpPayload): Promise<AuthSession> {
  const res = await fetch(`${API_BASE_URL}/api/users/register/verify-otp/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, "OTP verification failed."));
  }
  const session = data as AuthSession;
  saveSession(session);
  return session;
}

export async function requestLoginOtpRequest(
  email: string,
): Promise<{ detail: string; email: string; expires_in_minutes: number }> {
  const res = await fetch(`${API_BASE_URL}/api/users/login/request-otp/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, "Could not send login OTP."));
  }
  return data as { detail: string; email: string; expires_in_minutes: number };
}

export async function verifyLoginOtpRequest(payload: VerifyOtpPayload): Promise<AuthSession> {
  const res = await fetch(`${API_BASE_URL}/api/users/login/verify-otp/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, "Login OTP verification failed."));
  }
  const session = data as AuthSession;
  saveSession(session);
  return session;
}

export async function requestPasswordResetOtpRequest(
  email: string,
): Promise<{ detail: string; email: string; expires_in_minutes: number }> {
  const res = await fetch(`${API_BASE_URL}/api/users/password-reset/request-otp/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, "Could not send password reset OTP."));
  }
  return data as { detail: string; email: string; expires_in_minutes: number };
}

export async function confirmPasswordResetOtpRequest(payload: {
  email: string;
  otp: string;
  new_password: string;
}): Promise<{ detail: string }> {
  const res = await fetch(`${API_BASE_URL}/api/users/password-reset/confirm/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(extractApiError(data, "Could not update password."));
  }
  return data as { detail: string };
}

export async function refreshAccessToken(refreshToken: string): Promise<string | null> {
  const res = await fetch(`${API_BASE_URL}/api/users/token/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: refreshToken }),
  });
  if (!res.ok) return null;
  const data = (await parseJsonSafe(res)) as { access?: string } | null;
  return data?.access ?? null;
}

export async function fetchMeRequest(): Promise<AuthUser | null> {
  const session = getStoredSession();
  if (!session) return null;

  let accessToken = session.tokens.access;
  let res = await fetch(`${API_BASE_URL}/api/users/me/`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 401 && session.tokens.refresh) {
    const nextAccess = await refreshAccessToken(session.tokens.refresh);
    if (!nextAccess) {
      clearSession();
      return null;
    }
    accessToken = nextAccess;
    saveSession({
      ...session,
      tokens: { ...session.tokens, access: nextAccess },
    });
    res = await fetch(`${API_BASE_URL}/api/users/me/`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }

  if (!res.ok) {
    if (res.status === 401) clearSession();
    return null;
  }

  const user = (await res.json()) as AuthUser;
  saveSession({
    user,
    tokens: { ...session.tokens, access: accessToken },
  });
  return user;
}

export function getDashboardPathForRole(role: UserRole): "/admin" | "/dashboard" {
  return role === "admin" ? "/admin" : "/dashboard";
}

export function useAuth() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sync = () => {
      setSession(getStoredSession());
      setHydrated(true);
    };
    sync();
    window.addEventListener(AUTH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, []);

  return {
    session,
    user: session?.user ?? null,
    isAuthenticated: Boolean(session?.user && session?.tokens?.access),
    isAdmin: session?.user?.role === "admin",
    hydrated,
    logout,
  };
}
