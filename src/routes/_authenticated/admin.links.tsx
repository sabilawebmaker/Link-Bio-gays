import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Trash2 } from "lucide-react";

import { LINK_ICON_OPTIONS, LINK_ICONS } from "@/components/bio-page";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { linksQuery } from "@/hooks/use-admin";
import { auth } from "@/lib/firebase";
import { createLinkDoc, deleteLinkDoc, swapLinkPositions, updateLinkDoc } from "@/lib/firebase-data";
import type { LinkItem } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/admin/links")({
  head: () => ({
    meta: [
      { title: "Link — CreatorBio" },
      { name: "description", content: "Atur tautan yang ditampilkan pada halaman profil CreatorBio." },
      { property: "og:title", content: "Link — CreatorBio" },
      { property: "og:description", content: "Kelola urutan dan status tautan halaman CreatorBio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: LinksManager,
});

interface LinkFormValues {
  title: string;
  url: string;
  description: string;
  icon: string;
  is_active: boolean;
}

function LinkDialog({
  open,
  editing,
  onClose,
  onSubmit,
  pending,
}: {
  open: boolean;
  editing: LinkItem | null;
  onClose: () => void;
  onSubmit: (values: LinkFormValues) => void;
  pending: boolean;
}) {
  const [values, setValues] = useState<LinkFormValues>(
    editing
      ? { title: editing.title, url: editing.url, description: editing.description, icon: editing.icon, is_active: editing.is_active }
      : { title: "", url: "", description: "", icon: "link", is_active: true },
  );
  const Icon = LINK_ICONS[values.icon] ?? LINK_ICONS["link"]!;
  const set = <K extends keyof LinkFormValues>(key: K, value: LinkFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Link" : "Tambah Link"}</DialogTitle>
          <DialogDescription>Tautan ini akan tampil di halaman publik Anda.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="link-title">Judul</Label>
            <Input id="link-title" value={values.title} onChange={(e) => set("title", e.target.value)} placeholder="Portofolio Saya" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="link-url">URL</Label>
            <Input id="link-url" type="url" value={values.url} onChange={(e) => set("url", e.target.value)} placeholder="https://…" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="link-desc">Deskripsi (opsional)</Label>
            <Input id="link-desc" value={values.description} onChange={(e) => set("description", e.target.value)} placeholder="Satu baris singkat" />
          </div>
          <div className="space-y-1.5">
            <Label>Ikon</Label>
            <Select value={values.icon} onValueChange={(v) => set("icon", v)}>
              <SelectTrigger>
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  <SelectValue />
                </span>
              </SelectTrigger>
              <SelectContent>
                {LINK_ICON_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="link-active">Aktif</Label>
            <Switch id="link-active" checked={values.is_active} onCheckedChange={(v) => set("is_active", v)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            onClick={() => {
              if (!values.title.trim() || !values.url.trim()) {
                toast.error("Judul dan URL wajib diisi.");
                return;
              }
              onSubmit({ ...values, title: values.title.trim(), url: values.url.trim(), description: values.description.trim() });
            }}
            disabled={pending}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LinksManager() {
  const { data: links } = useSuspenseQuery(linksQuery);
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<{ open: boolean; editing: LinkItem | null }>({ open: false, editing: null });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["cb", "links"] });

  const upsert = useMutation({
    mutationFn: async (values: LinkFormValues & { id: string | null }) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error("Sesi berakhir.");
      if (values.id) {
        await updateLinkDoc(uid, values.id, {
          title: values.title,
          url: values.url,
          description: values.description,
          icon: values.icon,
          is_active: values.is_active,
        });
      } else {
        const position = links.length ? Math.max(...links.map((l) => l.position)) + 1 : 0;
        await createLinkDoc(uid, values, position);
      }
    },
    onSuccess: (_data, variables) => {
      void invalidate();
      toast.success(variables.id ? "Link diperbarui." : "Link ditambahkan.");
      setDialog({ open: false, editing: null });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggle = useMutation({
    mutationFn: async (link: LinkItem) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error("Sesi berakhir.");
      await updateLinkDoc(uid, link.id, { is_active: !link.is_active });
    },
    onSuccess: invalidate,
    onError: (err: Error) => toast.error(err.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error("Sesi berakhir.");
      await deleteLinkDoc(uid, id);
    },
    onSuccess: () => {
      void invalidate();
      toast.success("Link dihapus.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const move = useMutation({
    mutationFn: async ({ index, dir }: { index: number; dir: "up" | "down" }) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error("Sesi berakhir.");
      const current = links[index];
      const other = dir === "up" ? links[index - 1] : links[index + 1];
      if (!current || !other) return;
      await swapLinkPositions(uid, current, other);
    },
    onSuccess: invalidate,
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="mx-auto w-full max-w-2xl p-4 pb-28 md:p-8 xl:pb-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Link</h1>
          <p className="mt-1 text-sm text-muted-foreground">Tambah, atur urutan, dan aktif/nonaktifkan tautan.</p>
        </div>
        <Button className="gap-1.5" onClick={() => setDialog({ open: true, editing: null })}>
          <Plus className="h-4 w-4" />
          Tambah
        </Button>
      </div>

      {links.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="text-sm font-medium">Belum ada link</p>
          <p className="mt-1 text-xs text-muted-foreground">Tambahkan link pertama Anda untuk mulai berbagi.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {links.map((link, index) => {
            const Icon = LINK_ICONS[link.icon] ?? LINK_ICONS["link"]!;
            return (
              <div
                key={link.id}
                className={
                  "flex items-center gap-3 rounded-2xl border bg-card p-3.5 shadow-card transition-opacity " +
                  (link.is_active ? "" : "opacity-55")
                }
              >
                <div className="flex flex-col gap-0.5">
                  <button
                    className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                    disabled={index === 0 || move.isPending}
                    onClick={() => move.mutate({ index, dir: "up" })}
                    aria-label="Naikkan urutan"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                    disabled={index === links.length - 1 || move.isPending}
                    onClick={() => move.mutate({ index, dir: "down" })}
                    aria-label="Turunkan urutan"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary">
                  <Icon className="h-[18px] w-[18px] text-secondary-foreground" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{link.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{link.url}</p>
                </div>
                <Switch checked={link.is_active} onCheckedChange={() => toggle.mutate(link)} aria-label="Aktif/nonaktif" />
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-muted-foreground"
                  aria-label="Edit link"
                  onClick={() => setDialog({ open: true, editing: link })}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                  aria-label="Hapus link"
                  onClick={() => {
                    if (window.confirm(`Hapus link "${link.title}"?`)) remove.mutate(link.id);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {dialog.open ? (
        <LinkDialog
          key={dialog.editing?.id ?? "new"}
          open
          editing={dialog.editing}
          onClose={() => setDialog({ open: false, editing: null })}
          onSubmit={(values) => upsert.mutate({ ...values, id: dialog.editing?.id ?? null })}
          pending={upsert.isPending}
        />
      ) : null}
    </div>
  );
}
