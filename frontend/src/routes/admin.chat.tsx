import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Check, CheckCheck, MessageCircle, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PageHeader, UserAvatar } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import {
  fetchChatMessages,
  fetchChatThreads,
  formatChatTime,
  getAdminNotifyWebSocketUrl,
  getChatWebSocketUrl,
  type ChatMessageItem,
  type ChatThreadSummary,
} from "@/lib/chat";

export const Route = createFileRoute("/admin/chat")({
  head: () => ({ meta: [{ title: "Live Chat — Admin" }] }),
  component: AdminChatPage,
});

function sortThreadsByRecent(list: ChatThreadSummary[]): ChatThreadSummary[] {
  return [...list].sort((a, b) => {
    const ta = a.last_at ? new Date(a.last_at).getTime() : 0;
    const tb = b.last_at ? new Date(b.last_at).getTime() : 0;
    return tb - ta;
  });
}

function AdminChatPage() {
  const { user } = useAuth();
  const [threads, setThreads] = useState<ChatThreadSummary[]>([]);
  const [unreadByStudent, setUnreadByStudent] = useState<Record<number, number>>({});
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const selectedRef = useRef<number | null>(null);
  selectedRef.current = selectedStudentId;

  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetchChatThreads().then((list) => {
      if (cancelled) return;
      setThreads(sortThreadsByRecent(list));
    });

    const notifyWs = new WebSocket(getAdminNotifyWebSocketUrl());
    notifyWs.onmessage = (event) => {
      if (cancelled) return;
      try {
        const msg = JSON.parse(event.data) as ChatMessageItem;
        setThreads((prev) =>
          sortThreadsByRecent(
            prev.map((t) =>
              t.student_id === msg.student
                ? { ...t, last_message: msg.message, last_at: msg.created_at }
                : t,
            ),
          ),
        );
        if (selectedRef.current !== msg.student) {
          setUnreadByStudent((prev) => ({
            ...prev,
            [msg.student]: (prev[msg.student] ?? 0) + 1,
          }));
        }
      } catch {
        // ignore
      }
    };

    return () => {
      cancelled = true;
      notifyWs.close();
    };
  }, []);

  useEffect(() => {
    if (!selectedStudentId) return;
    let cancelled = false;
    setUnreadByStudent((prev) => ({ ...prev, [selectedStudentId]: 0 }));

    fetchChatMessages(selectedStudentId).then((list) => {
      if (!cancelled) setMessages(list);
    });

    const ws = new WebSocket(getChatWebSocketUrl(selectedStudentId));
    wsRef.current = ws;
    ws.onopen = () => {
      if (!cancelled) {
        setConnected(true);
        ws.send(JSON.stringify({ type: "mark_read" }));
      }
    };
    ws.onclose = () => {
      if (!cancelled) setConnected(false);
    };
    ws.onmessage = (event) => {
      if (cancelled) return;
      try {
        const data = JSON.parse(event.data);
        if (data?.type === "read_receipt") {
          if (!data.reader_is_admin) {
            setMessages((prev) =>
              prev.map((m) => (m.is_admin ? { ...m, is_read: true, read_at: data.read_at } : m)),
            );
          }
          return;
        }
        const msg = data as ChatMessageItem;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        if (!msg.is_admin && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "mark_read" }));
        }
        setThreads((prev) =>
          sortThreadsByRecent(
            prev.map((t) =>
              t.student_id === msg.student
                ? { ...t, last_message: msg.message, last_at: msg.created_at }
                : t,
            ),
          ),
        );
      } catch {
        // ignore
      }
    };

    return () => {
      cancelled = true;
      ws.close();
    };
  }, [selectedStudentId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const lastMyMessage = [...messages].reverse().find((m) => m.sender === user?.id);

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ message: text }));
    setInput("");
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Live Chat" description="Real-time student <-> admin messaging." />

      <div className="grid h-[calc(100vh-13rem)] min-h-[380px] max-h-[600px] overflow-hidden rounded-xl border border-border bg-card shadow-soft md:grid-cols-[260px_1fr]">
        <aside
          className={`overflow-y-auto border-r border-border bg-muted/20 p-2 ${
            selectedStudentId ? "hidden md:block" : "block"
          }`}
        >
          {threads.length === 0 ? (
            <p className="p-3 text-xs text-muted-foreground">No students yet.</p>
          ) : (
            threads.map((t) => {
              const unread = unreadByStudent[t.student_id] ?? 0;
              return (
                <button
                  key={t.student_id}
                  type="button"
                  onClick={() => setSelectedStudentId(t.student_id)}
                  className={`flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors ${
                    t.student_id === selectedStudentId
                      ? "bg-primary/10 text-primary"
                      : "hover:bg-muted/60"
                  }`}
                >
                  <UserAvatar initials={t.student_initials} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate text-sm font-semibold">{t.student_name}</p>
                      {t.last_at && (
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {formatChatTime(t.last_at)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate text-xs text-muted-foreground">
                        {t.last_message || t.student_email}
                      </p>
                      {unread > 0 && (
                        <span className="grid h-4 min-w-4 shrink-0 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </aside>

        <div className={`min-h-0 flex-col ${selectedStudentId ? "flex" : "hidden md:flex"}`}>
          {selectedStudentId && (
            <div className="flex items-center gap-2 border-b border-border px-3 py-2 md:hidden">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setSelectedStudentId(null)}
                aria-label="Back to students"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <span className="truncate text-sm font-semibold">
                {threads.find((t) => t.student_id === selectedStudentId)?.student_name ?? "Chat"}
              </span>
            </div>
          )}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {!selectedStudentId ? (
              <div className="flex h-full flex-col items-center justify-center text-sm text-muted-foreground">
                <MessageCircle className="mb-2 h-8 w-8 opacity-40" />
                <p>Select a student from the left to start chatting.</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-sm text-muted-foreground">
                <MessageCircle className="mb-2 h-8 w-8 opacity-40" />
                <p>No messages yet in this conversation.</p>
              </div>
            ) : (
              messages.map((m) => {
                const isMine = m.sender === user?.id;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                  >
                    <span className="mb-1 text-[11px] text-muted-foreground">
                      {m.sender_name} · {formatChatTime(m.created_at)}
                    </span>
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                        isMine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                      }`}
                    >
                      <p>{m.message}</p>
                    </div>
                    {isMine && m.id === lastMyMessage?.id && (
                      <span className="mt-1 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        {m.is_read ? (
                          <>
                            <CheckCheck className="h-3 w-3 text-[#2EC4CC]" />
                            Seen
                          </>
                        ) : (
                          <>
                            <Check className="h-3 w-3" />
                            Sent
                          </>
                        )}
                      </span>
                    )}
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSend} className="flex gap-2 border-t border-border p-3">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={connected ? "Reply to student..." : "Connecting..."}
              disabled={!connected}
            />
            <Button type="submit" disabled={!connected || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
