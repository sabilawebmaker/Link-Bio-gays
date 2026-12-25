import { queryOptions } from "@tanstack/react-query";

import { waitForAuthReady } from "@/lib/firebase";
import {
  fetchAdminProfile,
  fetchOwnerAnalytics,
  fetchOwnerLinks,
  fetchOwnerProducts,
} from "@/lib/firebase-data";
import type { LinkItem, Profile, ProductItem, ProfileAnalytics } from "@/lib/types";

async function requireUserId(): Promise<string> {
  const user = await waitForAuthReady();
  if (!user) throw new Error("Sesi berakhir. Silakan masuk kembali.");
  return user.uid;
}

export interface AdminProfile {
  profile: Profile;
  avatarUrl: string | null;
  backgroundVideoUrl: string | null;
}

export const profileQuery = queryOptions({
  queryKey: ["cb", "profile"],
  queryFn: async (): Promise<AdminProfile> => {
    const uid = await requireUserId();
    const profile = await fetchAdminProfile(uid);
    return {
      profile,
      avatarUrl: profile.avatar_url,
      backgroundVideoUrl: profile.background_video_path,
    };
  },
});

export const linksQuery = queryOptions({
  queryKey: ["cb", "links"],
  queryFn: async (): Promise<LinkItem[]> => {
    const uid = await requireUserId();
    return fetchOwnerLinks(uid);
  },
});

export const productsQuery = queryOptions({
  queryKey: ["cb", "products"],
  queryFn: async (): Promise<(ProductItem & { imageUrl: string | null })[]> => {
    const uid = await requireUserId();
    return fetchOwnerProducts(uid);
  },
});

export const analyticsQuery = queryOptions({
  queryKey: ["cb", "analytics"],
  queryFn: async (): Promise<ProfileAnalytics> => {
    const uid = await requireUserId();
    return fetchOwnerAnalytics(uid);
  },
});
