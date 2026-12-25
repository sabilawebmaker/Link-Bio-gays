import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, Loader2, Plus, Trash2 } from "lucide-react";

import { usePreviewDraft } from "@/components/admin/preview-context";
import { SOCIAL_PLATFORMS } from "@/components/bio-page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { profileQuery } from "@/hooks/use-admin";
import { updateProfileDoc, uploadUserAsset } from "@/lib/firebase-data";
import { sanitizeUsername } from "@/lib/firebase-auth";
import type { SocialLink } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/admin/profile")({
  head: () => ({
    meta: [
      { title: "Profil — CreatorBio" },
      { name: "description", content: "Perbarui nama, bio, foto, media sosial, dan pengaturan publik CreatorBio." },
      { property: "og:title", content: "Profil — CreatorBio" },
      { property: "og:description", content: "Kelola informasi profil publik CreatorBio." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ProfileEditor,
});

interface ProfileForm {
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  seo_title: string;
  seo_description: string;
  is_public: boolean;
  socials: SocialLink[];
}

function ProfileEditor() {
  const { data } = useSuspenseQuery(profileQuery);
  const queryClient = useQueryClient();
  const { setDraft, clearDraft } = usePreviewDraft();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<ProfileForm>({
    username: data.profile.username,
    display_name: data.profile.display_name,
    bio: data.profile.bio,
    avatar_url: data.profile.avatar_url,
    seo_title: data.profile.seo_title ?? "",
    seo_description: data.profile.seo_description ?? "",
    is_public: data.profile.is_public,
    socials: data.profile.socials,
  });
  const [avatarPreview, setAvatarPreview] = useState<string | null>(data.avatarUrl);
  const [uploading, setUploading] = useState(false);

  // Push live edits into the preview while typing.
  useEffect(() => {
    setDraft({
      profile: {
        username: form.username,
        display_name: form.display_name,
        bio: form.bio,
        seo_title: form.seo_title,
        seo_description: form.seo_description,
        socials: form.socials,
      },
      avatarUrl: avatarPreview,
    });
  }, [form, avatarPreview, setDraft]);

  const save = useMutation({
    mutationFn: async () => {
      await updateProfileDoc(data.profile.id, data.profile, {
        username: form.username.trim().toLowerCase(),
        display_name: form.display_name.trim(),
        bio: form.bio,
        avatar_url: form.avatar_url,
        seo_title: form.seo_title.trim() || null,
        seo_description: form.seo_description.trim() || null,
        is_public: form.is_public,
        socials: form.socials,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cb", "profile"] });
      clearDraft();
      toast.success("Profil tersimpan.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  async function handleAvatarFile(file: File) {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran file maksimal 5MB.");
      return;
    }
    setUploading(true);
    try {
      const downloadUrl = await uploadUserAsset(data.profile.id, file, "avatars");
      setForm((f) => ({ ...f, avatar_url: downloadUrl }));
      setAvatarPreview(downloadUrl);
      toast.success("Foto siap disimpan. Klik Simpan Perubahan.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengunggah foto.");
    } finally {
      setUploading(false);
    }
  }

  const set = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="mx-auto w-full max-w-2xl p-4 pb-28 md:p-8 xl:pb-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Profil</h1>
          <p className="mt-1 text-sm text-muted-foreground">Foto, nama, bio, media sosial, dan pengaturan SEO.</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Avatar */}
        <Card className="shadow-card">
          <CardContent className="flex items-center gap-5 p-5">
            <div className="relative shrink-0">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Foto profil" className="h-20 w-20 rounded-full object-cover shadow-card" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary text-xl font-bold text-secondary-foreground">
                  CB
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-card transition hover:scale-105"
                aria-label="Ubah foto profil"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              </button>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Foto Profil</p>
              <p className="mt-0.5 text-xs text-muted-foreground">PNG/JPG maksimal 5MB, atau tempel URL foto langsung.</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  Pilih Foto
                </Button>
                <Input
                  type="url"
                  placeholder={
                    form.avatar_url?.startsWith("data:")
                      ? "Foto diunggah — tempel URL untuk mengganti"
                      : "https://…/foto.jpg"
                  }
                  className="h-8 max-w-xs text-xs"
                  value={form.avatar_url?.startsWith("data:") ? "" : (form.avatar_url ?? "")}
                  onChange={(e) => {
                    const url = e.target.value;
                    setForm((f) => ({ ...f, avatar_url: url || null }));
                    setAvatarPreview(url || null);
                  }}
                />
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleAvatarFile(file);
                e.target.value = "";
              }}
            />
          </CardContent>
        </Card>

        {/* Basic info */}
        <Card className="shadow-card">
          <CardContent className="space-y-4 p-5">
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <div className="flex items-center gap-2">
                <span className="select-none text-sm text-muted-foreground">/</span>
                <Input
                  id="username"
                  value={form.username}
                  onChange={(e) => set("username", sanitizeUsername(e.target.value))}
                  pattern="[a-z0-9][a-z0-9-]{2,29}"
                />
              </div>
              <p className="text-xs text-muted-foreground">Alamat halaman publik: /{form.username}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="displayName">Nama Tampilan</Label>
              <Input
                id="displayName"
                value={form.display_name}
                onChange={(e) => set("display_name", e.target.value)}
                placeholder="Nama atau brand Anda"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                rows={3}
                value={form.bio}
                onChange={(e) => set("bio", e.target.value)}
                placeholder="Ceritakan singkat tentang Anda…"
              />
            </div>
          </CardContent>
        </Card>

        {/* Socials */}
        <Card className="shadow-card">
          <CardContent className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Media Sosial</p>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => set("socials", [...form.socials, { platform: "instagram", url: "" }])}
                disabled={form.socials.length >= 9}
              >
                <Plus className="h-4 w-4" />
                Tambah
              </Button>
            </div>
            {form.socials.length === 0 ? (
              <p className="text-xs text-muted-foreground">Belum ada media sosial. Tambahkan untuk ditampilkan sebagai ikon.</p>
            ) : (
              <div className="space-y-2">
                {form.socials.map((social, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Select
                      value={social.platform}
                      onValueChange={(v) =>
                        set("socials", form.socials.map((s, j) => (j === i ? { ...s, platform: v } : s)))
                      }
                    >
                      <SelectTrigger className="w-36 shrink-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SOCIAL_PLATFORMS.map((p) => (
                          <SelectItem key={p.value} value={p.value}>
                            {p.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      value={social.url}
                      onChange={(e) =>
                        set("socials", form.socials.map((s, j) => (j === i ? { ...s, url: e.target.value } : s)))
                      }
                      placeholder={social.platform === "email" ? "nama@email.com" : "https://…"}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                      aria-label="Hapus media sosial"
                      onClick={() => set("socials", form.socials.filter((_, j) => j !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* SEO + visibility */}
        <Card className="shadow-card">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold">Halaman Publik Aktif</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Nonaktifkan untuk menyembunyikan halaman dari semua pengunjung.
                </p>
              </div>
              <Switch checked={form.is_public} onCheckedChange={(v) => set("is_public", v)} />
            </div>
            <div className="border-t pt-4">
              <p className="text-sm font-semibold">SEO</p>
              <div className="mt-3 space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="seoTitle">Judul SEO</Label>
                  <Input
                    id="seoTitle"
                    value={form.seo_title}
                    onChange={(e) => set("seo_title", e.target.value)}
                    placeholder={`Kosongkan untuk otomatis: ${form.display_name || "Nama"} (@${form.username})`}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seoDesc">Deskripsi SEO</Label>
                  <Textarea
                    id="seoDesc"
                    rows={2}
                    value={form.seo_description}
                    onChange={(e) => set("seo_description", e.target.value)}
                    placeholder="Kosongkan untuk otomatis dari bio Anda"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save */}
        <div className="sticky bottom-4 z-10">
          <Button className="w-full shadow-lift" onClick={() => save.mutate()} disabled={save.isPending || uploading}>
            {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Simpan Perubahan
          </Button>
        </div>
      </div>
    </div>
  );
}
