import { createFileRoute } from "@tanstack/react-router";
import { Check, CheckCheck, MessageCircle, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import {
  fetchChatMessages,
  formatChatTime,
  getChatWebSocketUrl,
  type ChatMessageItem,
} from "@/lib/chat";

export const Route = createFileRoute("/dashboard/chat")({
  head: () => ({ meta: [{ title: "Chat — Vilaiyosai" }] }),
  component: StudentChatPage,
});

function StudentChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetchChatMessages().then((list) => {
      if (!cancelled) setMessages(list);
    });

    const ws = new WebSocket(getChatWebSocketUrl(userId));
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
          if (data.reader_is_admin) {
            setMessages((prev) =>
              prev.map((m) => (!m.is_admin ? { ...m, is_read: true, read_at: data.read_at } : m)),
            );
          }
          return;
        }
        const msg = data as ChatMessageItem;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        if (msg.is_admin && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "mark_read" }));
        }
      } catch {
        // ignore
      }
    };

    return () => {
      cancelled = true;
      ws.close();
    };
  }, [userId]);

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
      <PageHeader
        title="Live Chat"
        description={connected ? "Connected to instructor support" : "Connecting..."}
      />

      <div className="flex h-[calc(100vh-13rem)] min-h-[380px] max-h-[600px] flex-col rounded-xl border border-border bg-card shadow-soft">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-sm text-muted-foreground">
              <MessageCircle className="mb-2 h-8 w-8 opacity-40" />
              <p>Start a real-time conversation with the Vilaiyosai team.</p>
            </div>
          ) : (
            messages.map((m) => {
              const isMine = m.sender === user?.id;
              return (
                <div key={m.id} className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                  <span className="mb-1 text-[11px] text-muted-foreground">
                    {m.is_admin ? `${m.sender_name} (Instructor)` : m.sender_name} ·{" "}
                    {formatChatTime(m.created_at)}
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
            placeholder="Type a message..."
            disabled={!connected}
          />
          <Button type="submit" disabled={!connected || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
