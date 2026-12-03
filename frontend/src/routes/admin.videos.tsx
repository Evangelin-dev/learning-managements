import { createFileRoute } from "@tanstack/react-router";
import { Video } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { EmptyState, PageHeader, StatusBadge } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { fetchAdminCourses, updateAdminLessonVideo, type LessonVideoItem } from "@/lib/admin";

export const Route = createFileRoute("/admin/videos")({
  head: () => ({ meta: [{ title: "Video Management — Admin" }] }),
  component: AdminVideosPage,
});

type VideoWithLesson = LessonVideoItem & { lessonTitle: string };

function AdminVideosPage() {
  const [videos, setVideos] = useState<VideoWithLesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCaptions, setEditCaptions] = useState("");
  const [replaceFile, setReplaceFile] = useState<File | null>(null);

  useEffect(() => {
    fetchAdminCourses()
      .then((courses) => {
        const flat: VideoWithLesson[] = courses.flatMap((c) =>
          c.lessons.flatMap((l) => l.videos.map((v) => ({ ...v, lessonTitle: l.title }))),
        );
        setVideos(flat);
      })
      .catch(() => setVideos([]))
      .finally(() => setLoading(false));
  }, []);

  const startEdit = (v: VideoWithLesson) => {
    setEditingId(v.id);
    setEditTitle(v.title);
    setEditCaptions(v.captions_vtt);
    setReplaceFile(null);
  };

  const saveEdit = async (videoId: number) => {
    const fd = new FormData();
    fd.append("title", editTitle.trim());
    fd.append("captions_vtt", editCaptions);
    if (replaceFile) fd.append("video_file", replaceFile);

    try {
      const updated = await updateAdminLessonVideo(videoId, fd);
      setVideos((prev) => prev.map((v) => (v.id === videoId ? { ...v, ...updated } : v)));
      setEditingId(null);
      toast.success("Video & captions updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update video.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Video Management"
        description="Replace videos and edit auto-generated captions (WebVTT)."
      />

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading videos...</p>
      ) : videos.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No videos uploaded yet"
          description="Go to Courses & Lessons to add videos to a lesson."
        />
      ) : (
        <div className="space-y-3">
          {videos.map((v) => (
            <div key={v.id} className="rounded-xl border border-border bg-card p-4 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{v.title}</p>
                  <p className="text-xs text-muted-foreground">Lesson: {v.lessonTitle}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={v.is_published ? "published" : "draft"} />
                  <Button size="sm" variant="outline" onClick={() => startEdit(v)}>
                    Edit / Replace
                  </Button>
                </div>
              </div>

              {editingId === v.id && (
                <div className="mt-4 space-y-3 border-t border-border pt-4">
                  <div>
                    <Label className="mb-1 block text-xs">Video Title</Label>
                    <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">Replace Video File (optional)</Label>
                    <Input
                      type="file"
                      accept="video/*"
                      onChange={(e) => setReplaceFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">Captions (WebVTT)</Label>
                    <Textarea
                      rows={4}
                      value={editCaptions}
                      onChange={(e) => setEditCaptions(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => saveEdit(v.id)}>
                      Save Changes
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
