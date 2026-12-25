import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, ImagePlus, Loader2, Trash2, Upload, X } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { usePreviewDraft } from "@/components/admin/preview-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { profileQuery } from "@/hooks/use-admin";
import { updateProfileDoc, uploadUserAsset } from "@/lib/firebase-data";
import {
  ACCENT_PRESETS,
  BACKGROUND_PRESETS,
  BUTTON_STYLES,
  FONT_PRESETS,
  LAYOUT_PRESETS,
  THEME_TEMPLATES,
  accentOf,
} from "@/lib/theme";
import type { Profile } from "@/lib/types";
import {
  BACKGROUND_VIDEO_MAX_BYTES,
  isValidBackgroundVideoDuration,
  readBackgroundVideoDuration,
} from "@/lib/video-validation";

export const Route = createFileRoute("/_authenticated/admin/appearance")({
  head: () => ({
    meta: [
      { title: "Tampilan — CreatorBio" },
      { name: "description", content: "Atur latar, warna, bentuk, ukuran, dan posisi tautan serta produk CreatorBio." },
      { property: "og:title", content: "Tampilan — CreatorBio" },
      { property: "og:description", content: "Sesuaikan tampilan halaman profil CreatorBio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AppearanceEditor,
});

type AppearancePatch = Partial<
  Pick<
    Profile,
    | "accent_color"
    | "font_family"
    | "layout"
    | "button_style"
    | "background_style"
    | "background_video_path"
    | "background_overlay_opacity"
    | "campaign_banner_url"
    | "link_card_size"
    | "link_card_shape"
    | "link_card_color"
    | "link_card_position"
    | "link_card_opacity"
    | "product_card_size"
    | "product_card_shape"
    | "product_card_color"
    | "product_card_position"
    | "product_card_opacity"
  >
>;

type SelectOption = { value: string; label: string };

const SIZE_OPTIONS: SelectOption[] = [
  { value: "compact", label: "Kecil" },
  { value: "standard", label: "Standar" },
  { value: "wide", label: "Lebar" },
];

const SHAPE_OPTIONS: SelectOption[] = [
  { value: "oval", label: "Oval" },
  { value: "rounded", label: "Persegi membulat" },
  { value: "square", label: "Persegi" },
];

const POSITION_OPTIONS: SelectOption[] = [
  { value: "left", label: "Kiri" },
  { value: "center", label: "Tengah" },
  { value: "right", label: "Kanan" },
];

const BACKGROUND_OPTIONS: SelectOption[] = BACKGROUND_PRESETS;

function SettingSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function ColorPicker({
  value,
  accentColor,
  onChange,
}: {
  value: string;
  accentColor: string;
  onChange: (value: string) => void;
}) {
  const options = [
    { value: "accent", label: "Tema", color: accentOf(accentColor).base },
    ...Object.entries(ACCENT_PRESETS).map(([key, preset]) => ({ value: key, label: preset.label, color: preset.base })),
  ];

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">Warna</p>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {options.map((option) => (
          <Button
            key={option.value}
            type="button"
            variant="ghost"
            aria-label={option.label}
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`h-auto flex-col gap-1 rounded-md px-1 py-2 ${value === option.value ? "bg-secondary ring-2 ring-ring" : ""}`}
          >
            <span className="relative flex h-7 w-7 items-center justify-center rounded-full" style={{ backgroundColor: option.color }}>
              {value === option.value ? <Check className="h-4 w-4 text-primary-foreground" /> : null}
            </span>
            <span className="text-[10px] font-medium text-muted-foreground">{option.label}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}

function CardSectionSettings({
  kind,
  profile,
  onApply,
  onPreviewOpacity,
}: {
  kind: "link" | "product";
  profile: Profile;
  onApply: (patch: AppearancePatch) => void;
  onPreviewOpacity: (kind: "link" | "product", value: number) => void;
}) {
  const isLink = kind === "link";
  const title = isLink ? "Tampilan tautan" : "Tampilan produk";
  const size = isLink ? profile.link_card_size : profile.product_card_size;
  const shape = isLink ? profile.link_card_shape : profile.product_card_shape;
  const color = isLink ? profile.link_card_color : profile.product_card_color;
  const position = isLink ? profile.link_card_position : profile.product_card_position;
  const opacity = isLink ? profile.link_card_opacity : profile.product_card_opacity;

  function setField(field: "size" | "shape" | "color" | "position", value: string) {
    if (isLink) {
      if (field === "size") onApply({ link_card_size: value });
      else if (field === "shape") onApply({ link_card_shape: value });
      else if (field === "color") onApply({ link_card_color: value });
      else onApply({ link_card_position: value });
      return;
    }
    if (field === "size") onApply({ product_card_size: value });
    else if (field === "shape") onApply({ product_card_shape: value });
    else if (field === "color") onApply({ product_card_color: value });
    else onApply({ product_card_position: value });
  }

  return (
    <Card className="shadow-card">
      <CardContent className="space-y-5 p-5">
        <h2 className="text-sm font-semibold">{title}</h2>
        <div className="grid grid-cols-2 gap-3">
          <SettingSelect label="Ukuran" value={size} options={SIZE_OPTIONS} onChange={(value) => setField("size", value)} />
          <SettingSelect label="Bentuk" value={shape} options={SHAPE_OPTIONS} onChange={(value) => setField("shape", value)} />
          <SettingSelect label="Posisi" value={position} options={POSITION_OPTIONS} onChange={(value) => setField("position", value)} />
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Transparansi</Label>
              <output className="text-xs font-medium">{opacity}%</output>
            </div>
            <Slider
              aria-label={`${title} transparansi`}
              value={[opacity]}
              min={0}
              max={100}
              step={5}
              onValueChange={(values) => {
                const next = values[0];
                if (next !== undefined) onPreviewOpacity(kind, next);
              }}
              onValueCommit={(values) => {
                const next = values[0];
                if (next !== undefined) {
                  onApply(isLink ? { link_card_opacity: next } : { product_card_opacity: next });
                }
              }}
            />
          </div>
        </div>
        <ColorPicker
          value={color}
          accentColor={profile.accent_color}
          onChange={(value) => setField("color", value)}
        />
      </CardContent>
    </Card>
  );
}

function AppearanceEditor() {
  const { data } = useSuspenseQuery(profileQuery);
  const queryClient = useQueryClient();
  const { draft, setDraft, clearDraft } = usePreviewDraft();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const save = useMutation({
    mutationFn: async (patch: AppearancePatch) => {
      await updateProfileDoc(data.profile.id, data.profile, patch);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cb", "profile"] });
      clearDraft();
    },
    onError: (error: Error) => {
      clearDraft();
      toast.error(error.message);
    },
  });

  const profile = { ...data.profile, ...draft.profile };

  function apply(patch: AppearancePatch) {
    setDraft({ profile: patch });
    save.mutate(patch);
  }

  function previewOpacity(kind: "link" | "product", value: number) {
    setDraft({ profile: kind === "link" ? { link_card_opacity: value } : { product_card_opacity: value } });
  }

  function previewBackgroundOpacity(value: number) {
    setDraft({ profile: { background_overlay_opacity: value } });
  }

  async function handleVideoSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (file.type !== "video/mp4" && file.type !== "video/webm") {
      toast.error("Pilih video MP4 atau WebM.");
      return;
    }
    if (file.size > BACKGROUND_VIDEO_MAX_BYTES) {
      toast.error("Ukuran video maksimal 25 MB.");
      return;
    }

    setUploadingVideo(true);
    try {
      const duration = await readBackgroundVideoDuration(file);
      if (!isValidBackgroundVideoDuration(duration)) {
        toast.error("Durasi video harus antara 5 dan 10 detik.");
        return;
      }

      const downloadUrl = await uploadUserAsset(profile.id, file, "videos");
      const patch: AppearancePatch = { background_style: "video", background_video_path: downloadUrl };
      setDraft({ profile: patch, backgroundVideoUrl: downloadUrl });
      await save.mutateAsync(patch);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Video tidak dapat diunggah.");
    } finally {
      setUploadingVideo(false);
    }
  }

  async function removeBackgroundVideo() {
    const patch: AppearancePatch = { background_style: "plain", background_video_path: null };
    setDraft({ profile: patch, backgroundVideoUrl: null });
    try {
      await save.mutateAsync(patch);
    } catch {
      return;
    }
  }

  async function handleBannerSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Pilih gambar PNG, JPG, atau WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran gambar banner maksimal 5 MB.");
      return;
    }

    setUploadingBanner(true);
    try {
      const dataUrl = await uploadUserAsset(profile.id, file, "banners");
      const patch: AppearancePatch = { campaign_banner_url: dataUrl };
      setDraft({ profile: patch });
      await save.mutateAsync(patch);
      toast.success("Banner campaign diperbarui.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengunggah banner campaign.");
    } finally {
      setUploadingBanner(false);
    }
  }

  async function removeCampaignBanner() {
    const patch: AppearancePatch = { campaign_banner_url: null };
    setDraft({ profile: patch });
    try {
      await save.mutateAsync(patch);
      toast.success("Banner campaign dihapus.");
    } catch {
      return;
    }
  }

  async function handleBannerSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Pilih gambar PNG, JPG, atau WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran gambar banner maksimal 5 MB.");
      return;
    }

    setUploadingBanner(true);
    try {
      const dataUrl = await uploadUserAsset(profile.id, file, "banners");
      const patch: AppearancePatch = { campaign_banner_url: dataUrl };
      setDraft({ profile: patch });
      await save.mutateAsync(patch);
      toast.success("Banner campaign diperbarui.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengunggah banner campaign.");
    } finally {
      setUploadingBanner(false);
    }
  }

  async function removeCampaignBanner() {
    const patch: AppearancePatch = { campaign_banner_url: null };
    setDraft({ profile: patch });
    try {
      await save.mutateAsync(patch);
      toast.success("Banner campaign dihapus.");
    } catch {
      return;
    }
  }

  const accent = accentOf(profile.accent_color);

  return (
    <div className="mx-auto w-full max-w-2xl p-4 pb-28 md:p-8 xl:pb-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Tampilan</h1>
        <p className="mt-1 text-sm text-muted-foreground">Atur latar dan gaya tautan serta produk. Perubahan tersimpan otomatis.</p>
      </div>

      <div className="space-y-6">
        <Card className="shadow-card">
          <CardContent className="space-y-4 p-5">
            <div>
              <h2 className="text-sm font-semibold">Banner campaign</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Tampil paling atas di halaman bio. Opsional dan dapat dihapus kapan saja.
              </p>
            </div>
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={handleBannerSelected}
            />
            {profile.campaign_banner_url ? (
              <div className="overflow-hidden rounded-xl border bg-muted">
                <img
                  src={profile.campaign_banner_url}
                  alt="Preview banner campaign"
                  className="aspect-[16/7] w-full object-cover"
                />
              </div>
            ) : (
              <button
                type="button"
                disabled={uploadingBanner}
                onClick={() => bannerInputRef.current?.click()}
                className="flex aspect-[16/7] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed bg-muted/40 text-muted-foreground transition hover:bg-muted"
              >
                {uploadingBanner ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
                <span className="text-xs font-medium">{uploadingBanner ? "Mengunggah banner…" : "Klik untuk unggah banner"}</span>
              </button>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" disabled={uploadingBanner} onClick={() => bannerInputRef.current?.click()}>
                {uploadingBanner ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {uploadingBanner ? "Mengunggah…" : profile.campaign_banner_url ? "Ganti banner" : "Unggah banner"}
              </Button>
              {profile.campaign_banner_url ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  disabled={save.isPending || uploadingBanner}
                  onClick={removeCampaignBanner}
                >
                  <Trash2 className="h-4 w-4" />
                  Hapus banner
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardContent className="p-5">
            <h2 className="text-sm font-semibold">Template tema cepat</h2>
            <p className="mt-1 text-xs text-muted-foreground">Terapkan kombinasi warna, font, latar, dan gaya tombol sekaligus.</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {THEME_TEMPLATES.map((template) => {
                const isActive =
                  profile.accent_color === template.patch.accent_color &&
                  profile.font_family === template.patch.font_family &&
                  profile.background_style === template.patch.background_style;
                return (
                  <Button
                    key={template.id}
                    type="button"
                    variant="ghost"
                    aria-pressed={isActive}
                    onClick={() => apply(template.patch)}
                    className={`h-auto flex-col items-start gap-2 rounded-xl border-2 p-2.5 text-left ${
                      isActive ? "border-primary bg-secondary" : "border-border/60 hover:border-border"
                    }`}
                  >
                    <span className="block h-10 w-full rounded-lg border border-black/5" style={{ background: template.swatch }} />
                    <span className="w-full truncate text-xs font-semibold">{template.label}</span>
                  </Button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardContent className="space-y-5 p-5">
            <div>
              <h2 className="text-sm font-semibold">Latar halaman</h2>
              <p className="mt-1 text-xs text-muted-foreground">Pilih warna sederhana, gradasi, atau video pendek berulang.</p>
            </div>
            <SettingSelect
              label="Gaya latar"
              value={profile.background_style}
              options={BACKGROUND_OPTIONS}
              onChange={(value) => apply({ background_style: value })}
            />
            {profile.background_style === "video" ? (
              <div className="space-y-3 rounded-md border p-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4,video/webm"
                  className="sr-only"
                  onChange={handleVideoSelected}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" disabled={uploadingVideo} onClick={() => fileInputRef.current?.click()}>
                    {uploadingVideo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    {uploadingVideo ? "Mengunggah…" : profile.background_video_path ? "Ganti video" : "Unggah video"}
                  </Button>
                  {profile.background_video_path ? (
                    <Button type="button" variant="ghost" disabled={save.isPending || uploadingVideo} onClick={removeBackgroundVideo}>
                      <X className="h-4 w-4" />
                      Hapus video
                    </Button>
                  ) : null}
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  MP4 atau WebM, 5–10 detik, maksimal 25 MB. Video diputar senyap dan berulang.
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-muted-foreground">Lapisan putih</Label>
                    <output className="text-xs font-medium">{profile.background_overlay_opacity}%</output>
                  </div>
                  <Slider
                    aria-label="Transparansi lapisan putih pada video"
                    value={[profile.background_overlay_opacity]}
                    min={0}
                    max={100}
                    step={5}
                    onValueChange={(values) => {
                      const next = values[0];
                      if (next !== undefined) previewBackgroundOpacity(next);
                    }}
                    onValueCommit={(values) => {
                      const next = values[0];
                      if (next !== undefined) apply({ background_overlay_opacity: next });
                    }}
                  />
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardContent className="p-5">
            <h2 className="text-sm font-semibold">Warna aksen</h2>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {Object.entries(ACCENT_PRESETS).map(([key, preset]) => (
                <Button
                  key={key}
                  type="button"
                  variant="ghost"
                  aria-pressed={profile.accent_color === key}
                  onClick={() => apply({ accent_color: key })}
                  className={`h-auto flex-col gap-2 rounded-xl border-2 p-3 ${
                    profile.accent_color === key ? "border-primary bg-secondary" : "border-transparent hover:border-border"
                  }`}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: preset.base }}>
                    {profile.accent_color === key ? <Check className="h-4 w-4 text-primary-foreground" /> : null}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">{preset.label}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardContent className="p-5">
            <h2 className="text-sm font-semibold">Font</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {Object.entries(FONT_PRESETS).map(([key, preset]) => (
                <Button
                  key={key}
                  type="button"
                  variant="ghost"
                  aria-pressed={profile.font_family === key}
                  onClick={() => apply({ font_family: key })}
                  className={`h-auto flex-col items-start rounded-xl border-2 px-4 py-3 text-left ${
                    profile.font_family === key ? "border-primary bg-secondary" : "border-transparent hover:border-border"
                  }`}
                  style={{ fontFamily: preset.stack }}
                >
                  <span className="text-sm font-semibold">{preset.label}</span>
                  <span className="mt-0.5 text-xs text-muted-foreground" style={{ fontFamily: preset.stack }}>
                    Aa Bb Cc 123
                  </span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardContent className="p-5">
            <h2 className="text-sm font-semibold">Layout</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {Object.entries(LAYOUT_PRESETS).map(([key, preset]) => (
                <Button
                  key={key}
                  type="button"
                  variant="ghost"
                  aria-pressed={profile.layout === key}
                  onClick={() => apply({ layout: key })}
                  className={`h-auto flex-col items-start rounded-xl border-2 p-4 text-left ${
                    profile.layout === key ? "border-primary bg-secondary" : "border-transparent hover:border-border"
                  }`}
                >
                  <span className="text-sm font-semibold">{preset.label}</span>
                  <span className="mt-1 text-xs text-muted-foreground">
                    {key === "stacked" ? "Semua elemen di tengah" : "Elemen rata kiri"}
                  </span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardContent className="p-5">
            <h2 className="text-sm font-semibold">Gaya tombol link</h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {Object.entries(BUTTON_STYLES).map(([key, preset]) => (
                <Button
                  key={key}
                  type="button"
                  variant="ghost"
                  aria-pressed={profile.button_style === key}
                  onClick={() => apply({ button_style: key })}
                  className={`h-auto flex-col rounded-xl border-2 p-4 ${
                    profile.button_style === key ? "border-primary bg-secondary" : "border-transparent hover:border-border"
                  }`}
                >
                  <span
                    className="block w-full rounded-lg py-2 text-center text-xs font-bold"
                    style={
                      key === "solid"
                        ? { backgroundColor: accent.base, color: "var(--color-primary-foreground)" }
                        : key === "outline"
                          ? { border: `1.5px solid ${accent.base}`, color: accent.deep }
                          : { backgroundColor: accent.soft, color: accent.deep }
                    }
                  >
                    Tombol
                  </span>
                  <span className="mt-2 text-xs font-medium text-muted-foreground">{preset.label}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <CardSectionSettings kind="link" profile={profile} onApply={apply} onPreviewOpacity={previewOpacity} />
        <CardSectionSettings kind="product" profile={profile} onApply={apply} onPreviewOpacity={previewOpacity} />

        <Button asChild variant="outline" className="w-full">
          <a href={`/${profile.username}`} target="_blank" rel="noopener">
            Buka Halaman Publik di Tab Baru
          </a>
        </Button>
      </div>
    </div>
  );
}