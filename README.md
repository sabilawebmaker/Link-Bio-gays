# CreatorBio

Link-in-bio pribadi: satu halaman publik yang berisi foto, bio, media sosial, tautan, dan produk afiliasi — dikelola lewat dashboard privat dengan live preview, analitik, dan kustomisasi tema.

> Catatan: permintaan awal menyebut Next.js, tetapi platform Lovable memakai **TanStack Start (React 19 + TypeScript + Tailwind CSS v4)**. Semua fitur (dashboard terproteksi, SSR, SEO dinamis, sitemap) diimplementasikan 1:1 dengan stack ini.

## Fitur

- **Login admin privat** — tanpa registrasi publik; setup akun pertama di `/login` memerlukan kode rahasia sekali pakai yang diperiksa di server.
- **Dashboard** (`/admin`) — ringkasan statistik dan tautan halaman publik.
- **Profil** (`/admin/profile`) — foto profil (unggah ke storage), username, nama, bio, ikon media sosial, pengaturan SEO, dan sakelar publikasi.
- **Link** (`/admin/links`) — tambah, edit, hapus, aktif/nonaktifkan, dan atur urutan link.
- **Produk** (`/admin/products`) — kartu produk afiliasi dengan gambar, harga, label, dan deskripsi.
- **Tampilan** (`/admin/appearance`) — tema warna aksen, font, layout, dan gaya tombol (tersimpan langsung).
- **Live preview** — panel preview halaman publik yang berubah saat mengedit, dengan mode mobile & desktop.
- **Analitik** (`/admin/analytics`) — kunjungan profil (total/30 hari) dan klik per link/produk.
- **Halaman publik** `/{username}` — SSR dengan SEO dinamis + Open Graph.
- **SEO** — meta per halaman, Open Graph, `sitemap.xml` dinamis, `robots.txt`.
- **Monetisasi** — klik produk afiliasi tercatat; fondasi siap dikembangkan (checkout, dsb).

## Teknologi

- TanStack Start (React 19, SSR) + TypeScript
- Tailwind CSS v4 (design system token di `src/styles.css`)
- Lovable Cloud: PostgreSQL + Auth + Storage (backend Supabase yang dikelola Lovable)
- Lucide Icons, Recharts, shadcn/ui, TanStack Query

## Struktur

```
src/
├── routes/
│   ├── login.tsx                # /login (setup akun pertama + login)
│   ├── _authenticated/          # gerbang sesi (client-side)
│   │   ├── admin.tsx            # layout dashboard + panel preview
│   │   ├── admin.index.tsx      # /admin
│   │   ├── admin.profile.tsx    # /admin/profile
│   │   ├── admin.links.tsx      # /admin/links
│   │   ├── admin.products.tsx   # /admin/products
│   │   ├── admin.appearance.tsx # /admin/appearance
│   │   └── admin.analytics.tsx  # /admin/analytics
│   ├── $username.tsx            # halaman bio publik
│   └── sitemap[.]xml.tsx        # sitemap dinamis
├── components/bio-page.tsx      # renderer halaman bio (dipakai publik + preview)
├── hooks/use-admin.ts           # query data dashboard (TanStack Query)
├── lib/public-data.functions.ts # server functions (pembacaan publik, setup admin)
└── lib/theme.ts                 # preset warna, font, layout
```

## Menjalankan

1. Di dalam Lovable: buka project — server dev berjalan otomatis.
2. Lokal (opsional):

   ```sh
   npm install
   npm run dev          # http://localhost:8080
   npm run build        # build produksi
   npm test             # vitest
   ```

3. Salin `.env.example` → `.env` dan isi nilai backend serta kode setup admin bila menjalankan di luar Lovable.

## Database

Migrasi tersimpan di `drizzle/migrations/`:

- `0000_creatorbio_schema.sql` — tabel `profiles`, `links`, `products`, `page_views`, `link_clicks`, `product_clicks` + RLS + GRANT + trigger profil otomatis.
- `0001_creatorbio_analytics_and_storage.sql` — fungsi agregasi analitik + kebijakan storage avatar.

Keamanan: RLS aktif di semua tabel; klien anonim hanya bisa INSERT event analitik dan membaca profil/link/produk yang berstatus publik. Pendaftaran publik nonaktif — setup admin pertama memerlukan `CREATORBIO_ADMIN_SETUP_SECRET` server-side dan berhenti setelah profil pertama dibuat.

## Alur pertama kali

1. Buka aplikasi → diarahkan ke `/login`.
2. Masukkan kode setup sekali pakai yang tersimpan aman, lalu buat akun admin pertama (email, password, username, nama tampilan).
3. Masuk ke `/admin`, lengkapi profil dan link.
4. Bagikan `/{username}` Anda.
