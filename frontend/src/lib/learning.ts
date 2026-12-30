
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
  course_thumbnail?: string | null;
  progress: number;
  completed_lessons: number;
  total_lessons: number;
  access_status: "active" | "revoked" | "expired";
  expires_label: string;
  expires_at?: string | null;
  disclaimer_accepted: boolean;
  disclaimer_accepted_at?: string | null;
  disclaimer_version?: string;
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
  disclaimer_accepted: boolean;
  disclaimer_accepted_at?: string | null;
  disclaimer_version?: string;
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

// Cart types

export type CartItem = {
  id: number;
  course_id: number;
  title: string;
  slug: string;
  original_price: number;
  final_price: number;
  discount_amount: number;
  added_at: string;
};

export type CartResponse = {
  id: number;
  items: CartItem[];
  total_items: number;
  total_original_price: number;
  total_discount: number;
  total_payable: number;
  created_at: string;
  updated_at: string;
};

export type CartMutationResponse = {
  message: string;
  already_exists?: boolean;
  cart: CartResponse;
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
      data &&
      typeof data === "object" &&
      ("detail" in data || "error" in data)
        ? String(data.detail ?? data.error)
        : "Request failed.";

    throw new Error(detail);
  }

  return data as T;
}

// Dashboard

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

// Cart API

export function fetchCart(): Promise<CartResponse> {
  return authFetch<CartResponse>("/api/cart/");
}

export function addCourseToCart(
  courseId: number,
): Promise<CartMutationResponse> {
  return authFetch<CartMutationResponse>("/api/cart/add/", {
    method: "POST",
    body: JSON.stringify({ course_id: courseId }),
  });
}

export function removeCartItem(
  itemId: number,
): Promise<CartMutationResponse> {
  return authFetch<CartMutationResponse>(`/api/cart/items/${itemId}/`, {
    method: "DELETE",
  });
}

export function clearCart(): Promise<CartMutationResponse> {
  return authFetch<CartMutationResponse>("/api/cart/clear/", {
    method: "DELETE",
  });
}

// Support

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

// Profile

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

// Access key

export function redeemAccessKey(
  code: string,
  disclaimerAccepted = true,
  disclaimerVersion = "1.0",
): Promise<{ detail: string; course_id: string; course_title: string }> {
  return authFetch("/api/learning/redeem-key/", {
    method: "POST",
    body: JSON.stringify({
      code,
      disclaimer_accepted: disclaimerAccepted,
      disclaimer_version: disclaimerVersion,
    }),
  });
}
