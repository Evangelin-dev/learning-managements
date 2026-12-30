import { createFileRoute } from "@tanstack/react-router";
import { Copy, KeyRound, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";
import { EmptyState, PageHeader, StatusBadge } from "@/components/dashboard/common";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  fetchAdminAccessKeys,
  fetchAdminCourses,
  generateAdminAccessKey,
  type AccessKeyItem,
  type CourseItem,
} from "@/lib/admin";
import { formatDate } from "@/lib/data";

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const Route = createFileRoute("/admin/access-keys")({
  head: () => ({ meta: [{ title: "Access Keys — Admin" }] }),
  component: AdminAccessKeysPage,
});

function AdminAccessKeysPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [keys, setKeys] = useState<AccessKeyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    Promise.all([fetchAdminCourses(), fetchAdminAccessKeys()])
      .then(([cList, kList]) => {
        setCourses(cList);
        if (cList.length > 0) setSelectedSlug(cList[0].slug);
        setKeys(kList);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleGenerate = async () => {
    if (!selectedSlug) return;
    setGenerating(true);
    try {
      const created = await generateAdminAccessKey(selectedSlug);
      setKeys((prev) => [created, ...prev]);
      toast.success(`Generated key: ${created.code}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate key.");
    } finally {
      setGenerating(false);
    }
  };

  const copyCode = (code: string) => {
    void navigator.clipboard.writeText(code);
    toast.success("Key copied!");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Access Keys"
        description="Generate one-time course unlock keys for students before Razorpay goes live."
      />

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-5 shadow-soft">
        <Select value={selectedSlug} onValueChange={setSelectedSlug}>
          <SelectTrigger className="w-72 bg-surface">
            <SelectValue placeholder="Select a course" />
          </SelectTrigger>
          <SelectContent>
            {courses.map((c) => (
              <SelectItem key={c.id} value={c.slug}>
                {c.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={handleGenerate} disabled={generating || !selectedSlug}>
          <Plus className="mr-1.5 h-4 w-4" />
          {generating ? "Generating..." : "Generate One-Time Key"}
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading keys...</p>
      ) : keys.length === 0 ? (
        <EmptyState icon={KeyRound} title="No access keys generated yet" />
      ) : (
        <div className="space-y-2">
          {keys.map((k) => (
            <div
              key={k.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-soft"
            >
              <div>
                <div className="flex items-center gap-2">
                  <code className="rounded bg-muted px-2 py-1 font-mono text-sm font-bold">
                    {k.code}
                  </code>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={() => copyCode(k.code)}
                    aria-label="Copy key"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Course: {k.course_title} · Created {formatDate(k.created_at)}
                  {k.is_used && k.used_by_name
                    ? ` · Redeemed by ${k.used_by_name} (${k.used_by_email})`
                    : k.is_used && k.used_by_email
                      ? ` · Redeemed by ${k.used_by_email}`
                      : ""}
                </p>
                {k.is_used && k.disclaimer_accepted && (
                  <p className="mt-1 text-xs font-medium text-success">
                    Disclaimer accepted · v{k.disclaimer_version} ·{" "}
                    {k.disclaimer_accepted_at
                      ? formatDateTime(k.disclaimer_accepted_at)
                      : "Date/time unavailable"}
                  </p>
                )}
              </div>
              <StatusBadge status={k.is_used ? "inactive" : "active"} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
