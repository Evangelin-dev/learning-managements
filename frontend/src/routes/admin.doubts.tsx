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
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "@/lib/toast";
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  StatusBadge,
  UserAvatar,
} from "@/components/dashboard/common";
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
  const [lessonFilter, setLessonFilter] = useState("all");
  const [doubts, setDoubts] = useState<DoubtThreadItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const [replyText, setReplyText] = useState("");
  const [replyLink, setReplyLink] = useState("");
  const [replyAudio, setReplyAudio] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState("");
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<
    { type: "thread"; id: number } | { type: "reply"; threadId: number; id: number } | null
  >(null);

  useEffect(() => {
    setLoading(true);
    fetchAdminDoubts({ q: q.trim(), resolved })
      .then((list) => {
        setDoubts(list);
        if (list.length > 0 && !list.some((d) => d.id === selectedId)) {
          setSelectedId(list[0].id);
        }
      })
      .catch(() => setDoubts([]))
      .finally(() => setLoading(false));
  }, [q, resolved]);

  const lessons = useMemo(() => {
    const map = new Map<number, string>();
    for (const d of doubts) map.set(d.lesson, d.lesson_title);
    return Array.from(map.entries());
  }, [doubts]);

  const filtered =
    lessonFilter === "all" ? doubts : doubts.filter((d) => String(d.lesson) === lessonFilter);
  const activeThread = filtered.find((d) => d.id === selectedId) ?? filtered[0] ?? null;

  const toggleRecord = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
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
        setReplyAudio(new File([blob], `reply-${Date.now()}.webm`, { type: "audio/webm" }));
        setAudioPreviewUrl(URL.createObjectURL(blob));
        toast.success("Audio recorded! Preview it below before sending.");
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      toast.error("Microphone permission denied or unavailable.");
    }
  };

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    const message = replyText.trim();
    const linkUrl = replyLink.trim();
    if (!message && !linkUrl && !replyAudio) {
      toast.error("Enter a reply message, link, or audio.");
      return;
    }

    const fd = new FormData();
    if (message) fd.append("message", message);
    if (linkUrl) fd.append("link_url", linkUrl);
    if (replyAudio) fd.append("audio_file", replyAudio);

    setSending(true);
    try {
      const created = await replyToDoubt(activeThread.id, fd);
      setDoubts((prev) =>
        prev.map((d) =>
          d.id === activeThread.id ? { ...d, replies: [...d.replies, created] } : d,
        ),
      );
      setReplyText("");
      setReplyLink("");
      setReplyAudio(null);
      setAudioPreviewUrl("");
      toast.success("Reply sent & student notified by email.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send reply.");
    } finally {
      setSending(false);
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
    <div className="space-y-4">
      <PageHeader
        title="Doubt Management"
        description="Filter by lesson and reply to student doubt threads."
      />

      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by question, student, or lesson"
            className="bg-surface pl-9"
          />
        </div>
        <Select value={lessonFilter} onValueChange={setLessonFilter}>
          <SelectTrigger className="bg-surface sm:w-48">
            <SelectValue placeholder="All lessons" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All lessons</SelectItem>
            {lessons.map(([id, title]) => (
              <SelectItem key={id} value={String(id)}>
                {title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={resolved} onValueChange={setResolved}>
          <SelectTrigger className="bg-surface sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All doubts</SelectItem>
            <SelectItem value="false">Unresolved</SelectItem>
            <SelectItem value="true">Resolved</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!loading && doubts.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-soft">
            <p className="text-xs text-muted-foreground">Total Discussions</p>
            <p className="mt-1 text-xl font-bold">{doubts.length}</p>
          </div>
          <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-soft">
            <p className="text-xs text-muted-foreground">Needs Reply</p>
            <p className="mt-1 text-xl font-bold text-warning">
              {
                doubts.filter((d) => {
                  const last = d.replies[d.replies.length - 1];
                  return !d.is_resolved && (!last || !last.is_instructor_reply);
                }).length
              }
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-soft">
            <p className="text-xs text-muted-foreground">Resolved</p>
            <p className="mt-1 text-xl font-bold text-success">
              {doubts.filter((d) => d.is_resolved).length}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading doubts...</p>
      ) : filtered.length === 0 ? (
        <EmptyState icon={MessageCircle} title="No doubts found" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
          <aside className="max-h-[600px] space-y-2 overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-soft">
            {filtered.map((thread) => {
              const lastReply = thread.replies[thread.replies.length - 1];
              const needsReply =
                !thread.is_resolved && (!lastReply || !lastReply.is_instructor_reply);
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => setSelectedId(thread.id)}
                  className={`w-full rounded-lg p-3 text-left transition-colors ${activeThread?.id === thread.id
                    ? "bg-primary/10 ring-1 ring-primary/30"
                    : "hover:bg-muted/50"
                    }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{thread.student_name}</span>
                    <div className="flex items-center gap-1.5">
                      {needsReply && (
                        <span className="rounded-full bg-warning/20 px-2 py-0.5 text-[10px] font-semibold text-warning">
                          Needs reply
                        </span>
                      )}
                      <StatusBadge status={thread.is_resolved ? "resolved" : "open"} />
                    </div>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] font-medium text-primary">
                    {thread.lesson_title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {thread.question}
                  </p>
                  <p className="mt-1.5 text-[10px] text-muted-foreground">
                    {thread.replies.length} repl{thread.replies.length === 1 ? "y" : "ies"} ·{" "}
                    {formatDate(thread.created_at)}
                  </p>
                </button>
              );
            })}
          </aside>

          {activeThread && (
            <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-soft">
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div className="flex items-center gap-3">
                    <UserAvatar initials={activeThread.student_initials} size="sm" />
                    <div>
                      <p className="font-semibold">{activeThread.student_name}</p>
                      <p className="text-xs text-muted-foreground">
                        Lesson: <strong>{activeThread.lesson_title}</strong> ·{" "}
                        {formatDate(activeThread.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeThread.course_slug && (
                      <Button asChild variant="outline" size="sm">
                        <Link to="/learn/$courseId" params={{ courseId: activeThread.course_slug }}>
                          Open Lesson
                        </Link>
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleResolved(activeThread)}
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      {activeThread.is_resolved ? "Reopen" : "Mark resolved"}
                    </Button>
                    <ConfirmDialog
                      trigger={
                        <Button variant="ghost" size="icon" aria-label="Delete discussion">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      }
                      title="Delete discussion?"
                      description="This will permanently delete this doubt thread and all its replies."
                      confirmLabel="Delete"
                      onConfirm={async () => {
                        await deleteDoubtThread(activeThread.id);
                        setDoubts((prev) => prev.filter((d) => d.id !== activeThread.id));
                        toast.success("Discussion deleted.");
                      }}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-muted/40 p-4">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Student Question
                  </p>
                  <p className="text-sm leading-relaxed">{activeThread.question}</p>
                </div>

                <div className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
                  {activeThread.replies.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                      No replies yet — send a reply below.
                    </p>
                  ) : (
                    activeThread.replies.map((r) => (
                      <div
                        key={r.id}
                        className={`rounded-lg border p-3.5 text-sm ${
                          r.is_instructor_reply
                            ? "border-primary/20 bg-primary/5"
                            : "border-border bg-background"
                        }`}
                      >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-primary">
                          {r.author_name} {r.is_instructor_reply ? "(Instructor)" : "(Student)"}
                        </p>
                        <ConfirmDialog
                          trigger={
                            <button
                              type="button"
                              className="text-destructive cursor-pointer hover:opacity-80 "
                              aria-label="Delete reply"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          }
                          title="Delete reply?"
                          description="This action cannot be undone."
                          confirmLabel="Delete"
                          onConfirm={async () => {
                            await deleteDoubtReply(r.id);
                            setDoubts((prev) =>
                              prev.map((d) =>
                                d.id === activeThread.id
                                  ? { ...d, replies: d.replies.filter((x) => x.id !== r.id) }
                                  : d,
                              ),
                            );
                            toast.success("Reply deleted.");
                          }}
                        />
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
                    ))
                  )}
                </div>
              </div>

              <form onSubmit={handleReply} className="mt-4 space-y-2 border-t border-border pt-4">
                <Textarea
                  rows={2}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write an instructor reply..."
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    type="url"
                    value={replyLink}
                    onChange={(e) => setReplyLink(e.target.value)}
                    placeholder="Optional YouTube / reference link"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={recording ? "destructive" : "outline"}
                      onClick={toggleRecord}
                    >
                      {recording ? (
                        <>
                          <Square className="mr-1.5 h-3.5 w-3.5" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Mic className="mr-1.5 h-3.5 w-3.5" />
                          Record
                        </>
                      )}
                    </Button>
                    <Input
                      type="file"
                      accept="audio/*"
                      onChange={(e) => setReplyAudio(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>
                {audioPreviewUrl && (
                  <div className="flex items-center gap-2 rounded-lg bg-muted/40 p-2">
                    <audio controls src={audioPreviewUrl} className="h-8 flex-1" />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setReplyAudio(null);
                        setAudioPreviewUrl("");
                      }}
                    >
                      Clear
                    </Button>
                  </div>
                )}
                <Button type="submit" size="sm" disabled={sending}>
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  {sending ? "Sending..." : "Send reply"}
                </Button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
