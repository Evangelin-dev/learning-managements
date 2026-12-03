import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2, Upload } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader, StatusBadge } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createAdminCourse,
  createAdminLesson,
  deleteAdminLesson,
  deleteAdminLessonVideo,
  fetchAdminCourses,
  reorderAdminLessons,
  updateAdminLesson,
  uploadAdminLessonVideo,
  type CourseItem,
  type LessonItem,
} from "@/lib/admin";

export const Route = createFileRoute("/admin/courses/")({
  head: () => ({ meta: [{ title: "Courses & Lessons — Admin" }] }),
  component: AdminCoursesPage,
});

function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [showNewCourse, setShowNewCourse] = useState(false);
  const [loading, setLoading] = useState(true);

  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [newCourseSlug, setNewCourseSlug] = useState("");
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [editingLessonId, setEditingLessonId] = useState<number | null>(null);
  const [editingLessonTitle, setEditingLessonTitle] = useState("");

  const [videoLessonId, setVideoLessonId] = useState<number | null>(null);
  const [videoTitle, setVideoTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [captionsVtt, setCaptionsVtt] = useState(
    "WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nAuto-generated captions.",
  );
  const [uploading, setUploading] = useState(false);

  const reload = () => {
    setLoading(true);
    fetchAdminCourses()
      .then((list) => {
        setCourses(list);
        if (list.length > 0 && !selectedCourseId) {
          setSelectedCourseId(list[0].id);
        }
      })
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
  }, []);

  const course = courses.find((c) => c.id === selectedCourseId) ?? courses[0] ?? null;

  const handleCreateCourse = async (e: FormEvent) => {
    e.preventDefault();
    const title = newCourseTitle.trim();
    const slug =
      newCourseSlug.trim() ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    try {
      const created = await createAdminCourse({ slug, title });
      setCourses((prev) => [created, ...prev]);
      setSelectedCourseId(created.id);
      setNewCourseTitle("");
      setNewCourseSlug("");
      setShowNewCourse(false);
      toast.success("Course created.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create course.");
    }
  };

  const handleAddLesson = async (e: FormEvent) => {
    e.preventDefault();
    if (!course || !newLessonTitle.trim()) return;
    try {
      const created = await createAdminLesson(course.id, {
        title: newLessonTitle.trim(),
        is_published: true,
      });
      setCourses((prev) =>
        prev.map((c) => (c.id === course.id ? { ...c, lessons: [...c.lessons, created] } : c)),
      );
      setNewLessonTitle("");
      toast.success("Lesson added.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add lesson.");
    }
  };

  const handleSaveLessonTitle = async (lesson: LessonItem) => {
    if (!editingLessonTitle.trim()) return;
    try {
      const updated = await updateAdminLesson(lesson.id, { title: editingLessonTitle.trim() });
      setCourses((prev) =>
        prev.map((c) =>
          c.id === lesson.course
            ? { ...c, lessons: c.lessons.map((l) => (l.id === lesson.id ? updated : l)) }
            : c,
        ),
      );
      setEditingLessonId(null);
      toast.success("Lesson title updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update lesson.");
    }
  };

  const handleTogglePublish = async (lesson: LessonItem) => {
    try {
      const updated = await updateAdminLesson(lesson.id, { is_published: !lesson.is_published });
      setCourses((prev) =>
        prev.map((c) =>
          c.id === lesson.course
            ? { ...c, lessons: c.lessons.map((l) => (l.id === lesson.id ? updated : l)) }
            : c,
        ),
      );
      toast.success(updated.is_published ? "Lesson published" : "Lesson unpublished");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update publish status.");
    }
  };

  const handleMoveLesson = async (index: number, direction: -1 | 1) => {
    if (!course) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= course.lessons.length) return;
    const reordered = [...course.lessons];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIndex, 0, moved);
    try {
      const updatedLessons = await reorderAdminLessons(
        course.id,
        reordered.map((l) => l.id),
      );
      setCourses((prev) =>
        prev.map((c) => (c.id === course.id ? { ...c, lessons: updatedLessons } : c)),
      );
      toast.success("Lesson order updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reorder lessons.");
    }
  };

  const handleDeleteLesson = async (lesson: LessonItem) => {
    try {
      await deleteAdminLesson(lesson.id);
      setCourses((prev) =>
        prev.map((c) =>
          c.id === lesson.course
            ? { ...c, lessons: c.lessons.filter((l) => l.id !== lesson.id) }
            : c,
        ),
      );
      toast.success("Lesson deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete lesson.");
    }
  };

  const handleUploadVideo = async (e: FormEvent) => {
    e.preventDefault();
    if (!videoLessonId || !course) return;
    const fd = new FormData();
    fd.append("title", videoTitle.trim() || "Lesson Video");
    if (videoFile) fd.append("video_file", videoFile);
    if (videoUrl.trim()) fd.append("video_url", videoUrl.trim());
    fd.append("captions_vtt", captionsVtt);
    fd.append("is_published", "true");

    setUploading(true);
    try {
      const created = await uploadAdminLessonVideo(videoLessonId, fd);
      setCourses((prev) =>
        prev.map((c) =>
          c.id === course.id
            ? {
                ...c,
                lessons: c.lessons.map((l) =>
                  l.id === videoLessonId ? { ...l, videos: [...l.videos, created] } : l,
                ),
              }
            : c,
        ),
      );
      setVideoLessonId(null);
      setVideoTitle("");
      setVideoUrl("");
      setVideoFile(null);
      toast.success("Video uploaded to lesson.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload video.");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteVideo = async (lessonId: number, videoId: number) => {
    if (!course) return;
    try {
      await deleteAdminLessonVideo(videoId);
      setCourses((prev) =>
        prev.map((c) =>
          c.id === course.id
            ? {
                ...c,
                lessons: c.lessons.map((l) =>
                  l.id === lessonId
                    ? { ...l, videos: l.videos.filter((v) => v.id !== videoId) }
                    : l,
                ),
              }
            : c,
        ),
      );
      toast.success("Video deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete video.");
    }
  };

  if (loading) return <p className="text-sm text-muted-foreground">Loading courses...</p>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses & Lessons"
        description="Create courses, manage lessons, and attach one or multiple videos."
        action={
          <Button onClick={() => setShowNewCourse((v) => !v)}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Course
          </Button>
        }
      />

      {showNewCourse && (
        <form
          onSubmit={handleCreateCourse}
          className="max-w-lg space-y-4 rounded-xl border border-border bg-card p-6 shadow-soft"
        >
          <h2 className="font-semibold">Create New Course</h2>
          <div>
            <Label className="mb-1.5 block">Course Title</Label>
            <Input
              value={newCourseTitle}
              onChange={(e) => setNewCourseTitle(e.target.value)}
              placeholder="e.g. Options Trading Mastery"
              required
            />
          </div>
          <div>
            <Label className="mb-1.5 block">Course Slug (optional)</Label>
            <Input
              value={newCourseSlug}
              onChange={(e) => setNewCourseSlug(e.target.value)}
              placeholder="auto-generated from title if blank"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit">Create Course</Button>
            <Button type="button" variant="ghost" onClick={() => setShowNewCourse(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {courses.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {courses.map((c) => (
            <Button
              key={c.id}
              size="sm"
              variant={c.id === course?.id ? "default" : "outline"}
              onClick={() => setSelectedCourseId(c.id)}
            >
              {c.title}
            </Button>
          ))}
        </div>
      )}

      {!course ? (
        <form
          onSubmit={handleCreateCourse}
          className="max-w-lg space-y-4 rounded-xl border border-border bg-card p-6 shadow-soft"
        >
          <h2 className="font-semibold">Create Flagship Course</h2>
          <div>
            <Label className="mb-1.5 block">Course Title</Label>
            <Input
              value={newCourseTitle}
              onChange={(e) => setNewCourseTitle(e.target.value)}
              required
            />
          </div>
          <div>
            <Label className="mb-1.5 block">Course Slug</Label>
            <Input
              value={newCourseSlug}
              onChange={(e) => setNewCourseSlug(e.target.value)}
              required
            />
          </div>
          <Button type="submit">Create Course</Button>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-5 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">{course.title}</h2>
                <p className="text-xs text-muted-foreground">
                  Slug: {course.slug} · {course.lessons.length} lessons
                </p>
              </div>
              <StatusBadge status={course.status} />
            </div>

            <form onSubmit={handleAddLesson} className="mt-4 flex gap-2">
              <Input
                value={newLessonTitle}
                onChange={(e) => setNewLessonTitle(e.target.value)}
                placeholder="New lesson title..."
                required
              />
              <Button type="submit">
                <Plus className="mr-1.5 h-4 w-4" />
                Add Lesson
              </Button>
            </form>
          </div>

          <div className="space-y-3">
            {course.lessons.map((lesson, idx) => (
              <div
                key={lesson.id}
                className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-soft"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-muted-foreground">#{idx + 1}</span>
                    {editingLessonId === lesson.id ? (
                      <div className="flex items-center gap-2">
                        <Input
                          value={editingLessonTitle}
                          onChange={(e) => setEditingLessonTitle(e.target.value)}
                          className="h-8 w-64"
                        />
                        <Button size="sm" onClick={() => handleSaveLessonTitle(lesson)}>
                          Save
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingLessonId(null)}>
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLessonId(lesson.id);
                          setEditingLessonTitle(lesson.title);
                        }}
                        className="font-semibold hover:text-primary hover:underline"
                      >
                        {lesson.title}
                      </button>
                    )}
                    <StatusBadge status={lesson.is_published ? "published" : "draft"} />
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={idx === 0}
                      onClick={() => handleMoveLesson(idx, -1)}
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={idx === course.lessons.length - 1}
                      onClick={() => handleMoveLesson(idx, 1)}
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleTogglePublish(lesson)}>
                      {lesson.is_published ? (
                        <>
                          <EyeOff className="mr-1.5 h-3.5 w-3.5" />
                          Unpublish
                        </>
                      ) : (
                        <>
                          <Eye className="mr-1.5 h-3.5 w-3.5" />
                          Publish
                        </>
                      )}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setVideoLessonId(lesson.id)}>
                      <Upload className="mr-1.5 h-3.5 w-3.5" />
                      Add Video
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDeleteLesson(lesson)}
                      aria-label="Delete lesson"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>

                {lesson.videos.length > 0 && (
                  <div className="space-y-1.5 border-t border-border pt-2">
                    {lesson.videos.map((v, vIdx) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-sm"
                      >
                        <span>
                          Video {vIdx + 1}: <strong>{v.title}</strong>
                        </span>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDeleteVideo(lesson.id, v.id)}
                          aria-label="Delete video"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {videoLessonId === lesson.id && (
                  <form
                    onSubmit={handleUploadVideo}
                    className="space-y-3 rounded-lg border border-primary/30 bg-background p-4"
                  >
                    <p className="text-sm font-semibold">Add Video to "{lesson.title}"</p>
                    <Input
                      value={videoTitle}
                      onChange={(e) => setVideoTitle(e.target.value)}
                      placeholder="Video title"
                      required
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label className="mb-1 block text-xs">Upload Video File</Label>
                        <Input
                          type="file"
                          accept="video/*"
                          onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                        />
                      </div>
                      <div>
                        <Label className="mb-1 block text-xs">Or Video URL</Label>
                        <Input
                          type="url"
                          value={videoUrl}
                          onChange={(e) => setVideoUrl(e.target.value)}
                          placeholder="https://..."
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="mb-1 block text-xs">Captions (WebVTT — Editable)</Label>
                      <Textarea
                        rows={3}
                        value={captionsVtt}
                        onChange={(e) => setCaptionsVtt(e.target.value)}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" size="sm" disabled={uploading}>
                        {uploading ? "Uploading..." : "Save Video"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setVideoLessonId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
