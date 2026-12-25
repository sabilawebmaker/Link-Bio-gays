import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Pencil, Plus, Trash2 } from "lucide-react";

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
import { Switch } from "@/components/ui/switch";
import { productsQuery } from "@/hooks/use-admin";
import { auth } from "@/lib/firebase";
import {
  createProductDoc,
  deleteProductDoc,
  swapProductPositions,
  updateProductDoc,
  uploadUserAsset,
} from "@/lib/firebase-data";
import { MARKETPLACE_PLATFORMS } from "@/lib/theme";
import type { ProductItem, ProductPlatform } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/admin/products")({
  head: () => ({
    meta: [
      { title: "Produk — CreatorBio" },
      { name: "description", content: "Kelola produk rekomendasi yang tampil di halaman profil CreatorBio." },
      { property: "og:title", content: "Produk — CreatorBio" },
      { property: "og:description", content: "Atur daftar produk dan tautan rekomendasi CreatorBio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ProductsManager,
});

type ProductRow = ProductItem & { imageUrl: string | null };

interface ProductFormValues {
  title: string;
  url: string;
  description: string;
  price: string;
  badge: string;
  platform: ProductPlatform;
  is_active: boolean;
  image_path: string | null;
  image_preview: string | null;
}

function ProductDialog({
  open,
  editing,
  editingImageUrl,
  onClose,
  onSubmit,
  pending,
}: {
  open: boolean;
  editing: ProductRow | null;
  editingImageUrl: string | null;
  onClose: () => void;
  onSubmit: (values: ProductFormValues) => void;
  pending: boolean;
}) {
  const [values, setValues] = useState<ProductFormValues>(
    editing
      ? {
          title: editing.title,
          url: editing.url,
          description: editing.description,
          price: editing.price,
          badge: editing.badge,
          platform: editing.platform ?? "",
          is_active: editing.is_active,
          image_path: editing.image_url,
          image_preview: editingImageUrl,
        }
      : { title: "", url: "", description: "", price: "", badge: "", platform: "", is_active: true, image_path: null, image_preview: null },
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  async function handleFile(file: File) {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran gambar maksimal 5MB.");
      return;
    }
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    setUploading(true);
    try {
      const downloadUrl = await uploadUserAsset(uid, file, "products");
      set("image_path", downloadUrl);
      set("image_preview", downloadUrl);
      toast.success("Gambar siap disimpan.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Produk" : "Tambah Produk"}</DialogTitle>
          <DialogDescription>Produk afiliasi tampil sebagai kartu di halaman publik Anda.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-xl border bg-muted"
          >
            {values.image_preview ? (
              <img src={values.image_preview} alt="Gambar produk" className="h-full w-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-1.5 text-muted-foreground">
                {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
                <span className="text-xs font-medium">Unggah gambar (opsional)</span>
              </span>
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = "";
            }}
          />
          <div className="space-y-1.5">
            <Label htmlFor="product-image-url">URL Gambar (opsional)</Label>
            <Input
              id="product-image-url"
              type="url"
              value={values.image_path?.startsWith("data:") ? "" : (values.image_path ?? "")}
              onChange={(e) => {
                const url = e.target.value;
                set("image_path", url || null);
                set("image_preview", url || null);
              }}
              placeholder={
                values.image_path?.startsWith("data:")
                  ? "Gambar diunggah — tempel URL untuk mengganti"
                  : "https://…/gambar.jpg"
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-title">Nama Produk</Label>
            <Input id="product-title" value={values.title} onChange={(e) => set("title", e.target.value)} placeholder="Kursus Copywriting" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-url">URL Afiliasi</Label>
            <Input id="product-url" type="url" value={values.url} onChange={(e) => set("url", e.target.value)} placeholder="https://…" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="product-price">Harga</Label>
              <Input id="product-price" value={values.price} onChange={(e) => set("price", e.target.value)} placeholder="Rp 199.000" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="product-badge">Label</Label>
              <Input id="product-badge" value={values.badge} onChange={(e) => set("badge", e.target.value)} placeholder="Terlaris" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Logo Marketplace (opsional)</Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                aria-pressed={values.platform === ""}
                onClick={() => set("platform", "")}
                className={`flex h-11 items-center justify-center rounded-xl border-2 px-2 text-xs font-semibold transition ${
                  values.platform === "" ? "border-primary bg-secondary text-foreground" : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                Tidak ada
              </button>
              <button
                type="button"
                aria-pressed={values.platform === "shopee"}
                onClick={() => set("platform", "shopee")}
                className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2 text-xs font-semibold transition ${
                  values.platform === "shopee"
                    ? "border-primary bg-secondary text-foreground"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                <img src={MARKETPLACE_PLATFORMS.shopee.logo} alt="Shopee" className="h-5 w-5 rounded object-contain" />
                Shopee
              </button>
              <button
                type="button"
                aria-pressed={values.platform === "tiktok"}
                onClick={() => set("platform", "tiktok")}
                className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2 text-xs font-semibold transition ${
                  values.platform === "tiktok"
                    ? "border-primary bg-secondary text-foreground"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                <img src={MARKETPLACE_PLATFORMS.tiktok.logo} alt="TikTok Shop" className="h-5 w-5 rounded object-contain" />
                TikTok Shop
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">Logo akan tampil di bagian atas produk samping label.</p>
          </div>
          <div className="space-y-1.5">
            <Label>Logo Marketplace (opsional)</Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                aria-pressed={values.platform === ""}
                onClick={() => set("platform", "")}
                className={`flex h-11 items-center justify-center rounded-xl border-2 px-2 text-xs font-semibold transition ${
                  values.platform === "" ? "border-primary bg-secondary text-foreground" : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                Tidak ada
              </button>
              <button
                type="button"
                aria-pressed={values.platform === "shopee"}
                onClick={() => set("platform", "shopee")}
                className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2 text-xs font-semibold transition ${
                  values.platform === "shopee"
                    ? "border-primary bg-secondary text-foreground"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                <img src={MARKETPLACE_PLATFORMS.shopee.logo} alt="Shopee" className="h-5 w-5 rounded object-contain" />
                Shopee
              </button>
              <button
                type="button"
                aria-pressed={values.platform === "tiktok"}
                onClick={() => set("platform", "tiktok")}
                className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border-2 px-2 text-xs font-semibold transition ${
                  values.platform === "tiktok"
                    ? "border-primary bg-secondary text-foreground"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                <img src={MARKETPLACE_PLATFORMS.tiktok.logo} alt="TikTok Shop" className="h-5 w-5 rounded object-contain" />
                TikTok Shop
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">Logo akan tampil di bagian atas produk samping label.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="product-desc">Deskripsi</Label>
            <Input id="product-desc" value={values.description} onChange={(e) => set("description", e.target.value)} placeholder="Deskripsi singkat produk" />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="product-active">Aktif</Label>
            <Switch id="product-active" checked={values.is_active} onCheckedChange={(v) => set("is_active", v)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            onClick={() => {
              if (!values.title.trim() || !values.url.trim()) {
                toast.error("Nama produk dan URL wajib diisi.");
                return;
              }
              onSubmit({ ...values, title: values.title.trim(), url: values.url.trim() });
            }}
            disabled={pending || uploading}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ProductsManager() {
  const { data: products } = useSuspenseQuery(productsQuery);
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<{ open: boolean; editing: ProductRow | null }>({ open: false, editing: null });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["cb", "products"] });

  const upsert = useMutation({
    mutationFn: async (values: ProductFormValues & { id: string | null }) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error("Sesi berakhir.");
      const payload = {
        title: values.title,
        url: values.url,
        description: values.description,
        price: values.price,
        badge: values.badge,
        platform: values.platform,
        is_active: values.is_active,
        image_url: values.image_path,
      };
      if (values.id) {
        await updateProductDoc(uid, values.id, payload);
      } else {
        const position = products.length ? Math.max(...products.map((p) => p.position)) + 1 : 0;
        await createProductDoc(uid, payload, position);
      }
    },
    onSuccess: (_d, variables) => {
      void invalidate();
      toast.success(variables.id ? "Produk diperbarui." : "Produk ditambahkan.");
      setDialog({ open: false, editing: null });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggle = useMutation({
    mutationFn: async (product: ProductItem) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error("Sesi berakhir.");
      await updateProductDoc(uid, product.id, { is_active: !product.is_active });
    },
    onSuccess: invalidate,
    onError: (err: Error) => toast.error(err.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error("Sesi berakhir.");
      await deleteProductDoc(uid, id);
    },
    onSuccess: () => {
      void invalidate();
      toast.success("Produk dihapus.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const move = useMutation({
    mutationFn: async ({ index, dir }: { index: number; dir: "up" | "down" }) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error("Sesi berakhir.");
      const current = products[index];
      const other = dir === "up" ? products[index - 1] : products[index + 1];
      if (!current || !other) return;
      await swapProductPositions(uid, current, other);
    },
    onSuccess: invalidate,
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="mx-auto w-full max-w-2xl p-4 pb-28 md:p-8 xl:pb-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Produk</h1>
          <p className="mt-1 text-sm text-muted-foreground">Kelola produk afiliasi yang direkomendasikan.</p>
        </div>
        <Button className="gap-1.5" onClick={() => setDialog({ open: true, editing: null })}>
          <Plus className="h-4 w-4" />
          Tambah
        </Button>
      </div>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="text-sm font-medium">Belum ada produk</p>
          <p className="mt-1 text-xs text-muted-foreground">Tambahkan produk afiliasi untuk mulai monetisasi.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((product, index) => (
            <div
              key={product.id}
              className={
                "flex items-center gap-3 rounded-2xl border bg-card p-3 shadow-card transition-opacity " +
                (product.is_active ? "" : "opacity-55")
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
                  disabled={index === products.length - 1 || move.isPending}
                  onClick={() => move.mutate({ index, dir: "down" })}
                  aria-label="Turunkan urutan"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.title} className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {product.platform === "shopee" ? (
                    <img
                      src={MARKETPLACE_PLATFORMS.shopee.logo}
                      alt="Shopee"
                      className="h-4 w-4 shrink-0 rounded object-contain"
                    />
                  ) : product.platform === "tiktok" ? (
                    <img
                      src={MARKETPLACE_PLATFORMS.tiktok.logo}
                      alt="TikTok Shop"
                      className="h-4 w-4 shrink-0 rounded object-contain"
                    />
                  ) : null}
                  <p className="truncate text-sm font-semibold">{product.title}</p>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {product.price ? `${product.price} · ` : ""}
                  {product.url}
                </p>
              </div>
              <Switch checked={product.is_active} onCheckedChange={() => toggle.mutate(product)} aria-label="Aktif/nonaktif" />
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 text-muted-foreground"
                aria-label="Edit produk"
                onClick={() => setDialog({ open: true, editing: product })}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 text-muted-foreground hover:text-destructive"
                aria-label="Hapus produk"
                onClick={() => {
                  if (window.confirm(`Hapus produk "${product.title}"?`)) remove.mutate(product.id);
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {dialog.open ? (
        <ProductDialog
          key={dialog.editing?.id ?? "new"}
          open
          editing={dialog.editing}
          editingImageUrl={dialog.editing?.imageUrl ?? null}
          onClose={() => setDialog({ open: false, editing: null })}
          onSubmit={(values) => upsert.mutate({ ...values, id: dialog.editing?.id ?? null })}
          pending={upsert.isPending}
        />
      ) : null}
    </div>
  );
}
