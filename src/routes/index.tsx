import { createFileRoute, redirect } from "@tanstack/react-router";

// No marketing landing page: the site opens straight into the admin login.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CreatorBio — Masuk admin" },
      { name: "description", content: "Halaman masuk privat untuk mengelola profil dan tautan CreatorBio." },
      { property: "og:title", content: "CreatorBio — Masuk admin" },
      { property: "og:description", content: "Kelola halaman profil CreatorBio melalui akses admin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/login" });
  },
});
