import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Monitor, Smartphone } from "lucide-react";

import { usePreviewDraft } from "@/components/admin/preview-context";
import { BioPage } from "@/components/bio-page";
import { Skeleton } from "@/components/ui/skeleton";
import { profileQuery, linksQuery, productsQuery } from "@/hooks/use-admin";
import type { BioData, ProductItem } from "@/lib/types";

function PreviewSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="mx-auto h-24 w-24 rounded-full" />
      <Skeleton className="mx-auto h-5 w-40" />
      <Skeleton className="mx-auto h-4 w-56" />
      <Skeleton className="h-12 w-full rounded-2xl" />
      <Skeleton className="h-12 w-full rounded-2xl" />
      <Skeleton className="h-12 w-full rounded-2xl" />
    </div>
  );
}

/**
 * Live preview of the public bio page. Shows saved data merged with the
 * in-progress draft that editor pages push while the user types.
 */
export function PreviewPanel() {
  const { data: profileData, isLoading: profileLoading } = useQuery(profileQuery);
  const { data: links } = useQuery(linksQuery);
  const { data: products } = useQuery(productsQuery);
  const { draft } = usePreviewDraft();
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");

  if (profileLoading || !profileData) {
    return (
      <div>
        <PreviewHeader device={device} setDevice={setDevice} disabled />
        <div className="rounded-3xl border bg-white p-6">
          <PreviewSkeleton />
        </div>
      </div>
    );
  }

  const profile = { ...profileData.profile, ...draft.profile };
  const avatarUrl = draft.avatarUrl !== undefined ? draft.avatarUrl : profileData.avatarUrl;
  const backgroundVideoUrl = draft.backgroundVideoUrl !== undefined ? draft.backgroundVideoUrl : profileData.backgroundVideoUrl;
  const data: BioData = {
    profile,
    links: (links ?? []).filter((l) => l.is_active),
    products: ((products ?? []) as (ProductItem & { imageUrl: string | null })[])
      .filter((p) => p.is_active)
      .map((p) => ({ ...p, image_url: p.imageUrl })),
    avatarUrl,
    backgroundVideoUrl,
  };

  return (
    <div>
      <PreviewHeader device={device} setDevice={setDevice} />
      <div
        className={
          device === "mobile"
            ? "mx-auto h-[720px] w-full max-w-[390px] overflow-hidden rounded-[2rem] border-[6px] border-foreground/10 bg-white shadow-lift"
            : "h-[720px] w-full overflow-hidden rounded-2xl border bg-white shadow-card"
        }
      >
        <div className="no-scrollbar h-full overflow-y-auto">
          <BioPage data={data} interactive={false} />
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Preview langsung — berubah saat Anda mengedit. Klik tautan di preview dinonaktifkan.
      </p>
    </div>
  );
}

function PreviewHeader({
  device,
  setDevice,
  disabled,
}: {
  device: "mobile" | "desktop";
  setDevice: (d: "mobile" | "desktop") => void;
  disabled?: boolean;
}) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
        </span>
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Live Preview</span>
      </div>
      <div className="flex rounded-lg border bg-muted p-0.5">
        {(
          [
            { key: "mobile", icon: Smartphone, label: "Mobile" },
            { key: "desktop", icon: Monitor, label: "Desktop" },
          ] as const
        ).map((opt) => (
          <button
            key={opt.key}
            type="button"
            disabled={disabled}
            onClick={() => setDevice(opt.key)}
            aria-pressed={device === opt.key}
            className={
              "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors " +
              (device === opt.key ? "bg-background shadow-card" : "text-muted-foreground hover:text-foreground")
            }
          >
            <opt.icon className="h-3.5 w-3.5" />
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
