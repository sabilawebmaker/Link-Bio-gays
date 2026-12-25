import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Eye, MousePointerClick, ShoppingBag, TrendingUp } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { analyticsQuery } from "@/hooks/use-admin";

export const Route = createFileRoute("/_authenticated/admin/analytics")({
  head: () => ({
    meta: [
      { title: "Analitik — CreatorBio" },
      { name: "description", content: "Pantau jumlah kunjungan serta klik tautan dan produk CreatorBio." },
      { property: "og:title", content: "Analitik — CreatorBio" },
      { property: "og:description", content: "Analisis kunjungan dan interaksi pada halaman CreatorBio." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AnalyticsPage,
});

const CHART_COLOR = "#7a5af8";

function Stat({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Eye }) {
  return (
    <Card className="shadow-card">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight">{value.toLocaleString("id-ID")}</p>
      </CardContent>
    </Card>
  );
}

function ClickList({
  items,
  emptyLabel,
  accent,
}: {
  items: { id: string; title: string; clicks: number }[];
  emptyLabel: string;
  accent: string;
}) {
  if (items.length === 0) {
    return <p className="py-6 text-center text-xs text-muted-foreground">{emptyLabel}</p>;
  }
  const max = Math.max(...items.map((i) => i.clicks), 1);
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.id}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <p className="truncate text-sm font-medium">{item.title}</p>
            <p className="shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
              {item.clicks.toLocaleString("id-ID")} klik
            </p>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${(item.clicks / max) * 100}%`, backgroundColor: accent }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function AnalyticsPage() {
  const { data: a } = useSuspenseQuery(analyticsQuery);

  return (
    <div className="mx-auto w-full max-w-2xl p-4 pb-28 md:p-8 xl:pb-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Analitik</h1>
        <p className="mt-1 text-sm text-muted-foreground">Kunjungan profil dan performa klik Anda.</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Kunjungan total" value={a.viewsTotal} icon={Eye} />
        <Stat label="Kunjungan 30 hari" value={a.views30d} icon={TrendingUp} />
        <Stat label="Klik link total" value={a.clicksTotal} icon={MousePointerClick} />
        <Stat label="Klik produk total" value={a.productClicksTotal} icon={ShoppingBag} />
      </div>

      <Card className="mb-6 shadow-card">
        <CardContent className="p-5">
          <p className="text-sm font-semibold">Kunjungan 30 Hari Terakhir</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={a.daily} margin={{ top: 4, right: 4, bottom: 0, left: -18 }}>
                <defs>
                  <linearGradient id="viewsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CHART_COLOR} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={CHART_COLOR} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="oklch(0.925 0.014 296)" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "oklch(0.52 0.03 292)" }}
                  tickFormatter={(d: string) => d.slice(8)}
                  interval={4}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "oklch(0.52 0.03 292)" }}
                  allowDecimals={false}
                  width={36}
                />
                <Tooltip
                  formatter={(value) => [`${value} kunjungan`, ""]}
                  labelFormatter={(d) => d}
                  contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.925 0.014 296)", fontSize: 12 }}
                />
                <Area type="monotone" dataKey="views" stroke={CHART_COLOR} strokeWidth={2.5} fill="url(#viewsFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="shadow-card">
          <CardContent className="p-5">
            <p className="mb-4 text-sm font-semibold">Klik per Link</p>
            <ClickList items={a.links} emptyLabel="Belum ada klik link." accent={CHART_COLOR} />
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-5">
            <p className="mb-4 text-sm font-semibold">Klik per Produk</p>
            <ClickList items={a.products} emptyLabel="Belum ada klik produk." accent={CHART_COLOR} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function AnalyticsSkeleton() {
  return <Skeleton className="h-64 w-full" />;
}
