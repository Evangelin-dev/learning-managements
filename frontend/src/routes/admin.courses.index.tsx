import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "@/lib/toast";
import { ConfirmDialog, PageHeader, StatusBadge } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createAdminCourse,
  createAdminLesson,
  deleteAdminCourse,
  deleteAdminLesson,
  deleteAdminLessonVideo,
  fetchAdminCourses,
  reorderAdminLessons,
  updateAdminCourse,
  updateAdminLesson,
  generateCaptionsPreview,
  presignAdminLessonVideo,
  uploadAdminLessonVideoWithProgress,
  uploadFileToS3WithProgress,
  type UploadProgress,
  uploadAdminCourseThumbnail,
  type CourseItem,
  type LessonItem,
} from "@/lib/admin";

export const Route = createFileRoute("/admin/courses/")({
  head: () => ({ meta: [{ title: "Courses & Lessons â€” Admin" }] }),
  component: AdminCoursesPage,
});

function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [showNewCourse, setShowNewCourse] = useState(false);
  const [editingCourse, setEditingCourse] = useState(false);
  const [editCourseTitle, setEditCourseTitle] = useState("");
  const [editCourseSlug, setEditCourseSlug] = useState("");
  const [editCourseSubtitle, setEditCourseSubtitle] = useState("");
  const [editCourseDescription, setEditCourseDescription] = useState("");
  const [editCoursePrice, setEditCoursePrice] = useState("4999");
  const [editCourseDiscount, setEditCourseDiscount] = useState("1999");
  const [loading, setLoading] = useState(true);

  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [newCourseSlug, setNewCourseSlug] = useState("");
  const [newCourseSubtitle, setNewCourseSubtitle] = useState("");
  const [newCourseDescription, setNewCourseDescription] = useState("");
  const [newCoursePrice, setNewCoursePrice] = useState("4999");
  const [newCourseDiscount, setNewCourseDiscount] = useState("1999");
  const [newCourseThumbnail, setNewCourseThumbnail] = useState<File | null>(null);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [editCourseThumbnail, setEditCourseThumbnail] = useState<File | null>(null);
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
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const [generatingCaptions, setGeneratingCaptions] = useState(false);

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
      const created = await createAdminCourse({
        slug,
        title,
        subtitle: newCourseSubtitle.trim(),
        description: newCourseDescription.trim(),
        price: Number(newCoursePrice) || 0,
        discount_price: Number(newCourseDiscount) || 0,
      });
      setCourses((prev) => [created, ...prev]);
      setSelectedCourseId(created.id);
      setNewCourseTitle("");
      setNewCourseSlug("");
      setNewCourseSubtitle("");
      setNewCourseDescription("");
      setNewCourseThumbnail(null);
      setShowNewCourse(false);

      if (newCourseThumbnail) {
        try {
          await uploadAdminCourseThumbnail(created.id, newCourseThumbnail);
          setCourses(await fetchAdminCourses());
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Could not upload the thumbnail.";
          toast.error(`Course created, but thumbnail upload failed: ${message}`);
          return;
        }
      }
      toast.success("Course created.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create course.");
    }
  };

  const handleUpdateCourse = async (e: FormEvent) => {
    e.preventDefault();
    if (!course) return;
    try {
      const updated = await updateAdminCourse(course.id, {
        title: editCourseTitle.trim(),
        slug: editCourseSlug.trim(),
        subtitle: editCourseSubtitle.trim(),
        description: editCourseDescription.trim(),
        price: Number(editCoursePrice) || 0,
        discount_price: Number(editCourseDiscount) || 0,
      });
      setCourses((prev) => prev.map((c) => (c.id === course.id ? { ...c, ...updated } : c)));
      if (editCourseThumbnail) {
        try {
          await uploadAdminCourseThumbnail(course.id, editCourseThumbnail);
          setCourses(await fetchAdminCourses());
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Could not upload the thumbnail.";
          toast.error(`Course details saved, but thumbnail replacement failed: ${message}`);
          return;
        }
        setEditCourseThumbnail(null);
      }
      setEditingCourse(false);
      toast.success("Course updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update course.");
    }
  };

  const handleToggleCoursePublish = async () => {
    if (!course) return;
    const nextStatus = course.status === "published" ? "draft" : "published";
    try {
      const updated = await updateAdminCourse(course.id, { status: nextStatus });
      setCourses((prev) => prev.map((c) => (c.id === course.id ? { ...c, ...updated } : c)));
      toast.success(
        updated.status === "published" ? "Course published" : "Course unpublished (draft)",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update course status.");
    }
  };

  const handleDeleteCourse = async () => {
    if (!course) return;
    try {
      await deleteAdminCourse(course.id);
      const remaining = courses.filter((c) => c.id !== course.id);
      setCourses(remaining);
      setSelectedCourseId(remaining[0]?.id ?? null);
      toast.success("Course deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete course.");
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

    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploading(true);
    setUploadProgress({ loaded: 0, total: videoFile?.size ?? 0, percent: 0 });
    try {
      let created;
      if (videoFile) {
        const presign = await presignAdminLessonVideo(
          videoLessonId,
          videoFile.name,
          videoFile.type || "video/mp4",
        );
        if (presign.use_s3 && presign.upload_url && presign.key) {
          await uploadFileToS3WithProgress(
            presign.upload_url,
            videoFile,
            setUploadProgress,
            controller.signal,
          );
          fd.delete("video_file");
          fd.append("video_key", presign.key);
          created = await uploadAdminLessonVideoWithProgress(
            videoLessonId,
            fd,
            setUploadProgress,
            controller.signal,
          );
        } else {
          created = await uploadAdminLessonVideoWithProgress(
            videoLessonId,
            fd,
            setUploadProgress,
            controller.signal,
          );
        }
      } else {
        created = await uploadAdminLessonVideoWithProgress(
          videoLessonId,
          fd,
          setUploadProgress,
          controller.signal,
        );
      }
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
      uploadAbortRef.current = null;
      setUploading(false);
      setUploadProgress(null);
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
        actions={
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
          <div className="grid gap-3 sm:grid-cols-2">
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
              <Label className="mb-1.5 block">Course Slug (SEO URL, optional)</Label>
              <Input
                value={newCourseSlug}
                onChange={(e) => setNewCourseSlug(e.target.value)}
                placeholder="auto-generated from title if blank"
              />
            </div>
            <div>
              <Label className="mb-1.5 block">Price</Label>
              <Input
                type="number"
                value={newCoursePrice}
                onChange={(e) => setNewCoursePrice(e.target.value)}
              />
            </div>
            <div>
              <Label className="mb-1.5 block">Discount Price</Label>
              <Input
                type="number"
                value={newCourseDiscount}
                onChange={(e) => setNewCourseDiscount(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label className="mb-1.5 block">Short Subtitle</Label>
            <Input
              value={newCourseSubtitle}
              onChange={(e) => setNewCourseSubtitle(e.target.value)}
              placeholder="Short 1-2 line summary for SEO & course header"
            />
          </div>
          <div>
            <Label className="mb-1.5 block">Description</Label>
            <Textarea
              rows={3}
              value={newCourseDescription}
              onChange={(e) => setNewCourseDescription(e.target.value)}
              placeholder="Full course description..."
            />
          </div>
          <CourseThumbnailPicker
            imageUrl=""
            onChange={setNewCourseThumbnail}
          />
          <div className="flex gap-2">
            <Button type="submit">Create Course</Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setShowNewCourse(false);
                setNewCourseThumbnail(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {courses.map((c) => (
            <Button
              key={c.id}
              size="sm"
              variant={c.id === course?.id ? "default" : "outline"}
              onClick={() => {
                setSelectedCourseId(c.id);
                setEditingCourse(false);
              }}
            >
              {c.title}
            </Button>
          ))}
        </div>
      </div>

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
          <CourseThumbnailPicker
            imageUrl=""
            onChange={setNewCourseThumbnail}
          />
          <Button type="submit">Create Course</Button>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-5 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">{course.title}</h2>
                <p className="text-xs text-muted-foreground">
                  Slug: {course.slug} Â· {course.lessons.length} lessons
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={course.status} />
                <Button size="sm" variant="outline" onClick={handleToggleCoursePublish}>
                  {course.status === "published" ? (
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
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditCourseTitle(course.title);
                    setEditCourseSlug(course.slug);
                    setEditCourseSubtitle(course.subtitle || "");
                    setEditCourseDescription(course.description || "");
                    setEditCoursePrice(String(course.price));
                    setEditCourseDiscount(String(course.discount_price));
                    setEditCourseThumbnail(null);
                    setEditingCourse((v) => !v);
                  }}
                >
                  Edit Course
                </Button>
                <ConfirmDialog
                  trigger={
                    <Button size="sm" variant="ghost" className="text-destructive">
                      Delete
                    </Button>
                  }
                  title="Delete course?"
                  description={`Permanently delete "${course.title}" and all its lessons and videos?`}
                  confirmLabel="Delete"
                  onConfirm={handleDeleteCourse}
                />
              </div>
            </div>

            {editingCourse && (
              <form
                onSubmit={handleUpdateCourse}
                className="mt-4 space-y-3 rounded-lg border border-border bg-background p-4"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label className="mb-1 block text-xs">Title</Label>
                    <Input
                      value={editCourseTitle}
                      onChange={(e) => setEditCourseTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">Slug (SEO URL)</Label>
                    <Input
                      value={editCourseSlug}
                      onChange={(e) => setEditCourseSlug(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">Price</Label>
                    <Input
                      type="number"
                      value={editCoursePrice}
                      onChange={(e) => setEditCoursePrice(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">Discount Price</Label>
                    <Input
                      type="number"
                      value={editCourseDiscount}
                      onChange={(e) => setEditCourseDiscount(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <Label className="mb-1 block text-xs">Short Subtitle</Label>
                  <Input
                    value={editCourseSubtitle}
                    onChange={(e) => setEditCourseSubtitle(e.target.value)}
                    placeholder="Short 1-2 line summary for SEO & course header"
                  />
                </div>
                <div>
                  <Label className="mb-1 block text-xs">Description</Label>
                  <Textarea
                    rows={3}
                    value={editCourseDescription}
                    onChange={(e) => setEditCourseDescription(e.target.value)}
                    placeholder="Full course description..."
                  />
                </div>
                <CourseThumbnailPicker
                  imageUrl={course.thumbnail_url}
                  onChange={setEditCourseThumbnail}
                />
                <div className="flex gap-2">
                  <Button type="submit" size="sm">
                    Save Course
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditingCourse(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}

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
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={uploading}
                      onClick={() => setVideoLessonId(lesson.id)}
                    >
                      <Upload className="mr-1.5 h-3.5 w-3.5" />
                      Add Video
                    </Button>
                    <ConfirmDialog
                      trigger={
                        <Button size="icon" variant="ghost" aria-label="Delete lesson">
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      }
                      title="Delete lesson?"
                      description={`Permanently delete "${lesson.title}" and all its videos?`}
                      confirmLabel="Delete"
                      onConfirm={() => handleDeleteLesson(lesson)}
                    />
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
                        <ConfirmDialog
                          trigger={
                            <Button size="icon" variant="ghost" aria-label="Delete video">
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          }
                          title="Delete video?"
                          description={`Permanently delete "${v.title}" from ${lesson.title}?`}
                          confirmLabel="Delete"
                          onConfirm={() => handleDeleteVideo(lesson.id, v.id)}
                        />
                      </div>
                    ))}
                  </div>
                )}

              </div>
            ))}
          </div>
        </div>
      )}
      <Dialog open={videoLessonId !== null} onOpenChange={(open) => { if (!open && !uploading) setVideoLessonId(null); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add Video to "{course?.lessons.find((l) => l.id === videoLessonId)?.title ?? "Lesson"}"</DialogTitle>
          </DialogHeader>
                  <form
                    onSubmit={handleUploadVideo}
                    className="space-y-3"
                  >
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
                      <Label className="mb-1 block text-xs">Captions (WebVTT â€” Editable)</Label>
                      <Textarea
                        rows={3}
                        value={captionsVtt}
                        onChange={(e) => setCaptionsVtt(e.target.value)}
                      />
                    </div>
                    {uploading && uploadProgress && (
                      <div className="space-y-1.5 rounded-lg border border-border bg-muted/30 p-3">
                        <div className="flex items-center justify-between text-xs font-medium">
                          <span>
                            {uploadProgress.percent >= 100
                              ? "Processing captions & saving to S3..."
                              : "Uploading video..."}
                          </span>
                          <span>
                            {uploadProgress.percent}%
                            {uploadProgress.total > 0
                              ? ` Â· ${(uploadProgress.loaded / 1048576).toFixed(1)} MB / ${(uploadProgress.total / 1048576).toFixed(1)} MB`
                              : ""}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full bg-primary transition-all duration-200"
                            style={{ width: `${uploadProgress.percent}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" size="sm" disabled={uploading}>
                        {uploading
                          ? `Uploading (${uploadProgress?.percent ?? 0}%)...`
                          : "Save Video"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={generatingCaptions || (!videoFile && !videoUrl.trim())}
                        onClick={async () => {
                          const fd = new FormData();
                          if (videoFile) fd.append("video_file", videoFile);
                          if (videoUrl.trim()) fd.append("video_url", videoUrl.trim());
                          setGeneratingCaptions(true);
                          try {
                            const res = await generateCaptionsPreview(fd);
                            setCaptionsVtt(res.captions_vtt);
                            toast.success("Captions generated.");
                          } catch (err) {
                            toast.error(
                              err instanceof Error ? err.message : "Failed to generate captions",
                            );
                          } finally {
                            setGeneratingCaptions(false);
                          }
                        }}
                      >
                        {generatingCaptions ? "Generating..." : "Generate Captions"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          uploadAbortRef.current?.abort();
                          setVideoLessonId(null);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CourseThumbnailPicker({
  imageUrl,
  onChange,
}: {
  imageUrl: string;
  onChange: (file: File | null) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>();

  useEffect(() => {
    if (!file) {
      setPreviewUrl(undefined);
      return;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFileChange = (nextFile?: File) => {
    if (!nextFile) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(nextFile.type)) {
      toast.error("Only JPG, PNG and WEBP images are allowed.");
      return;
    }
    if (nextFile.size > 5 * 1024 * 1024) {
      toast.error("Thumbnail size must not exceed 5 MB.");
      return;
    }

    setFile(nextFile);
    onChange(nextFile);
  };

  const image = previewUrl || imageUrl;

  return (
    <div className="space-y-2">
      <Label className="mb-1.5 block">Course Thumbnail</Label>
      {image && (
        <img
          src={image}
          alt="Course thumbnail preview"
          className="aspect-video w-full max-w-sm rounded-md border border-border object-cover"
        />
      )}
      <Input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          handleFileChange(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <p className="text-xs text-muted-foreground">
        JPG, PNG or WEBP. Maximum 5 MB. Select a new file to replace the current thumbnail.
      </p>
      {file && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            setFile(null);
            onChange(null);
          }}
        >
          Remove selected image
        </Button>
      )}
    </div>
  );
}
