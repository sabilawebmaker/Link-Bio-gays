import { createFileRoute } from "@tanstack/react-router";
import { Outlet } from "@tanstack/react-router";

import { AdminSidebar, MobileHeader, MobilePreview } from "@/components/admin/admin-shell";
import { PreviewPanel } from "@/components/admin/preview-panel";
import { PreviewDraftProvider } from "@/components/admin/preview-context";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Dashboard — CreatorBio" },
      { name: "description", content: "Kelola profil, tautan, produk, tampilan, dan analitik halaman CreatorBio." },
      { property: "og:title", content: "Dashboard — CreatorBio" },
      { property: "og:description", content: "Panel admin privat untuk halaman profil CreatorBio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  return (
    <PreviewDraftProvider>
      <div className="flex min-h-screen bg-background">
        <AdminSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileHeader />
          <div className="flex min-w-0 flex-1">
            <main className="min-w-0 flex-1">
              <Outlet />
            </main>
            <aside className="sticky top-0 hidden h-screen w-[440px] shrink-0 overflow-y-auto border-l bg-muted/40 p-5 xl:block">
              <PreviewPanel />
            </aside>
          </div>
        </div>
        <MobilePreview />
      </div>
    </PreviewDraftProvider>
  );
}
