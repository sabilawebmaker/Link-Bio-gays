import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Check,
  Copy,
  Eye,
  Link2,
  MousePointerClick,
  Palette,
  ShoppingBag,
  UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { analyticsQuery, profileQuery } from "@/hooks/use-admin";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: [
      { title: "Ringkasan — CreatorBio" },
      { name: "description", content: "Ringkasan kunjungan dan aktivitas halaman profil CreatorBio." },
      { property: "og:title", content: "Ringkasan — CreatorBio" },
      { property: "og:description", content: "Lihat ringkasan performa halaman CreatorBio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminOverview,
});

function StatCard({
  label,
  value,
  icon: Icon,
  loading,
}: {
  label: string;
  value: number | undefined;
  icon: typeof Eye;
  loading: boolean;
}) {
  return (
    <Card className="shadow-card">
      <CardContent className="flex items-center gap-4 p-5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary">
          <Icon className="h-5 w-5 text-secondary-foreground" />
        </span>
        <div className="min-w-0">
          {loading ? (
            <Skeleton className="h-7 w-16" />
          ) : (
            <p className="text-2xl font-bold tabular-nums tracking-tight">{value?.toLocaleString("id-ID") ?? 0}</p>
          )}
          <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function AdminOverview() {
  const { data: profileData, isLoading: profileLoading } = useQuery(profileQuery);
  const { data: analytics, isLoading: analyticsLoading } = useQuery(analyticsQuery);
  const [copied, setCopied] = useState(false);

  const publicUrl = profileData ? `${window.location.origin}/${profileData.profile.username}` : "";

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <div className="mx-auto w-full max-w-3xl p-4 pb-28 md:p-8 xl:pb-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Ringkasan</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Halo{profileData ? `, ${profileData.profile.display_name || profileData.profile.username}` : ""}! Ini
          performa halaman bio Anda.
        </p>
      </div>

      {/* Public link */}
      <Card className="mb-6 border-none bg-primary text-primary-foreground shadow-soft">
        <CardContent className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Halaman publik Anda</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {profileLoading ? (
              <Skeleton className="h-6 w-48 bg-white/20" />
            ) : (
              <p className="min-w-0 flex-1 truncate font-semibold">/{profileData?.profile.username}</p>
            )}
            <Button
              size="sm"
              variant="secondary"
              className="gap-2"
              disabled={!publicUrl}
              onClick={() => {
                void navigator.clipboard.writeText(publicUrl);
                setCopied(true);
              }}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Tersalin" : "Salin Tautan"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard label="Kunjungan profil" value={analytics?.viewsTotal} icon={Eye} loading={analyticsLoading} />
        <StatCard label="Kunjungan 7 hari terakhir" value={analytics?.views7d} icon={Eye} loading={analyticsLoading} />
        <StatCard label="Klik link" value={analytics?.clicksTotal} icon={MousePointerClick} loading={analyticsLoading} />
        <StatCard label="Klik produk" value={analytics?.productClicksTotal} icon={ShoppingBag} loading={analyticsLoading} />
      </div>

      {/* Quick actions */}
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Kelola</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[
          { to: "/admin/profile", label: "Profil & bio", icon: UserRound },
          { to: "/admin/links", label: "Kelola link", icon: Link2 },
          { to: "/admin/products", label: "Produk afiliasi", icon: ShoppingBag },
          { to: "/admin/appearance", label: "Tema & tampilan", icon: Palette },
          { to: "/admin/analytics", label: "Analitik lengkap", icon: BarChart3 },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="group flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
              <item.icon className="h-5 w-5 text-secondary-foreground" />
            </span>
            <span className="flex-1 text-sm font-semibold">{item.label}</span>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </div>
  );
}
