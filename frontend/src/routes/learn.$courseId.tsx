import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  MessageSquarePlus,
  PlayCircle,
  Send,
  Trash2,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/common";
import { VideoPlayer } from "@/components/VideoPlayer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteDoubtReply,
  deleteDoubtThread,
  type CourseItem,
  type DoubtThreadItem,
  type LessonItem,
} from "@/lib/admin";
import { API_BASE_URL, getStoredSession, useAuth } from "@/lib/auth";
import { COURSE } from "@/lib/data";

export const Route = createFileRoute("/learn/$courseId")({
  head: () => ({ meta: [{ title: "Course Player — Vilaiyosai" }] }),
  component: CoursePlayerPage,
});

function CoursePlayerPage() {
  const { courseId } = Route.useParams();
  const { user } = useAuth();

  const [course, setCourse] = useState<CourseItem | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const [doubts, setDoubts] = useState<DoubtThreadItem[]>([]);

  const [askOpen, setAskOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [replyText, setReplyText] = useState<Record<number, string>>({});
  const [replyLink, setReplyLink] = useState<Record<number, string>>({});
  const [confirmDelete, setConfirmDelete] = useState<
    { type: "thread"; id: number } | { type: "reply"; threadId: number; id: number } | null
  >(null);

  useEffect(() => {
    const session = getStoredSession();
    fetch(`${API_BASE_URL}/api/courses/${courseId}/`, {
      headers: session?.tokens?.access ? { Authorization: `Bearer ${session.tokens.access}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: (CourseItem & { is_enrolled?: boolean }) | null) => {
        if (data) {
          setCourse(data);
          if (data.lessons.length > 0) {
            setActiveLessonId(data.lessons[0].id);
          }
        } else {
          setCourse(null);
        }
      })
      .catch(() => setCourse(null));
  }, [courseId]);

  const activeLesson: LessonItem | undefined = course?.lessons.find((l) => l.id === activeLessonId);
  const activeVideo = activeLesson?.videos[activeVideoIndex] ?? activeLesson?.videos[0];

  useEffect(() => {
    if (!activeLesson) return;
    fetch(`${API_BASE_URL}/api/courses/lessons/${activeLesson.id}/doubts/`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setDoubts)
      .catch(() => setDoubts([]));
  }, [activeLesson?.id]);

  const handleCompleteLesson = async () => {
    if (!activeLesson) return;
    const session = getStoredSession();
    if (!session?.tokens?.access) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/courses/lessons/${activeLesson.id}/complete/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.tokens.access}` },
      });
      if (res.ok) {
        setCourse((prev) =>
          prev
            ? {
              ...prev,
              lessons: prev.lessons.map((l) =>
                l.id === activeLesson.id ? { ...l, is_completed: true } : l,
              ),
            }
            : prev,
        );
        toast.success("Lesson marked as completed!");
      }
    } catch {
      // ignore
    }
  };

  const handleToggleBookmark = async () => {
    if (!activeLesson) return;
    const session = getStoredSession();
    if (!session?.tokens?.access) {
      toast.error("Please log in to bookmark lessons.");
      return;
    }
    const res = await fetch(`${API_BASE_URL}/api/courses/lessons/${activeLesson.id}/bookmark/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session.tokens.access}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { bookmarked: boolean };
      setCourse((prev) =>
        prev
          ? {
            ...prev,
            lessons: prev.lessons.map((l) =>
              l.id === activeLesson.id ? { ...l, is_bookmarked: data.bookmarked } : l,
            ),
          }
          : prev,
      );
      toast.success(data.bookmarked ? "Lesson bookmarked" : "Bookmark removed");
    }
  };

  const handleAskDoubt = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeLesson) return;
    const session = getStoredSession();
    if (!session?.tokens?.access) {
      toast.error("Please log in to ask a doubt.");
      return;
    }
    const res = await fetch(`${API_BASE_URL}/api/courses/lessons/${activeLesson.id}/doubts/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.tokens.access}`,
      },
      body: JSON.stringify({ question: question.trim() }),
    });
    if (!res.ok) {
      toast.error("Could not post doubt.");
      return;
    }
    const created = (await res.json()) as DoubtThreadItem;
    setDoubts((prev) => [created, ...prev]);
    setQuestion("");
    setAskOpen(false);
    toast.success("Doubt posted!");
  };

  const handleReply = async (e: FormEvent, threadId: number) => {
    e.preventDefault();
    const session = getStoredSession();
    if (!session?.tokens?.access) return;
    const message = (replyText[threadId] || "").trim();
    const linkUrl = (replyLink[threadId] || "").trim();
    if (!message && !linkUrl) return;

    const res = await fetch(`${API_BASE_URL}/api/courses/doubts/${threadId}/reply/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.tokens.access}`,
      },
      body: JSON.stringify({ message, link_url: linkUrl }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      toast.error(err?.detail || "Only the thread creator or instructor can reply.");
      return;
    }
    const created = await res.json();
    setDoubts((prev) =>
      prev.map((d) => (d.id === threadId ? { ...d, replies: [...d.replies, created] } : d)),
    );
    setReplyText((p) => ({ ...p, [threadId]: "" }));
    setReplyLink((p) => ({ ...p, [threadId]: "" }));
  };

  const displayTitle = course?.title ?? COURSE.title;
  const isEnrolled =
    (course as (CourseItem & { is_enrolled?: boolean }) | null)?.is_enrolled ?? false;

  if (course && !isEnrolled) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
        <h1 className="text-2xl font-bold">{displayTitle}</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          This course is locked. Purchase it or redeem your one-time access key in My Courses to
          unlock all lessons.
        </p>
        <div className="mt-6 flex gap-3">
          <Button asChild>
            <Link to="/dashboard/courses">Redeem Access Key</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/courses/$courseId" params={{ courseId }}>
              View Course
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard">
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Dashboard
              </Link>
            </Button>
            <h1 className="truncate text-sm font-semibold sm:text-base">{displayTitle}</h1>
          </div>
          {activeLesson && (
            <Button variant="outline" size="sm" onClick={handleToggleBookmark}>
              <Bookmark
                className={`mr-1.5 h-4 w-4 ${activeLesson.is_bookmarked ? "fill-primary text-primary" : ""}`}
              />
              {activeLesson.is_bookmarked ? "Bookmarked" : "Bookmark"}
            </Button>
          )}
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 p-4 sm:p-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <VideoPlayer
            key={`${activeLesson?.id ?? 0}-${activeVideo?.id ?? 0}`}
            title={activeVideo?.title ?? activeLesson?.title ?? displayTitle}
            src={activeVideo?.video_src}
            captionsVtt={activeVideo?.captions_vtt}
            watermarkEmail={user?.email}
            onEnded={handleCompleteLesson}
          />

          {activeLesson && activeLesson.videos.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {activeLesson.videos.map((v, idx) => (
                <Button
                  key={v.id}
                  size="sm"
                  variant={idx === activeVideoIndex ? "default" : "outline"}
                  onClick={() => setActiveVideoIndex(idx)}
                >
                  <PlayCircle className="mr-1.5 h-3.5 w-3.5" />
                  {v.title}
                </Button>
              ))}
            </div>
          )}

          {activeLesson && (
            <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">Lesson Doubts &amp; Discussion</h2>
                <Button size="sm" onClick={() => setAskOpen((v) => !v)}>
                  <MessageSquarePlus className="mr-1.5 h-4 w-4" />
                  Ask a Doubt
                </Button>
              </div>

              {askOpen && (
                <form onSubmit={handleAskDoubt} className="space-y-3 rounded-lg border p-4">
                  <Textarea
                    rows={3}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask your question about this lesson..."
                    required
                  />
                  <Button type="submit" size="sm">
                    Post Doubt
                  </Button>
                </form>
              )}

              {doubts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No doubts asked yet. Click "Ask a Doubt" to start a conversation.
                </p>
              ) : (
                <div className="space-y-4">
                  {doubts.map((thread) => {
                    const canReply = user && (user.role === "admin" || user.id === thread.student);
                    return (
                      <div key={thread.id} className="space-y-3 rounded-lg border p-4">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">
                            {thread.student_name}
                          </span>
                          <div className="flex items-center gap-2">
                            <span>{thread.is_resolved ? "Resolved" : "Open"}</span>
                            {canReply && (
                              <ConfirmDialog
                                trigger={
                                  <button
                                    type="button"
                                    className="text-destructive hover:opacity-80"
                                    aria-label="Delete discussion"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                }
                                title="Delete discussion?"
                                description="This will permanently delete this doubt thread and all its replies."
                                confirmLabel="Delete"
                                onConfirm={async () => {
                                  try {
                                    await deleteDoubtThread(thread.id);
                                    setDoubts((prev) => prev.filter((d) => d.id !== thread.id));
                                    toast.success("Discussion deleted.");
                                  } catch {
                                    toast.error("Could not delete discussion.");
                                  }
                                }}
                              />
                            )}
                          </div>
                        </div>
                        <p className="text-sm">{thread.question}</p>

                        {thread.replies.length > 0 && (
                          <div className="space-y-2 border-l-2 border-primary/30 pl-3">
                            {thread.replies.map((r) => (
                              <div key={r.id} className="rounded bg-muted/40 p-2.5 text-sm">
                                <div className="flex items-center justify-between">
                                  <p className="text-xs font-semibold text-primary">
                                    {r.author_name}{" "}
                                    {r.is_instructor_reply ? "(Instructor)" : "(Student)"}
                                  </p>
                                  {user && (user.role === "admin" || user.id === r.author) && (
                                    <ConfirmDialog
                                      trigger={
                                        <button
                                          type="button"
                                          className="text-destructive hover:opacity-80 cursor-pointer"
                                          aria-label="Delete reply"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      }
                                      title="Delete reply?"
                                      description="This action cannot be undone."
                                      confirmLabel="Delete"
                                      onConfirm={async () => {
                                        try {
                                          await deleteDoubtReply(r.id);
                                          setDoubts((prev) =>
                                            prev.map((d) =>
                                              d.id === thread.id
                                                ? {
                                                  ...d,
                                                  replies: d.replies.filter((x) => x.id !== r.id),
                                                }
                                                : d,
                                            ),
                                          );
                                          toast.success("Reply deleted.");
                                        } catch {
                                          toast.error("Could not delete reply.");
                                        }
                                      }}
                                    />
                                  )}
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
                                  <audio controls src={r.audio_src} className="mt-2 h-8 w-full" />
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {canReply && (
                          <form
                            onSubmit={(e) => handleReply(e, thread.id)}
                            className="flex flex-col gap-2 pt-1 sm:flex-row"
                          >
                            <Input
                              value={replyText[thread.id] || ""}
                              onChange={(e) =>
                                setReplyText((p) => ({ ...p, [thread.id]: e.target.value }))
                              }
                              placeholder="Reply to this thread..."
                            />
                            {user?.role === "admin" && (
                              <Input
                                type="url"
                                value={replyLink[thread.id] || ""}
                                onChange={(e) =>
                                  setReplyLink((p) => ({ ...p, [thread.id]: e.target.value }))
                                }
                                placeholder="Optional link"
                              />
                            )}
                            <Button type="submit" size="sm">
                              <Send className="h-3.5 w-3.5" />
                            </Button>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <aside className="h-fit rounded-xl border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-3 font-semibold">Lessons</h2>
          {!course || course.lessons.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No published lessons yet. Add lessons in Admin → Courses &amp; Lessons.
            </p>
          ) : (
            <div className="space-y-1.5">
              {course.lessons.map((l, idx) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setActiveLessonId(l.id);
                    setActiveVideoIndex(0);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${l.id === activeLessonId
                      ? "bg-primary/10 font-semibold text-primary"
                      : "hover:bg-muted/60"
                    }`}
                >
                  <span className="truncate">
                    {idx + 1}. {l.title}
                  </span>
                  {l.is_completed && (
                    <CheckCircle2 className="ml-2 h-4 w-4 shrink-0 text-success" />
                  )}
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
