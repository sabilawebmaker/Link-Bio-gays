export interface AccentPreset {
  label: string;
  base: string;
  deep: string;
  soft: string;
}

export const ACCENT_PRESETS: Record<string, AccentPreset> = {
  violet: { label: "Ungu", base: "oklch(0.56 0.18 293)", deep: "oklch(0.46 0.16 293)", soft: "oklch(0.955 0.04 293)" },
  indigo: { label: "Indigo", base: "oklch(0.52 0.19 272)", deep: "oklch(0.42 0.16 272)", soft: "oklch(0.952 0.04 272)" },
  blue: { label: "Biru", base: "oklch(0.56 0.15 250)", deep: "oklch(0.45 0.13 250)", soft: "oklch(0.955 0.03 250)" },
  sky: { label: "Langit", base: "oklch(0.62 0.14 230)", deep: "oklch(0.48 0.12 230)", soft: "oklch(0.958 0.035 230)" },
  teal: { label: "Teal", base: "oklch(0.58 0.12 190)", deep: "oklch(0.44 0.1 190)", soft: "oklch(0.956 0.032 190)" },
  emerald: { label: "Hijau", base: "oklch(0.58 0.13 165)", deep: "oklch(0.45 0.11 165)", soft: "oklch(0.955 0.035 165)" },
  lime: { label: "Lime", base: "oklch(0.66 0.17 132)", deep: "oklch(0.48 0.13 132)", soft: "oklch(0.96 0.045 132)" },
  amber: { label: "Emas", base: "oklch(0.68 0.14 75)", deep: "oklch(0.53 0.12 75)", soft: "oklch(0.96 0.05 85)" },
  orange: { label: "Oranye", base: "oklch(0.64 0.19 42)", deep: "oklch(0.5 0.16 42)", soft: "oklch(0.96 0.045 45)" },
  rose: { label: "Merah Muda", base: "oklch(0.6 0.18 15)", deep: "oklch(0.49 0.15 15)", soft: "oklch(0.955 0.04 15)" },
  pink: { label: "Sakura", base: "oklch(0.64 0.19 350)", deep: "oklch(0.5 0.16 350)", soft: "oklch(0.96 0.04 350)" },
  slate: { label: "Netral", base: "oklch(0.45 0.02 275)", deep: "oklch(0.35 0.02 275)", soft: "oklch(0.955 0.01 275)" },
};

export const FONT_PRESETS: Record<string, { label: string; stack: string }> = {
  jakarta: { label: "Plus Jakarta Sans", stack: "'Plus Jakarta Sans', sans-serif" },
  outfit: { label: "Outfit", stack: "'Outfit', sans-serif" },
  dm: { label: "DM Sans", stack: "'DM Sans', sans-serif" },
  poppins: { label: "Poppins", stack: "'Poppins', sans-serif" },
  sora: { label: "Sora", stack: "'Sora', sans-serif" },
  space: { label: "Space Grotesk", stack: "'Space Grotesk', sans-serif" },
  quicksand: { label: "Quicksand", stack: "'Quicksand', sans-serif" },
  lora: { label: "Lora", stack: "'Lora', serif" },
  playfair: { label: "Playfair Display", stack: "'Playfair Display', serif" },
  mono: { label: "Space Mono", stack: "'Space Mono', monospace" },
};

export const BUTTON_STYLES: Record<string, { label: string }> = {
  soft: { label: "Lembut" },
  solid: { label: "Penuh" },
  outline: { label: "Garis" },
};

export const LAYOUT_PRESETS: Record<string, { label: string }> = {
  stacked: { label: "Tengah" },
  left: { label: "Kiri" },
};

export interface BackgroundPreset {
  value: string;
  label: string;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  { value: "plain", label: "Putih" },
  { value: "soft", label: "Warna lembut" },
  { value: "gradient", label: "Gradasi" },
  { value: "sunset", label: "Gradasi hangat" },
  { value: "dots", label: "Pola titik" },
  { value: "grid", label: "Pola kotak" },
  { value: "video", label: "Video berulang" },
];

export interface ThemeTemplate {
  id: string;
  label: string;
  swatch: string;
  patch: {
    accent_color: string;
    font_family: string;
    button_style: string;
    background_style: string;
    link_card_shape: string;
    product_card_shape: string;
  };
}

export const THEME_TEMPLATES: ThemeTemplate[] = [
  {
    id: "lavender",
    label: "Lavender Soft",
    swatch: "linear-gradient(135deg, oklch(0.94 0.05 293), oklch(0.56 0.18 293))",
    patch: {
      accent_color: "violet",
      font_family: "jakarta",
      button_style: "soft",
      background_style: "gradient",
      link_card_shape: "rounded",
      product_card_shape: "rounded",
    },
  },
  {
    id: "ocean",
    label: "Ocean Clean",
    swatch: "linear-gradient(135deg, oklch(0.95 0.04 230), oklch(0.56 0.15 250))",
    patch: {
      accent_color: "blue",
      font_family: "outfit",
      button_style: "solid",
      background_style: "dots",
      link_card_shape: "oval",
      product_card_shape: "rounded",
    },
  },
  {
    id: "shopee",
    label: "Promo Oranye",
    swatch: "linear-gradient(135deg, oklch(0.96 0.05 50), oklch(0.64 0.19 42))",
    patch: {
      accent_color: "orange",
      font_family: "poppins",
      button_style: "solid",
      background_style: "sunset",
      link_card_shape: "rounded",
      product_card_shape: "rounded",
    },
  },
  {
    id: "sakura",
    label: "Sakura Pastel",
    swatch: "linear-gradient(135deg, oklch(0.96 0.04 350), oklch(0.64 0.19 350))",
    patch: {
      accent_color: "pink",
      font_family: "quicksand",
      button_style: "soft",
      background_style: "soft",
      link_card_shape: "oval",
      product_card_shape: "rounded",
    },
  },
  {
    id: "editorial",
    label: "Editorial",
    swatch: "linear-gradient(135deg, oklch(0.96 0.01 275), oklch(0.35 0.02 275))",
    patch: {
      accent_color: "slate",
      font_family: "playfair",
      button_style: "outline",
      background_style: "plain",
      link_card_shape: "square",
      product_card_shape: "square",
    },
  },
  {
    id: "mint",
    label: "Mint Grid",
    swatch: "linear-gradient(135deg, oklch(0.95 0.035 165), oklch(0.58 0.13 165))",
    patch: {
      accent_color: "emerald",
      font_family: "space",
      button_style: "outline",
      background_style: "grid",
      link_card_shape: "rounded",
      product_card_shape: "rounded",
    },
  },
];

export const MARKETPLACE_PLATFORMS = {
  shopee: {
    value: "shopee" as const,
    label: "Shopee",
    logo: "/assets/aistudio/e775515a03c7e594380cc67e366a6cc9_d036f086.jpg",
  },
  tiktok: {
    value: "tiktok" as const,
    label: "TikTok Shop",
    logo: "/assets/aistudio/0cb5122ad79e21291880648679d3af7f_4de228c0.jpg",
  },
};

export function accentOf(key?: string | null): AccentPreset {
  const fallback = ACCENT_PRESETS["violet"]!;
  if (!key) return fallback;
  return ACCENT_PRESETS[key] ?? fallback;
}

export function fontOf(key?: string | null): { label: string; stack: string } {
  const fallback = FONT_PRESETS["jakarta"]!;
  if (!key) return fallback;
  return FONT_PRESETS[key] ?? fallback;
}
