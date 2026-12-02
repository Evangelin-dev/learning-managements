import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/dashboard/common";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({ meta: [{ title: "Settings — Admin" }] }),
  component: AdminSettingsPage,
});

function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Platform configuration and payment gateway status."
      />

      <div className="grid max-w-2xl gap-4">
        <div className="rounded-xl border border-border bg-card p-6 shadow-soft">
          <h2 className="font-semibold">Payment Gateway (Razorpay)</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Razorpay integration will be connected here for live course checkout and automated order
            verification.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-soft">
          <h2 className="font-semibold">Video Player Defaults</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>
              Captions are always enabled by default (editable per video in Video Management).
            </li>
            <li>Supported speeds: 0.5x, 0.75x, 1x (default), 1.15x, 1.25x, 1.5x, 1.75x, 2x.</li>
            <li>Lessons are unlocked in any order and auto-complete when watched fully.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
