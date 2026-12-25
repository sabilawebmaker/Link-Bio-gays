import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect } from "react";

import { BioPage } from "@/components/bio-page";
import { trackLinkClick, trackProductClick, trackProfileView } from "@/lib/analytics";
import { fetchPublicBioByUsername } from "@/lib/firebase-data";

export const Route = createFileRoute("/$username")({
  ssr: false,
  loader: async ({ params }) => {
    const data = await fetchPublicBioByUsername(params.username);
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "Halaman tidak ditemukan — CreatorBio" },
          { name: "description", content: "Profil CreatorBio yang diminta tidak tersedia." },
          { property: "og:title", content: "Halaman tidak ditemukan — CreatorBio" },
          { property: "og:description", content: "Profil CreatorBio yang diminta tidak tersedia." },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary" },
          { name: "robots", content: "noindex, nofollow" },
        ],
      };
    }
    const { profile, avatarUrl } = loaderData;
    const title =
      profile.seo_title?.trim() || `${profile.display_name || profile.username} (@${profile.username})`;
    const description =
      profile.seo_description?.trim() ||
      profile.bio ||
      `Temukan semua tautan dan produk dari ${profile.display_name || profile.username}.`;
    const imageMeta =
      avatarUrl && avatarUrl.startsWith("https://")
        ? [
            { property: "og:image", content: avatarUrl },
            { name: "twitter:image", content: avatarUrl },
          ]
        : [];
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary_large_image" },
        ...imageMeta,
      ],
    };
  },
  component: PublicBioPage,
});

function PublicBioPage() {
  const data = Route.useLoaderData();

  useEffect(() => {
    trackProfileView(data.profile.id, data.profile.username);
    // Count once per browser session per page visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="min-h-dvh bg-white">
      <BioPage
        data={data}
        interactive
        onLinkClick={(id) => {
          const link = data.links.find((l) => l.id === id);
          if (link) trackLinkClick(link);
        }}
        onProductClick={(id) => {
          const product = data.products.find((p) => p.id === id);
          if (product) trackProductClick(product);
        }}
      />
    </main>
  );
}
