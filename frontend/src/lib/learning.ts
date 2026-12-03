import {
  API_BASE_URL,
  clearSession,
  getStoredSession,
  refreshAccessToken,
  saveSession,
  type AuthUser,
} from "@/lib/auth";

export type EnrollmentItem = {
  id: number;
  course_id: string;
  course_title: string;
  progress: number;
  completed_lessons: number;
  total_lessons: number;
  access_status: "active" | "revoked" | "expired";
  expires_label: string;
  enrolled_at: string;
  updated_at: string;
};

export type PaymentOrderItem = {
  id: number;
  order_id: string;
  course_id: string;
  course_title: string;
  amount: number;
  discount: number;
  status: "paid" | "pending" | "failed" | "refunded" | "cancelled";
  method: string;
  transaction_id: string;
  created_at: string;
};

export type SupportTicketItem = {
  id: number;
  subject: string;
  category: "general" | "course" | "payment" | "technical";
  message: string;
  status: "open" | "in_progress" | "resolved";
  created_at: string;
  updated_at: string;
};

export type DashboardOverviewResponse = {
  stats: {
    enrolled_count: number;
    avg_progress: number;
    total_payments: number;
    open_tickets: number;
  };
  enrollments: EnrollmentItem[];
  recent_orders: PaymentOrderItem[];
};

async function authFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const session = getStoredSession();
  if (!session?.tokens?.access) {
    throw new Error("Please log in to continue.");
  }

  const doFetch = (token: string) =>
    fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(init?.headers ?? {}),
      },
    });

  let res = await doFetch(session.tokens.access);
  if (res.status === 401 && session.tokens.refresh) {
    const nextAccess = await refreshAccessToken(session.tokens.refresh);
    if (nextAccess) {
      saveSession({
        ...session,
        tokens: { ...session.tokens, access: nextAccess },
      });
      res = await doFetch(nextAccess);
    } else {
      clearSession();
      throw new Error("Session expired. Please log in again.");
    }
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail =
      (data && typeof data === "object" && "detail" in data && String(data.detail)) ||
      "Request failed.";
    throw new Error(detail);
  }
  return data as T;
}

export function fetchDashboardOverview(): Promise<DashboardOverviewResponse> {
  return authFetch<DashboardOverviewResponse>("/api/learning/overview/");
}

export function fetchEnrollments(): Promise<EnrollmentItem[]> {
  return authFetch<EnrollmentItem[]>("/api/learning/enrollments/");
}

export function fetchPaymentHistory(): Promise<PaymentOrderItem[]> {
  return authFetch<PaymentOrderItem[]>("/api/learning/payments/");
}

export function fetchSupportTickets(): Promise<SupportTicketItem[]> {
  return authFetch<SupportTicketItem[]>("/api/learning/support/");
}

export function createSupportTicket(payload: {
  subject: string;
  category: SupportTicketItem["category"];
  message: string;
}): Promise<SupportTicketItem> {
  return authFetch<SupportTicketItem>("/api/learning/support/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateProfileRequest(payload: {
  full_name: string;
  phone: string;
  city: string;
}): Promise<AuthUser> {
  const updated = await authFetch<AuthUser>("/api/users/me/", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  const session = getStoredSession();
  if (session) {
    saveSession({ ...session, user: updated });
  }
  return updated;
}

export function redeemAccessKey(
  code: string,
): Promise<{ detail: string; course_id: string; course_title: string }> {
  return authFetch("/api/learning/redeem-key/", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
}
