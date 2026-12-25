export interface SocialLink {
  platform: string;
  url: string;
}

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  accent_color: string;
  font_family: string;
  layout: string;
  button_style: string;
  background_style: string;
  background_video_path: string | null;
  background_overlay_opacity: number;
  link_card_size: string;
  link_card_shape: string;
  link_card_color: string;
  link_card_position: string;
  link_card_opacity: number;
  product_card_size: string;
  product_card_shape: string;
  product_card_color: string;
  product_card_position: string;
  product_card_opacity: number;
  socials: SocialLink[];
  seo_title: string | null;
  seo_description: string | null;
  campaign_banner_url?: string | null;
  is_public: boolean;
}

export interface LinkItem {
  id: string;
  profile_id: string;
  title: string;
  url: string;
  description: string;
  icon: string;
  position: number;
  is_active: boolean;
}

export type ProductPlatform = "" | "shopee" | "tiktok";

export interface ProductItem {
  id: string;
  profile_id: string;
  title: string;
  url: string;
  description: string;
  image_url: string | null;
  price: string;
  badge: string;
  platform?: ProductPlatform;
  position: number;
  is_active: boolean;
}

/** Data returned to the shared bio renderer (public page + dashboard preview). */
export interface BioData {
  profile: Profile;
  links: LinkItem[];
  products: ProductItem[];
  /** Fully resolvable URL (signed storage URL or absolute http URL) or null. */
  avatarUrl: string | null;
  backgroundVideoUrl: string | null;
}

export interface ProfileAnalytics {
  viewsTotal: number;
  views30d: number;
  views7d: number;
  clicksTotal: number;
  clicks30d: number;
  productClicksTotal: number;
  daily: { date: string; views: number }[];
  links: { id: string; title: string; clicks: number }[];
  products: { id: string; title: string; clicks: number }[];
}
