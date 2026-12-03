import { API_BASE_URL, getStoredSession } from "@/lib/auth";

export type ChatMessageItem = {
  id: number;
  student: number;
  sender: number;
  sender_name: string;
  sender_initials: string;
  message: string;
  is_admin: boolean;
  is_read?: boolean;
  read_at?: string | null;
  created_at: string;
};

export type ChatThreadSummary = {
  student_id: number;
  student_name: string;
  student_email: string;
  student_initials: string;
  last_message?: string;
  last_at?: string | null;
};

export function getChatWebSocketUrl(studentId: number): string {
  const session = getStoredSession();
  const token = session?.tokens?.access ?? "";
  const wsBase = API_BASE_URL.replace(/^http/i, "ws");
  return `${wsBase}/ws/chat/${studentId}/?token=${encodeURIComponent(token)}`;
}

export function getAdminNotifyWebSocketUrl(): string {
  const session = getStoredSession();
  const token = session?.tokens?.access ?? "";
  const wsBase = API_BASE_URL.replace(/^http/i, "ws");
  return `${wsBase}/ws/chat/admin/?token=${encodeURIComponent(token)}`;
}

export function formatChatTime(iso?: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export async function fetchChatThreads(): Promise<ChatThreadSummary[]> {
  const session = getStoredSession();
  if (!session?.tokens?.access) return [];
  const res = await fetch(`${API_BASE_URL}/api/chat/threads/`, {
    headers: { Authorization: `Bearer ${session.tokens.access}` },
  });
  if (!res.ok) return [];
  return (await res.json()) as ChatThreadSummary[];
}

export async function fetchChatMessages(studentId?: number): Promise<ChatMessageItem[]> {
  const session = getStoredSession();
  if (!session?.tokens?.access) return [];
  const qs = studentId ? `?student_id=${studentId}` : "";
  const res = await fetch(`${API_BASE_URL}/api/chat/messages/${qs}`, {
    headers: { Authorization: `Bearer ${session.tokens.access}` },
  });
  if (!res.ok) return [];
  return (await res.json()) as ChatMessageItem[];
}
