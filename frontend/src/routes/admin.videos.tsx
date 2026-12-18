import { createFileRoute } from "@tanstack/react-router";
import { Play, Trash2, Video } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { ConfirmDialog, EmptyState, PageHeader, StatusBadge } from "@/components/dashboard/common";
import { VideoPlayer } from "@/components/VideoPlayer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteAdminLessonVideo,
  fetchAdminCourses,
  generateVideoCaptions,
  updateAdminLessonVideo,
  type CourseItem,
  type LessonVideoItem,
} from "@/lib/admin";

export const Route = createFileRoute("/admin/videos")({
  head: () => ({ meta: [{ title: "Video Management — Admin" }] }),
  component: AdminVideosPage,
});

type VideoWithContext = LessonVideoItem & {
  courseId: number;
  courseTitle: string;
  lessonTitle: string;
};

function AdminVideosPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "course">("newest");
  const [previewId, setPreviewId] = useState<number | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCaptions, setEditCaptions] = useState("");
  const [generatingId, setGeneratingId] = useState<number | null>(null);
  const [replaceFile, setReplaceFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  useEffect(() => {
    fetchAdminCourses()
      .then(setCourses)
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  }, []);

  const allVideos: VideoWithContext[] = courses.flatMap((c) =>
    c.lessons.flatMap((l) =>
      l.videos.map((v) => ({
        ...v,
        courseId: c.id,
        courseTitle: c.title,
        lessonTitle: l.title,
      })),
    ),
  );

  const filteredVideos =
    selectedCourseId === "all"
      ? allVideos
      : allVideos.filter((v) => String(v.courseId) === selectedCourseId);

  const videos = [...filteredVideos].sort((a, b) => {
    if (sortOrder === "oldest") return a.id - b.id;
    if (sortOrder === "course") return a.courseTitle.localeCompare(b.courseTitle) || b.id - a.id;
    return b.id - a.id;
  });

  const startEdit = (v: VideoWithContext) => {
    setEditingId(v.id);
    setEditTitle(v.title);
    setEditCaptions(v.captions_vtt);
    setReplaceFile(null);
    setThumbnailFile(null);
  };

  const saveEdit = async (videoId: number) => {
    const fd = new FormData();
    fd.append("title", editTitle.trim());
    fd.append("captions_vtt", editCaptions);
    if (replaceFile) fd.append("video_file", replaceFile);
    if (thumbnailFile) fd.append("thumbnail", thumbnailFile);

    try {
      const updated = await updateAdminLessonVideo(videoId, fd);
      setCourses((prev) =>
        prev.map((c) => ({
          ...c,
          lessons: c.lessons.map((l) => ({
            ...l,
            videos: l.videos.map((v) => (v.id === videoId ? { ...v, ...updated } : v)),
          })),
        })),
      );
      setEditingId(null);
      toast.success("Video, thumbnail & captions updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update video.");
    }
  };

  function load() {
    throw new Error("Function not implemented.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Video Management"
        description="Filter by course, preview uploaded videos, upload thumbnails, and edit captions."
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-soft">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Course
          </span>
          <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
            <SelectTrigger className="w-64 bg-surface">
              <SelectValue placeholder="Filter by course" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All courses ({allVideos.length})</SelectItem>
              {courses.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="ml-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Sort
          </span>
          <Select
            value={sortOrder}
            onValueChange={(v) => setSortOrder(v as "newest" | "oldest" | "course")}
          >
            <SelectTrigger className="w-44 bg-surface">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="oldest">Oldest first</SelectItem>
              <SelectItem value="course">Course (A–Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <span className="text-xs text-muted-foreground">
          Showing <strong>{videos.length}</strong> video{videos.length === 1 ? "" : "s"}
        </span>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading videos...</p>
      ) : videos.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No videos uploaded yet"
          description="Go to Courses & Lessons to add videos to a lesson."
        />
      ) : (
        <div className="space-y-4">
          {videos.map((v) => (
            <div key={v.id} className="rounded-xl border border-border bg-card p-4 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {v.thumbnail_src ? (
                    <img
                      src={v.thumbnail_src}
                      alt={v.title}
                      loading="lazy"
                      className="h-14 w-24 rounded-lg border border-border bg-muted object-cover object-center"
                    />
                  ) : (
                    <div className="grid h-14 w-24 place-items-center rounded-lg border border-dashed border-border bg-muted/40 text-muted-foreground">
                      <Video className="h-5 w-5" />
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-foreground">{v.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <span className="font-medium text-primary">{v.courseTitle}</span> · Lesson:{" "}
                      {v.lessonTitle}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={v.is_published ? "published" : "draft"} />
                  {v.video_src && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPreviewId(previewId === v.id ? null : v.id)}
                    >
                      <Play className="mr-1.5 h-3.5 w-3.5" />
                      {previewId === v.id ? "Hide" : "Preview"}
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => startEdit(v)}>
                    Edit / Replace
                  </Button>
                  <ConfirmDialog
                    trigger={
                      <Button size="sm" variant="ghost" aria-label="Delete video">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    }
                    title="Delete video?"
                    description={`Permanently delete "${v.title}" from ${v.lessonTitle}?`}
                    confirmLabel="Delete"
                    onConfirm={async () => {
                      try {
                        await deleteAdminLessonVideo(v.id);
                        setCourses((prev) =>
                          prev.map((c) => ({
                            ...c,
                            lessons: c.lessons.map((l) => ({
                              ...l,
                              videos: l.videos.filter((vid) => vid.id !== v.id),
                            })),
                          })),
                        );
                        toast.success("Video deleted.");
                      } catch (err) {
                        toast.error(err instanceof Error ? err.message : "Failed to delete video");
                      }
                    }}
                  />
                </div>
              </div>

              {previewId === v.id && v.video_src && (
                <div className="mt-4 max-w-2xl">
                  <VideoPlayer
                    title={v.title}
                    src={v.video_src}
                    hlsSrc={v.hls_src}
                    captionsVtt={v.captions_vtt}
                  />
                </div>
              )}

              {editingId === v.id && (
                <div className="mt-4 space-y-3 border-t border-border pt-4">
                  <div>
                    <Label className="mb-1 block text-xs">Video Title</Label>
                    <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label className="mb-1 block text-xs">Replace Video File (optional)</Label>
                      <Input
                        type="file"
                        accept="video/*"
                        onChange={(e) => setReplaceFile(e.target.files?.[0] || null)}
                      />
                    </div>
                    <div>
                      <Label className="mb-1 block text-xs">Upload Thumbnail (optional)</Label>
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">Captions (WebVTT)</Label>
                    <Textarea
                      rows={4}
                      value={editCaptions}
                      onChange={(e) => setEditCaptions(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => saveEdit(v.id)}>
                      Save Changes
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={generatingId === v.id}
                      onClick={async () => {
                        setGeneratingId(v.id);
                        try {
                          const updated = await generateVideoCaptions(v.id);
                          setEditCaptions(updated.captions_vtt);
                          await load();
                          toast.success("Captions generated.");
                        } catch (err) {
                          toast.error(err instanceof Error ? err.message : "Failed to generate captions");
                        } finally {
                          setGeneratingId(null);
                        }
                      }}
                    >
                      {generatingId === v.id ? "Generating..." : "Generate Captions"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
