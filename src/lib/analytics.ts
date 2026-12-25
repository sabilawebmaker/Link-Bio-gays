import {
  trackPublicLinkClick,
  trackPublicProductClick,
  trackPublicProfileView,
} from "@/lib/firebase-data";
import type { LinkItem, ProductItem } from "@/lib/types";

/**
 * Fire-and-forget event tracking from the public bio page backed by Firestore counters.
 */
export function trackProfileView(profileId: string, username: string) {
  if (typeof window === "undefined") return;
  const dedupeKey = `cb-view-${username}`;
  try {
    if (sessionStorage.getItem(dedupeKey)) return;
    sessionStorage.setItem(dedupeKey, "1");
  } catch {
    // Storage may be unavailable (private mode); still count the view.
  }
  void trackPublicProfileView(profileId);
}

export function trackLinkClick(link: Pick<LinkItem, "profile_id" | "id">) {
  void trackPublicLinkClick(link.profile_id, link.id);
}

export function trackProductClick(product: Pick<ProductItem, "profile_id" | "id">) {
  void trackPublicProductClick(product.profile_id, product.id);
}
