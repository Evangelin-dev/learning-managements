import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Mic,
  Search,
  Send,
  Square,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeader, StatusBadge, UserAvatar } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteDoubtReply,
  deleteDoubtThread,
  fetchAdminDoubts,
  replyToDoubt,
  updateAdminDoubt,
  type DoubtThreadItem,
} from "@/lib/admin";
import { formatDate } from "@/lib/data";

export const Route = createFileRoute("/admin/doubts")({
  head: () => ({ meta: [{ title: "Doubt Management — Admin" }] }),
  component: AdminDoubtsPage,
});

function AdminDoubtsPage() {
  const [q, setQ] = useState("");
  const [resolved, setResolved] = useState("all");
  const [doubts, setDoubts] = useState<DoubtThreadItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [replyText, setReplyText] = useState<Record<number, string>>({});
  const [replyLink, setReplyLink] = useState<Record<number, string>>({});
  const [replyAudio, setReplyAudio] = useState<Record<number, File | null>>({});
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<Record<number, string>>({});
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [recordingId, setRecordingId] = useState<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const toggleRecord = async (threadId: number) => {
    if (recordingId === threadId && recorderRef.current) {
      recorderRef.current.stop();
      setRecordingId(null);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: "audio/webm" });
        const file = new File([blob], `reply-${threadId}.webm`, { type: "audio/webm" });
        setReplyAudio((p) => ({ ...p, [threadId]: file }));
        setAudioPreviewUrl((p) => ({ ...p, [threadId]: URL.createObjectURL(blob) }));
        toast.success("Audio recorded! Preview it below before sending.");
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecordingId(threadId);
    } catch {
      toast.error("Microphone permission denied or unavailable.");
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchAdminDoubts({ q: q.trim(), resolved })
      .then(setDoubts)
      .catch(() => setDoubts([]))
      .finally(() => setLoading(false));
  }, [q, resolved]);

  const handleReply = async (e: FormEvent, threadId: number) => {
    e.preventDefault();
    const message = (replyText[threadId] || "").trim();
    const linkUrl = (replyLink[threadId] || "").trim();
    const audio = replyAudio[threadId] || null;
    if (!message && !linkUrl && !audio) {
      toast.error("Enter a reply message, link, or audio file.");
      return;
    }

    const fd = new FormData();
    if (message) fd.append("message", message);
    if (linkUrl) fd.append("link_url", linkUrl);
    if (audio) fd.append("audio_file", audio);

    setSendingId(threadId);
    try {
      const created = await replyToDoubt(threadId, fd);
      setDoubts((prev) =>
        prev.map((d) => (d.id === threadId ? { ...d, replies: [...d.replies, created] } : d)),
      );
      setReplyText((p) => ({ ...p, [threadId]: "" }));
      setReplyLink((p) => ({ ...p, [threadId]: "" }));
      setReplyAudio((p) => ({ ...p, [threadId]: null }));
      setAudioPreviewUrl((p) => ({ ...p, [threadId]: "" }));
      toast.success("Reply sent & student notified by email.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send reply.");
    } finally {
      setSendingId(null);
    }
  };

  const toggleResolved = async (thread: DoubtThreadItem) => {
    try {
      const updated = await updateAdminDoubt(thread.id, { is_resolved: !thread.is_resolved });
      setDoubts((prev) => prev.map((d) => (d.id === thread.id ? updated : d)));
      toast.success(updated.is_resolved ? "Marked resolved" : "Reopened doubt");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update doubt.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Doubt Management"
        description="Reply to student doubts with text, links, or audio messages."
      />

      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by question, student, or lesson"
            className="bg-surface pl-9"
          />
        </div>
        <Select value={resolved} onValueChange={setResolved}>
          <SelectTrigger className="bg-surface sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All doubts</SelectItem>
            <SelectItem value="false">Unresolved</SelectItem>
            <SelectItem value="true">Resolved</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading doubts...</p>
      ) : doubts.length === 0 ? (
        <EmptyState icon={MessageCircle} title="No doubts found" />
      ) : (
        <div className="space-y-4">
          {doubts.map((thread) => (
            <div
              key={thread.id}
              className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-soft"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <UserAvatar initials={thread.student_initials} size="sm" />
                  <div>
                    <p className="font-semibold">{thread.student_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {thread.lesson_title} · {formatDate(thread.created_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={thread.is_resolved ? "resolved" : "open"} />
                  {thread.course_slug && (
                    <Button asChild variant="outline" size="sm">
                      <Link to="/learn/$courseId" params={{ courseId: thread.course_slug }}>
                        Open Lesson
                      </Link>
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => toggleResolved(thread)}>
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    {thread.is_resolved ? "Reopen" : "Mark resolved"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={async () => {
                      await deleteDoubtThread(thread.id);
                      setDoubts((prev) => prev.filter((d) => d.id !== thread.id));
                      toast.success("Discussion deleted.");
                    }}
                    aria-label="Delete discussion"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>

              <p className="rounded-lg bg-muted/40 p-3 text-sm">{thread.question}</p>

              {thread.replies.length > 0 && (
                <div className="space-y-2 border-l-2 border-primary/30 pl-4">
                  {thread.replies.map((r) => (
                    <div key={r.id} className="rounded-lg bg-background p-3 text-sm">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-primary">
                          {r.author_name} {r.is_instructor_reply ? "(Instructor)" : "(Student)"}
                        </p>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteDoubtReply(r.id);
                            setDoubts((prev) =>
                              prev.map((d) =>
                                d.id === thread.id
                                  ? { ...d, replies: d.replies.filter((x) => x.id !== r.id) }
                                  : d,
                              ),
                            );
                            toast.success("Reply deleted.");
                          }}
                          className="text-destructive hover:opacity-80"
                          aria-label="Delete reply"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {r.message && <p className="mt-1">{r.message}</p>}
                      {r.link_url && (
                        <a
                          href={r.link_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          {r.link_url}
                        </a>
                      )}
                      {r.audio_src && (
                        <audio controls src={r.audio_src} className="mt-2 h-9 w-full max-w-sm" />
                      )}
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={(e) => handleReply(e, thread.id)} className="space-y-2 border-t pt-3">
                <Textarea
                  rows={2}
                  value={replyText[thread.id] || ""}
                  onChange={(e) => setReplyText((p) => ({ ...p, [thread.id]: e.target.value }))}
                  placeholder="Write an instructor reply..."
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    type="url"
                    value={replyLink[thread.id] || ""}
                    onChange={(e) => setReplyLink((p) => ({ ...p, [thread.id]: e.target.value }))}
                    placeholder="Optional YouTube / reference link"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={recordingId === thread.id ? "destructive" : "outline"}
                      onClick={() => toggleRecord(thread.id)}
                    >
                      {recordingId === thread.id ? (
                        <>
                          <Square className="mr-1.5 h-3.5 w-3.5" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Mic className="mr-1.5 h-3.5 w-3.5" />
                          Record Audio
                        </>
                      )}
                    </Button>
                    <Input
                      type="file"
                      accept="audio/*"
                      onChange={(e) =>
                        setReplyAudio((p) => ({
                          ...p,
                          [thread.id]: e.target.files?.[0] || null,
                        }))
                      }
                    />
                  </div>
                </div>
                {audioPreviewUrl[thread.id] && (
                  <div className="flex items-center gap-2 rounded-lg bg-muted/40 p-2">
                    <audio controls src={audioPreviewUrl[thread.id]} className="h-8 flex-1" />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setReplyAudio((p) => ({ ...p, [thread.id]: null }));
                        setAudioPreviewUrl((p) => ({ ...p, [thread.id]: "" }));
                      }}
                    >
                      Clear
                    </Button>
                  </div>
                )}
                <Button type="submit" size="sm" disabled={sendingId === thread.id}>
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  {sendingId === thread.id ? "Sending..." : "Send reply"}
                </Button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
