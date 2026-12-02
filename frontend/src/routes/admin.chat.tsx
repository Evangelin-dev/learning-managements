import { createFileRoute } from "@tanstack/react-router";
import { MessageCircle, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PageHeader, UserAvatar } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import {
  fetchChatMessages,
  fetchChatThreads,
  getChatWebSocketUrl,
  type ChatMessageItem,
  type ChatThreadSummary,
} from "@/lib/chat";

export const Route = createFileRoute("/admin/chat")({
  head: () => ({ meta: [{ title: "Live Chat — Admin" }] }),
  component: AdminChatPage,
});

function AdminChatPage() {
  const { user } = useAuth();
  const [threads, setThreads] = useState<ChatThreadSummary[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchChatThreads().then((list) => {
      setThreads(list);
      if (list.length > 0) setSelectedStudentId(list[0].student_id);
    });
  }, []);

  useEffect(() => {
    if (!selectedStudentId) return;
    let cancelled = false;
    fetchChatMessages(selectedStudentId).then((list) => {
      if (!cancelled) setMessages(list);
    });

    const ws = new WebSocket(getChatWebSocketUrl(selectedStudentId));
    wsRef.current = ws;
    ws.onopen = () => {
      if (!cancelled) setConnected(true);
    };
    ws.onclose = () => {
      if (!cancelled) setConnected(false);
    };
    ws.onmessage = (event) => {
      if (cancelled) return;
      try {
        const msg = JSON.parse(event.data) as ChatMessageItem;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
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
        <aside className="overflow-y-auto border-r border-border bg-muted/20 p-2">
          {threads.length === 0 ? (
            <p className="p-3 text-xs text-muted-foreground">No students yet.</p>
          ) : (
            threads.map((t) => (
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
                  <p className="truncate text-sm font-semibold">{t.student_name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {t.last_message || t.student_email}
                  </p>
                </div>
              </button>
            ))
          )}
        </aside>

        <div className="flex flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 ? (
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
                    <span className="mb-1 text-[11px] text-muted-foreground">{m.sender_name}</span>
                    <div
                      className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                        isMine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                      }`}
                    >
                      {m.message}
                    </div>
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
