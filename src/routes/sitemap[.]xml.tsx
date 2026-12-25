import { createFileRoute } from "@tanstack/react-router";

import { fetchSitemapProfilesRest } from "@/lib/firebase-data";

// Dynamic sitemap: one URL per active public bio page.
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const profiles = await fetchSitemapProfilesRest();
        const url = new URL(request.url);
        const forwardedHost = request.headers.get("x-forwarded-host");
        const host = url.hostname === "localhost" && forwardedHost ? forwardedHost : url.host;
        const origin = `https://${host}`;

        const body =
          `<?xml version="1.0" encoding="UTF-8"?>\n` +
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          profiles
            .map(
              (p) =>
                `  <url><loc>${origin}/${p.username}</loc><lastmod>${new Date(p.updated_at).toISOString()}</lastmod><changefreq>weekly</changefreq></url>`,
            )
            .join("\n") +
          `\n</urlset>`;

        return new Response(body, {
          headers: { "content-type": "application/xml; charset=utf-8" },
        });
      },
    },
  },
});
