import {
  ArrowUpRight,
  Book,
  Calendar,
  Camera,
  Facebook,
  FileText,
  Github,
  Globe,
  Heart,
  Instagram,
  Linkedin,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Music2,
  Phone,
  Play,
  Search,
  ShoppingBag,
  Star,
  Twitter,
  Video,
  X,
  Youtube,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { accentOf, fontOf, MARKETPLACE_PLATFORMS } from "@/lib/theme";
import type { BioData } from "@/lib/types";

export const LINK_ICON_OPTIONS: { value: string; label: string }[] = [
  { value: "link", label: "Tautan" },
  { value: "globe", label: "Website" },
  { value: "instagram", label: "Instagram" },
  { value: "youtube", label: "YouTube" },
  { value: "x", label: "X / Twitter" },
  { value: "tiktok", label: "TikTok" },
  { value: "github", label: "GitHub" },
  { value: "mail", label: "Email" },
  { value: "calendar", label: "Jadwal" },
  { value: "shopping-bag", label: "Toko" },
  { value: "video", label: "Video" },
  { value: "music", label: "Musik" },
  { value: "book", label: "Buku" },
  { value: "camera", label: "Foto" },
  { value: "map-pin", label: "Lokasi" },
  { value: "star", label: "Unggulan" },
  { value: "heart", label: "Favorit" },
  { value: "play", label: "Podcast" },
  { value: "file-text", label: "Artikel" },
  { value: "phone", label: "Kontak" },
];

export const LINK_ICONS: Record<string, LucideIcon> = {
  link: Link2,
  globe: Globe,
  instagram: Instagram,
  youtube: Youtube,
  x: Twitter,
  tiktok: Music2,
  github: Github,
  mail: Mail,
  calendar: Calendar,
  "shopping-bag": ShoppingBag,
  video: Video,
  music: Music2,
  book: Book,
  camera: Camera,
  "map-pin": MapPin,
  star: Star,
  heart: Heart,
  play: Play,
  "file-text": FileText,
  phone: Phone,
};

export const SOCIAL_PLATFORMS: { value: string; label: string }[] = [
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "youtube", label: "YouTube" },
  { value: "x", label: "X / Twitter" },
  { value: "facebook", label: "Facebook" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "github", label: "GitHub" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "Email" },
];

const SOCIAL_ICONS: Record<string, LucideIcon> = {
  instagram: Instagram,
  tiktok: Music2,
  youtube: Youtube,
  x: Twitter,
  facebook: Facebook,
  linkedin: Linkedin,
  github: Github,
  whatsapp: MessageCircle,
  email: Mail,
};

const CARD_WIDTHS: Record<string, string> = {
  compact: "72%",
  standard: "88%",
  wide: "100%",
};

const CARD_SHAPES: Record<string, string> = {
  oval: "rounded-full",
  rounded: "rounded-xl",
  square: "rounded-none",
};

const LINK_PADDING: Record<string, string> = {
  compact: "px-3 py-2.5",
  standard: "px-4 py-3.5",
  wide: "px-5 py-4",
};

const LINK_ICON_SIZE: Record<string, string> = {
  compact: "h-8 w-8",
  standard: "h-10 w-10",
  wide: "h-11 w-11",
};

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "CB";
}

function positionStyle(position: string): CSSProperties {
  if (position === "left") return { marginRight: "auto" };
  if (position === "right") return { marginLeft: "auto" };
  return { marginLeft: "auto", marginRight: "auto" };
}

interface BioPageProps {
  data: BioData;
  /** True on the real public page (clicks work + are tracked). False inside the dashboard preview. */
  interactive?: boolean;
  onLinkClick?: (linkId: string) => void;
  onProductClick?: (productId: string) => void;
}

export function BioPage({ data, interactive = true, onLinkClick, onProductClick }: BioPageProps) {
  const { profile, links, products, avatarUrl, backgroundVideoUrl } = data;
  const accent = accentOf(profile.accent_color);
  const linkAccent = accentOf(profile.link_card_color === "accent" ? profile.accent_color : profile.link_card_color);
  const productAccent = accentOf(profile.product_card_color === "accent" ? profile.accent_color : profile.product_card_color);
  const font = fontOf(profile.font_family);
  const left = profile.layout === "left";
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  const normalizedSearch = searchTerm.trim().toLocaleLowerCase();
  const visibleLinks = normalizedSearch
    ? links.filter((link) => `${link.title} ${link.description}`.toLocaleLowerCase().includes(normalizedSearch))
    : links;
  const visibleProducts = normalizedSearch
    ? products.filter((product) => `${product.title} ${product.description}`.toLocaleLowerCase().includes(normalizedSearch))
    : products;
  const noSearchResults = normalizedSearch.length > 0 && visibleLinks.length === 0 && visibleProducts.length === 0;

  const linkStyle =
    profile.button_style === "solid"
      ? { backgroundColor: linkAccent.base, color: "var(--color-primary-foreground)" }
      : profile.button_style === "outline"
        ? { backgroundColor: "transparent", color: linkAccent.deep, border: `1.5px solid ${linkAccent.base}` }
        : { backgroundColor: linkAccent.soft, color: linkAccent.deep };

  const iconChipStyle =
    profile.button_style === "solid"
      ? { backgroundColor: "color-mix(in srgb, var(--color-background) 20%, transparent)", color: "var(--color-primary-foreground)" }
      : { backgroundColor: "var(--color-background)", color: linkAccent.deep };

  const productActionStyle =
    profile.button_style === "outline"
      ? { backgroundColor: "transparent", color: productAccent.deep, border: `1.5px solid ${productAccent.base}` }
      : profile.button_style === "soft"
        ? { backgroundColor: productAccent.soft, color: productAccent.deep }
        : { backgroundColor: productAccent.base, color: "var(--color-primary-foreground)" };

  const pageStyle: CSSProperties = (() => {
    const base: CSSProperties = { fontFamily: font.stack };
    if (profile.background_style === "soft" || profile.background_style === "video") {
      return { ...base, backgroundColor: accent.soft };
    }
    if (profile.background_style === "gradient") {
      return {
        ...base,
        backgroundImage: `linear-gradient(180deg, ${accent.soft} 0%, var(--color-background) 100%)`,
        backgroundColor: "var(--color-background)",
      };
    }
    if (profile.background_style === "sunset") {
      return {
        ...base,
        backgroundImage: `linear-gradient(160deg, ${accent.soft} 0%, oklch(0.96 0.04 55) 48%, var(--color-background) 100%)`,
        backgroundColor: "var(--color-background)",
      };
    }
    if (profile.background_style === "dots") {
      return {
        ...base,
        backgroundColor: "var(--color-background)",
        backgroundImage: `radial-gradient(color-mix(in srgb, ${accent.base} 28%, transparent) 1.4px, transparent 1.4px)`,
        backgroundSize: "18px 18px",
      };
    }
    if (profile.background_style === "grid") {
      return {
        ...base,
        backgroundColor: "var(--color-background)",
        backgroundImage: `linear-gradient(to right, color-mix(in srgb, ${accent.base} 14%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, ${accent.base} 14%, transparent) 1px, transparent 1px)`,
        backgroundSize: "24px 24px",
      };
    }
    return { ...base, backgroundColor: "var(--color-background)" };
  })();

  const linkWidth = CARD_WIDTHS[profile.link_card_size] ?? CARD_WIDTHS["standard"];
  const productGridGap =
    profile.product_card_size === "compact" ? "gap-2" : profile.product_card_size === "wide" ? "gap-3" : "gap-2.5";
  const linkShape = CARD_SHAPES[profile.link_card_shape] ?? CARD_SHAPES["rounded"];
  const productShape = CARD_SHAPES[profile.product_card_shape] ?? CARD_SHAPES["rounded"];
  const linkPadding = LINK_PADDING[profile.link_card_size] ?? LINK_PADDING["standard"];
  const linkIconSize = LINK_ICON_SIZE[profile.link_card_size] ?? LINK_ICON_SIZE["standard"];

  return (
    <div
      className="relative isolate min-h-dvh px-6 py-10"
      style={pageStyle}
      onClickCapture={(event) => {
        if (interactive) return;
        const anchor = (event.target as HTMLElement).closest("a");
        if (anchor) event.preventDefault();
      }}
    >
      {profile.background_style === "video" && backgroundVideoUrl ? (
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          <video
            src={backgroundVideoUrl}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-background"
            style={{ opacity: profile.background_overlay_opacity / 100 }}
          />
        </div>
      ) : null}

      <div className={`relative z-10 mx-auto flex w-full max-w-[420px] flex-col ${left ? "items-start text-left" : "items-center text-center"}`}>
        {profile.campaign_banner_url ? (
          <div className="mb-3 w-full overflow-hidden rounded-2xl border bg-card shadow-card" style={{ borderColor: accent.soft }}>
            <img
              src={profile.campaign_banner_url}
              alt={`Banner ${profile.display_name || profile.username}`}
              className="aspect-[16/7] w-full object-cover"
            />
          </div>
        ) : null}

        <div className="mb-4 flex min-h-10 w-full items-center justify-end gap-2">
          <div
            className={`overflow-hidden transition-[width,opacity] duration-300 ease-out motion-reduce:transition-none ${
              searchOpen ? "w-full max-w-64 opacity-100" : "w-0 opacity-0"
            }`}
          >
            <Input
              ref={searchInputRef}
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setSearchOpen(false);
                  setSearchTerm("");
                }
              }}
              placeholder="Cari tautan atau produk"
              aria-label="Cari tautan atau produk"
              aria-hidden={!searchOpen}
              tabIndex={searchOpen ? 0 : -1}
              disabled={!searchOpen}
              className="h-9 bg-background/90 text-sm"
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 rounded-full border bg-background/80"
            aria-label={searchOpen ? "Tutup pencarian" : "Buka pencarian"}
            aria-expanded={searchOpen}
            onClick={() => {
              setSearchOpen((open) => !open);
              if (searchOpen) setSearchTerm("");
            }}
          >
            {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </Button>
        </div>

        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={profile.display_name || profile.username}
            className="h-24 w-24 rounded-full object-cover shadow-soft"
            style={{ border: `3px solid ${accent.soft}` }}
          />
        ) : (
          <div
            className="flex h-24 w-24 items-center justify-center rounded-full text-2xl font-bold shadow-soft"
            style={{ backgroundColor: accent.soft, color: accent.deep }}
          >
            {initialsOf(profile.display_name || profile.username)}
          </div>
        )}

        <h1 className="mt-4 text-xl font-bold tracking-tight">{profile.display_name || profile.username}</h1>
        <p className="mt-0.5 text-xs font-medium" style={{ color: accent.deep }}>
          @{profile.username}
        </p>
        {profile.bio ? (
          <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">{profile.bio}</p>
        ) : null}

        {profile.socials.length > 0 ? (
          <div className={`mt-4 flex gap-2 ${left ? "" : "justify-center"}`}>
            {profile.socials.map((social, index) => {
              const Icon = SOCIAL_ICONS[social.platform];
              if (!Icon) return null;
              return (
                <a
                  key={`${social.platform}-${index}`}
                  href={social.platform === "email" ? `mailto:${social.url}` : social.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label={social.platform}
                  className="flex h-10 w-10 items-center justify-center rounded-full transition hover:scale-105"
                  style={{ backgroundColor: accent.soft, color: accent.deep }}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              );
            })}
          </div>
        ) : null}

        {noSearchResults ? (
          <p className="mt-6 w-full text-sm text-muted-foreground" role="status">
            Tidak ada hasil untuk “{searchTerm.trim()}”.
          </p>
        ) : null}

        <div className="mt-6 flex w-full flex-col gap-3">
          {visibleLinks.map((link) => {
            const Icon = LINK_ICONS[link.icon] ?? Link2;
            return (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                onClick={() => onLinkClick?.(link.id)}
                className={`flex items-center gap-3 transition-all duration-200 hover:-translate-y-0.5 ${linkShape} ${linkPadding}`}
                style={{
                  ...linkStyle,
                  width: linkWidth,
                  ...positionStyle(profile.link_card_position),
                  opacity: profile.link_card_opacity / 100,
                  boxShadow: profile.button_style === "outline" ? "none" : "var(--shadow-card)",
                }}
              >
                <span className={`flex shrink-0 items-center justify-center ${linkShape} ${linkIconSize}`} style={iconChipStyle}>
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-[15px] font-semibold">{link.title}</span>
                  {link.description ? <span className="block truncate text-xs opacity-75">{link.description}</span> : null}
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60" />
              </a>
            );
          })}
        </div>

        {visibleProducts.length > 0 ? (
          <div className="mt-10 w-full">
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] opacity-60">Rekomendasi Produk</p>
            <div className={`grid grid-cols-2 ${productGridGap}`}>
              {visibleProducts.map((product) => {
                const platformInfo =
                  product.platform === "shopee"
                    ? MARKETPLACE_PLATFORMS.shopee
                    : product.platform === "tiktok"
                      ? MARKETPLACE_PLATFORMS.tiktok
                      : null;

                return (
                  <a
                    key={product.id}
                    href={product.url}
                    target="_blank"
                    rel="noopener noreferrer sponsored nofollow"
                    onClick={() => onProductClick?.(product.id)}
                    className={`flex h-full flex-col overflow-hidden border bg-card text-left shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift ${productShape}`}
                    style={{
                      opacity: profile.product_card_opacity / 100,
                      borderColor: productAccent.soft,
                    }}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden" style={{ backgroundColor: productAccent.soft }}>
                      {product.image_url ? (
                        <img src={product.image_url} alt={product.title} className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ShoppingBag className="h-6 w-6 opacity-30" style={{ color: productAccent.deep }} />
                        </div>
                      )}
                      {product.badge || platformInfo ? (
                        <div className="absolute left-1.5 right-1.5 top-1.5 flex items-center gap-1">
                          {platformInfo ? (
                            <span
                              className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-md bg-background/95 p-0.5 shadow-card"
                              title={platformInfo.label}
                            >
                              <img src={platformInfo.logo} alt={platformInfo.label} className="h-full w-full object-contain" />
                            </span>
                          ) : null}
                          {product.badge ? (
                            <span
                              className="truncate rounded-full bg-background/95 px-1.5 py-0.5 text-[10px] font-bold leading-tight shadow-card"
                              style={{ color: productAccent.deep }}
                            >
                              {product.badge}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex flex-1 flex-col p-2.5">
                      <h3 className="line-clamp-2 text-[12.5px] font-semibold leading-snug">{product.title}</h3>
                      {product.price ? (
                        <span className="mt-1 block text-xs font-bold" style={{ color: productAccent.deep }}>
                          {product.price}
                        </span>
                      ) : null}
                      {product.description ? (
                        <p className="mt-1 line-clamp-2 text-[10.5px] leading-snug text-muted-foreground">{product.description}</p>
                      ) : null}
                      <div className="mt-auto pt-2">
                        <span
                          className="flex w-full items-center justify-center rounded-lg py-1.5 text-[11px] font-semibold"
                          style={productActionStyle}
                        >
                          Lihat Produk
                        </span>
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        ) : null}

        <p className="mt-12 text-[11px] font-medium text-muted-foreground">
          Dibuat dengan{" "}
          <a href="/" target="_blank" rel="noopener" className="font-bold underline underline-offset-2" style={{ color: accent.deep }}>
            CreatorBio
          </a>
        </p>
      </div>
    </div>
  );
}