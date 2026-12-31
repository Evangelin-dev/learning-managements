import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  MessageSquarePlus,
  PlayCircle,
  Send,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "@/lib/toast";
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
import { API_BASE_URL, fetchMeRequest, getStoredSession, useAuth } from "@/lib/auth";
import { COURSE } from "@/lib/data";

export const Route = createFileRoute("/learn/$courseId")({
  head: () => ({
    meta: [
      { title: "Course Player — Vilaiyosai" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CoursePlayerPage,
});

function CoursePlayerPage() {
  const { courseId } = Route.useParams();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    const id = window.setInterval(() => {
      void fetchMeRequest().then((me) => {
        if (!me) window.location.replace("/login");
      });
    }, 15000);
    return () => window.clearInterval(id);
  }, [user]);

  const [course, setCourse] = useState<CourseItem | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const [watchedVideoIds, setWatchedVideoIds] = useState<Set<number>>(new Set());
  // Ref mirrors the state so the "video ended" handler never reads a stale value.
  const watchedRef = useRef<Set<number>>(new Set());
  const [doubts, setDoubts] = useState<DoubtThreadItem[]>([]);

  const [askOpen, setAskOpen] = useState(false);
  const [doubtsOpen, setDoubtsOpen] = useState(true);
  const [autoPlayNext, setAutoPlayNext] = useState(false);
  const [question, setQuestion] = useState("");
  const [replyText, setReplyText] = useState<Record<number, string>>({});
  const [replyLink, setReplyLink] = useState<Record<number, string>>({});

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
  const totalVideos = activeLesson?.videos.length ?? 0;

  useEffect(() => {
    if (!activeLesson) return;
    setAskOpen(false);
    setDoubtsOpen(true);
    fetch(`${API_BASE_URL}/api/courses/lessons/${activeLesson.id}/doubts/`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setDoubts)
      .catch(() => setDoubts([]));
  }, [activeLesson?.id]);

  const toggleAskDoubt = () => {
    setAskOpen((isOpen) => {
      const nextOpen = !isOpen;
      if (nextOpen) {
        setTimeout(() => {
          document.getElementById("lesson-doubt-form")?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
          document.querySelector<HTMLTextAreaElement>("#lesson-doubt-form textarea")?.focus();
        }, 100);
      }
      return nextOpen;
    });
  };

  const isVideoDone = (lesson: LessonItem, videoId: number) =>
    lesson.is_completed || watchedVideoIds.has(videoId);

  const watchedCount = (lesson: LessonItem) =>
    lesson.videos.filter((v) => isVideoDone(lesson, v.id)).length;

  const selectVideo = (lessonId: number, videoIndex: number) => {
    setActiveLessonId(lessonId);
    setActiveVideoIndex(videoIndex);
    setAutoPlayNext(false);
  };

  const selectVideoIndex = (videoIndex: number) => {
    setActiveVideoIndex(videoIndex);
    setAutoPlayNext(false);
  };

  const handleVideoEnded = async () => {
    if (!activeLesson) return;

    if (!activeVideo || watchedRef.current.has(activeVideo.id)) return;
    watchedRef.current.add(activeVideo.id);
    setWatchedVideoIds(new Set(watchedRef.current));

    if (!activeLesson.is_completed) {
      const videos = activeLesson.videos;
      const remaining = videos.filter((video) => !watchedRef.current.has(video.id));
      if (remaining.length > 0) {
        const nextIndex = Array.from({ length: videos.length - 1 }, (_, offset) =>
          (activeVideoIndex + offset + 1) % videos.length,
        ).find((index) => !watchedRef.current.has(videos[index].id));
        if (nextIndex !== undefined) {
          setAutoPlayNext(true);
          setActiveVideoIndex(nextIndex);
        }
        toast.info(
          `Video done. ${remaining.length} more ${remaining.length === 1 ? "video" : "videos"} left in this lesson.`,
        );
        return;
      }
    }

    const session = getStoredSession();
    let completionSaved = activeLesson.is_completed;
    if (!activeLesson.is_completed && session?.tokens?.access) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/courses/lessons/${activeLesson.id}/complete/`, {
          method: "POST",
          headers: { Authorization: `Bearer ${session.tokens.access}` },
        });
        if (!res.ok) throw new Error("Lesson completion request failed.");
        completionSaved = true;
        setCourse((prev) =>
          prev
            ? {
              ...prev,
              lessons: prev.lessons.map((lesson) =>
                lesson.id === activeLesson.id ? { ...lesson, is_completed: true } : lesson,
              ),
            }
            : prev,
        );
      } catch {
        toast.error("Couldn't save lesson completion. Please try again.");
      }
    }

    if (completionSaved) {
      toast.success("All videos watched. Lesson completed!");
    } else {
      toast.info("All lesson videos finished. Moving to the next lesson.");
    }

    const activeLessonIndex =
      course?.lessons.findIndex((lesson) => lesson.id === activeLesson.id) ?? -1;
    const nextLesson = course?.lessons
      .slice(activeLessonIndex + 1)
      .find((lesson) => lesson.videos.length > 0);
    if (nextLesson?.videos[0]) {
      setAutoPlayNext(true);
      setActiveLessonId(nextLesson.id);
      setActiveVideoIndex(0);
    }
  };

  const handleToggleBookmark = async () => {
    if (!activeLesson) return;
    const session = getStoredSession();
    if (!session?.tokens?.access) {
      toast.error("Please log in to save lessons.");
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
      toast.success(data.bookmarked ? "Lesson saved for later" : "Removed from saved lessons");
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

  const activeLessonIndex = course?.lessons.findIndex((l) => l.id === activeLessonId) ?? -1;
  const doneInActive = activeLesson ? watchedCount(activeLesson) : 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard">
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Dashboard
              </Link>
            </Button>
            <h1 className="truncate text-sm font-semibold sm:text-base">{displayTitle}</h1>
          </div>
          
          {activeLesson && (
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant={activeLesson.is_bookmarked ? "default" : "outline"}
                size="sm"
                onClick={handleToggleBookmark}
                title="Save this lesson so you can find it quickly later"
                aria-pressed={!!activeLesson.is_bookmarked}
              >
                {activeLesson.is_bookmarked ? (
                  <BookmarkCheck className="mr-1.5 h-4 w-4" />
                ) : (
                  <Bookmark className="mr-1.5 h-4 w-4" />
                )}
                {activeLesson.is_bookmarked ? "Saved" : "Save lesson"}
              </Button>
              <Button
                size="sm"
                onClick={toggleAskDoubt}
                aria-expanded={askOpen}
                aria-controls="lesson-doubt-form"
              >
                <MessageSquarePlus className="mr-1.5 h-4 w-4" />
                Ask a Doubt
              </Button>
            </div>
          )}
          
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[1440px] min-w-0 gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className="min-w-0 space-y-6">
          <VideoPlayer
            key={`${activeLesson?.id ?? 0}-${activeVideo?.id ?? 0}`}
            title={activeVideo?.title ?? activeLesson?.title ?? displayTitle}
            src={activeVideo?.video_src}
            hlsSrc={activeVideo?.hls_src}
            captionsVtt={activeVideo?.captions_vtt}
            watermarkEmail={user?.email}
            autoPlay={autoPlayNext}
            onPlay={() => setAutoPlayNext(false)}
            onEnded={handleVideoEnded}
          />

          {activeLesson && (
            <div className="hidden space-y-4 rounded-xl border border-border bg-card p-5 shadow-soft lg:block">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">
                    Lesson {activeLessonIndex + 1} of {course?.lessons.length ?? 0}
                  </p>
                  <h2 className="truncate text-lg font-semibold">{activeLesson.title}</h2>
                  {totalVideos > 0 && (
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Now playing video {Math.min(activeVideoIndex + 1, totalVideos)} of{" "}
                      {totalVideos}
                      {activeVideo ? `: ${activeVideo.title}` : ""}
                    </p>
                  )}
                </div>
                {totalVideos > 1 && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={activeVideoIndex === 0}
                      onClick={() => selectVideoIndex(Math.max(0, activeVideoIndex - 1))}
                    >
                      <ChevronLeft className="mr-1 h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={activeVideoIndex >= totalVideos - 1}
                      onClick={() => selectVideoIndex(Math.min(totalVideos - 1, activeVideoIndex + 1))}
                    >
                      Next
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>

              {totalVideos > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {doneInActive} of {totalVideos} {totalVideos === 1 ? "video" : "videos"}{" "}
                      watched
                    </span>
                    {activeLesson.is_completed && (
                      <span className="flex items-center gap-1 font-medium text-success">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Lesson completed
                      </span>
                    )}
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${(doneInActive / totalVideos) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Watch every video in this lesson to complete it.
                  </p>
                </div>
              )}

              {totalVideos > 1 && (
                <div className="flex flex-wrap gap-2">
                  {activeLesson.videos.map((v, idx) => {
                    const done = isVideoDone(activeLesson, v.id);
                    return (
                      <Button
                        key={v.id}
                        size="sm"
                        variant={idx === activeVideoIndex ? "default" : "outline"}
                        onClick={() => selectVideoIndex(idx)}
                      >
                        {done ? (
                          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                        ) : (
                          <PlayCircle className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        {idx + 1}. {v.title}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>

        <div className="min-w-0 space-y-4">
        <aside className="h-fit rounded-xl border border-border bg-card p-4 shadow-soft">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-semibold">Lessons</h2>
            {course && course.lessons.length > 0 && (
              <span className="text-xs text-muted-foreground">
                {course.lessons.filter((l) => l.is_completed).length} of {course.lessons.length}{" "}
                completed
              </span>
            )}
          </div>
          {!course || course.lessons.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No published lessons yet. Add lessons in Admin â†’ Courses &amp; Lessons.
            </p>
          ) : (
            <div className="space-y-2">
              {course.lessons.map((l, idx) => {
                const isActive = l.id === activeLessonId;
                const count = l.videos.length;
                const done = watchedCount(l);
                return (
                  <div
                    key={l.id}
                    className={`rounded-lg border transition-colors ${isActive ? "border-primary/40 bg-primary/5" : "border-transparent"
                      }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectVideo(l.id, 0)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted/60"
                    >
                      <span className="min-w-0">
                        <span
                          className={`block truncate text-sm ${isActive ? "font-semibold text-primary" : "font-medium"}`}
                        >
                          {idx + 1}. {l.title}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {count} {count === 1 ? "video" : "videos"}
                          {count > 0 && ` · ${done}/${count} watched`}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        {l.is_bookmarked && (
                          <BookmarkCheck className="h-4 w-4 text-primary" aria-label="Saved" />
                        )}
                        {l.is_completed && (
                          <CheckCircle2 className="h-4 w-4 text-success" aria-label="Completed" />
                        )}
                      </span>
                    </button>

                    {count > 0 && (
                      <ul className="space-y-0.5 pb-2 pl-6 pr-2">
                        {l.videos.map((v, vIdx) => {
                          const playing = isActive && vIdx === activeVideoIndex;
                          const watched = isVideoDone(l, v.id);
                          return (
                            <li key={v.id}>
                              <button
                                type="button"
                                onClick={() => selectVideo(l.id, vIdx)}
                                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors ${playing
                                    ? "bg-primary/10 font-semibold text-primary"
                                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                                  }`}
                              >
                                {watched ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                                ) : (
                                  <PlayCircle className="h-3.5 w-3.5 shrink-0" />
                                )}
                                <span className="truncate">{v.title}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </aside>

          {activeLesson && (
            <div
              id="lesson-doubt-form"
              className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-soft"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">Lesson Doubts &amp; Discussion</h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDoubtsOpen((isOpen) => !isOpen)}
                  aria-expanded={doubtsOpen}
                >
                  {doubtsOpen ? (
                    <EyeOff className="mr-1.5 h-4 w-4" />
                  ) : (
                    <Eye className="mr-1.5 h-4 w-4" />
                  )}
                  {doubtsOpen ? "Hide list" : "Show list"}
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
                  <div className="flex items-center gap-2">
                    <Button type="submit" size="sm">
                      Post Doubt
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setQuestion("");
                        setAskOpen(false);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              )}

              {doubtsOpen && doubts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No doubts asked yet. Click "Ask a Doubt" to start a conversation.
                </p>
              ) : doubtsOpen ? (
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
                                          className="cursor-pointer text-destructive hover:opacity-80"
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
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
