import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";

import { db, FIREBASE_CONFIG, handleFirestoreError, OperationType, storage } from "@/lib/firebase";
import { sanitizeUsername, USERNAME_PATTERN } from "@/lib/firebase-auth";
import { compressImageToDataUrl } from "@/lib/image-compression";
import type {
  BioData,
  LinkItem,
  Profile,
  ProductItem,
  ProductPlatform,
  ProfileAnalytics,
  SocialLink,
} from "@/lib/types";

export const MAX_IMAGE_REF_LENGTH = 250000;

function mapProfile(id: string, data: DocumentData): Profile {
  return {
    id,
    username: String(data["username"] ?? ""),
    display_name: String(data["display_name"] ?? ""),
    bio: String(data["bio"] ?? ""),
    avatar_url: (data["avatar_url"] as string | null) ?? null,
    accent_color: String(data["accent_color"] ?? "violet"),
    font_family: String(data["font_family"] ?? "jakarta"),
    layout: String(data["layout"] ?? "stacked"),
    button_style: String(data["button_style"] ?? "solid"),
    background_style: String(data["background_style"] ?? "plain"),
    background_video_path: (data["background_video_path"] as string | null) ?? null,
    background_overlay_opacity: Number(data["background_overlay_opacity"] ?? 40),
    link_card_size: String(data["link_card_size"] ?? "standard"),
    link_card_shape: String(data["link_card_shape"] ?? "rounded"),
    link_card_color: String(data["link_card_color"] ?? "accent"),
    link_card_position: String(data["link_card_position"] ?? "center"),
    link_card_opacity: Number(data["link_card_opacity"] ?? 100),
    product_card_size: String(data["product_card_size"] ?? "standard"),
    product_card_shape: String(data["product_card_shape"] ?? "rounded"),
    product_card_color: String(data["product_card_color"] ?? "accent"),
    product_card_position: String(data["product_card_position"] ?? "center"),
    product_card_opacity: Number(data["product_card_opacity"] ?? 100),
    socials: Array.isArray(data["socials"]) ? (data["socials"] as SocialLink[]).slice(0, 9) : [],
    seo_title: (data["seo_title"] as string | null) ?? null,
    seo_description: (data["seo_description"] as string | null) ?? null,
    campaign_banner_url: (data["campaign_banner_url"] as string | null) ?? null,
    is_public: Boolean(data["is_public"]),
  };
}

function mapLink(id: string, data: DocumentData): LinkItem & { click_count: number } {
  return {
    id,
    profile_id: String(data["profile_id"] ?? ""),
    title: String(data["title"] ?? ""),
    url: String(data["url"] ?? ""),
    description: String(data["description"] ?? ""),
    icon: String(data["icon"] ?? "link"),
    position: Number(data["position"] ?? 0),
    is_active: Boolean(data["is_active"]),
    click_count: Number(data["click_count"] ?? 0),
  };
}

function mapProduct(id: string, data: DocumentData): ProductItem & { click_count: number } {
  return {
    id,
    profile_id: String(data["profile_id"] ?? ""),
    title: String(data["title"] ?? ""),
    url: String(data["url"] ?? ""),
    description: String(data["description"] ?? ""),
    image_url: (data["image_url"] as string | null) ?? null,
    price: String(data["price"] ?? ""),
    badge: String(data["badge"] ?? ""),
    platform: (["shopee", "tiktok"].includes(String(data["platform"] ?? ""))
      ? String(data["platform"])
      : "") as ProductPlatform,
    position: Number(data["position"] ?? 0),
    is_active: Boolean(data["is_active"]),
    click_count: Number(data["click_count"] ?? 0),
  };
}

function clampOpacity(val: number | undefined, fallback: number): number {
  const num = Number.isFinite(val) ? Number(val) : fallback;
  return Math.max(0, Math.min(100, num));
}

function sanitizeNullableUrl(value: string | null | undefined, maxLen = 2048): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function sanitizeSocials(socials: SocialLink[] | undefined): SocialLink[] {
  if (!Array.isArray(socials)) return [];
  return socials.slice(0, 9).map((s) => ({
    platform: String(s.platform ?? "instagram").slice(0, 40),
    url: String(s.url ?? "").trim().slice(0, 2048),
  }));
}

export async function fetchAdminProfile(uid: string): Promise<Profile> {
  const path = `profiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, "profiles", uid));
    if (!snap.exists()) throw new Error("Profil tidak ditemukan.");
    return mapProfile(snap.id, snap.data());
  } catch (error) {
    if (error instanceof Error && error.message === "Profil tidak ditemukan.") throw error;
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateProfileDoc(
  uid: string,
  currentProfile: Profile,
  patch: Partial<Profile>,
): Promise<void> {
  const path = `profiles/${uid}`;
  const nextUsername = patch.username !== undefined ? sanitizeUsername(patch.username) : currentProfile.username;
  if (!USERNAME_PATTERN.test(nextUsername)) {
    throw new Error("Username 3-30 karakter, hanya huruf kecil, angka, dan tanda hubung.");
  }

  const updateFields: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (nextUsername !== currentProfile.username) updateFields["username"] = nextUsername;
  if (patch.display_name !== undefined) updateFields["display_name"] = patch.display_name.trim().slice(0, 120);
  if (patch.bio !== undefined) updateFields["bio"] = patch.bio.slice(0, 1000);
  if (patch.avatar_url !== undefined) {
    updateFields["avatar_url"] = sanitizeNullableUrl(patch.avatar_url, MAX_IMAGE_REF_LENGTH);
  }
  if (patch.accent_color !== undefined) updateFields["accent_color"] = patch.accent_color.slice(0, 40);
  if (patch.font_family !== undefined) updateFields["font_family"] = patch.font_family.slice(0, 40);
  if (patch.layout !== undefined) updateFields["layout"] = patch.layout;
  if (patch.button_style !== undefined) updateFields["button_style"] = patch.button_style;
  if (patch.background_style !== undefined) updateFields["background_style"] = patch.background_style;
  if (patch.background_video_path !== undefined) {
    updateFields["background_video_path"] = sanitizeNullableUrl(patch.background_video_path, 500);
  }
  if (patch.background_overlay_opacity !== undefined) {
    updateFields["background_overlay_opacity"] = clampOpacity(
      patch.background_overlay_opacity,
      currentProfile.background_overlay_opacity,
    );
  }
  if (patch.link_card_size !== undefined) updateFields["link_card_size"] = patch.link_card_size;
  if (patch.link_card_shape !== undefined) updateFields["link_card_shape"] = patch.link_card_shape;
  if (patch.link_card_color !== undefined) updateFields["link_card_color"] = patch.link_card_color.slice(0, 40);
  if (patch.link_card_position !== undefined) updateFields["link_card_position"] = patch.link_card_position;
  if (patch.link_card_opacity !== undefined) {
    updateFields["link_card_opacity"] = clampOpacity(patch.link_card_opacity, currentProfile.link_card_opacity);
  }
  if (patch.product_card_size !== undefined) updateFields["product_card_size"] = patch.product_card_size;
  if (patch.product_card_shape !== undefined) updateFields["product_card_shape"] = patch.product_card_shape;
  if (patch.product_card_color !== undefined) updateFields["product_card_color"] = patch.product_card_color.slice(0, 40);
  if (patch.product_card_position !== undefined) updateFields["product_card_position"] = patch.product_card_position;
  if (patch.product_card_opacity !== undefined) {
    updateFields["product_card_opacity"] = clampOpacity(
      patch.product_card_opacity,
      currentProfile.product_card_opacity,
    );
  }
  if (patch.socials !== undefined) updateFields["socials"] = sanitizeSocials(patch.socials);
  if (patch.seo_title !== undefined) updateFields["seo_title"] = sanitizeNullableUrl(patch.seo_title, 160);
  if (patch.seo_description !== undefined) {
    updateFields["seo_description"] = sanitizeNullableUrl(patch.seo_description, 320);
  }
  if (patch.campaign_banner_url !== undefined) {
    updateFields["campaign_banner_url"] = sanitizeNullableUrl(
      patch.campaign_banner_url,
      MAX_IMAGE_REF_LENGTH,
    );
  }
  if (patch.is_public !== undefined) updateFields["is_public"] = Boolean(patch.is_public);

  if (nextUsername !== currentProfile.username) {
    const newRef = doc(db, "usernames", nextUsername);
    const existingSnap = await getDoc(newRef);
    if (existingSnap.exists()) {
      throw new Error("Username sudah dipakai. Silakan pilih username lain.");
    }
    const batch = writeBatch(db);
    batch.set(newRef, {
      username: nextUsername,
      profile_id: uid,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, "profiles", uid), updateFields);
    batch.delete(doc(db, "usernames", currentProfile.username));
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  try {
    await updateDoc(doc(db, "profiles", uid), updateFields);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchOwnerLinks(uid: string): Promise<(LinkItem & { click_count: number })[]> {
  const path = `profiles/${uid}/links`;
  try {
    const q = query(collection(db, "profiles", uid, "links"), orderBy("position", "asc"), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapLink(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createLinkDoc(
  uid: string,
  values: { title: string; url: string; description: string; icon: string; is_active: boolean },
  position: number,
): Promise<void> {
  const path = `profiles/${uid}/links`;
  try {
    await addDoc(collection(db, "profiles", uid, "links"), {
      profile_id: uid,
      title: values.title.trim().slice(0, 160),
      url: values.url.trim().slice(0, 2048),
      description: values.description.trim().slice(0, 400),
      icon: values.icon.slice(0, 40) || "link",
      position: Math.max(0, Math.floor(position)),
      is_active: Boolean(values.is_active),
      click_count: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLinkDoc(
  uid: string,
  linkId: string,
  patch: Partial<Pick<LinkItem, "title" | "url" | "description" | "icon" | "position" | "is_active">>,
): Promise<void> {
  const path = `profiles/${uid}/links/${linkId}`;
  const data: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) data["title"] = patch.title.trim().slice(0, 160);
  if (patch.url !== undefined) data["url"] = patch.url.trim().slice(0, 2048);
  if (patch.description !== undefined) data["description"] = patch.description.trim().slice(0, 400);
  if (patch.icon !== undefined) data["icon"] = patch.icon.slice(0, 40) || "link";
  if (patch.position !== undefined) data["position"] = Math.max(0, Math.floor(patch.position));
  if (patch.is_active !== undefined) data["is_active"] = Boolean(patch.is_active);
  try {
    await updateDoc(doc(db, "profiles", uid, "links", linkId), data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLinkDoc(uid: string, linkId: string): Promise<void> {
  const path = `profiles/${uid}/links/${linkId}`;
  try {
    await deleteDoc(doc(db, "profiles", uid, "links", linkId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function swapLinkPositions(uid: string, first: LinkItem, second: LinkItem): Promise<void> {
  const path = `profiles/${uid}/links`;
  const batch = writeBatch(db);
  batch.update(doc(db, "profiles", uid, "links", first.id), {
    position: Math.max(0, Math.floor(second.position)),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, "profiles", uid, "links", second.id), {
    position: Math.max(0, Math.floor(first.position)),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchOwnerProducts(uid: string): Promise<(ProductItem & { imageUrl: string | null; click_count: number })[]> {
  const path = `profiles/${uid}/products`;
  try {
    const q = query(collection(db, "profiles", uid, "products"), orderBy("position", "asc"), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const p = mapProduct(d.id, d.data());
      return { ...p, imageUrl: p.image_url };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createProductDoc(
  uid: string,
  values: {
    title: string;
    url: string;
    description: string;
    image_url: string | null;
    price: string;
    badge: string;
    platform?: ProductPlatform;
    is_active: boolean;
  },
  position: number,
): Promise<void> {
  const path = `profiles/${uid}/products`;
  const platform: ProductPlatform =
    values.platform === "shopee" || values.platform === "tiktok" ? values.platform : "";
  try {
    await addDoc(collection(db, "profiles", uid, "products"), {
      profile_id: uid,
      title: values.title.trim().slice(0, 160),
      url: values.url.trim().slice(0, 2048),
      description: values.description.trim().slice(0, 600),
      image_url: sanitizeNullableUrl(values.image_url, MAX_IMAGE_REF_LENGTH),
      price: values.price.trim().slice(0, 60),
      badge: values.badge.trim().slice(0, 60),
      platform,
      position: Math.max(0, Math.floor(position)),
      is_active: Boolean(values.is_active),
      click_count: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProductDoc(
  uid: string,
  productId: string,
  patch: Partial<
    Pick<
      ProductItem,
      "title" | "url" | "description" | "image_url" | "price" | "badge" | "platform" | "position" | "is_active"
    >
  >,
): Promise<void> {
  const path = `profiles/${uid}/products/${productId}`;
  const data: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) data["title"] = patch.title.trim().slice(0, 160);
  if (patch.url !== undefined) data["url"] = patch.url.trim().slice(0, 2048);
  if (patch.description !== undefined) data["description"] = patch.description.trim().slice(0, 600);
  if (patch.image_url !== undefined) {
    data["image_url"] = sanitizeNullableUrl(patch.image_url, MAX_IMAGE_REF_LENGTH);
  }
  if (patch.price !== undefined) data["price"] = patch.price.trim().slice(0, 60);
  if (patch.badge !== undefined) data["badge"] = patch.badge.trim().slice(0, 60);
  if (patch.platform !== undefined) {
    data["platform"] = patch.platform === "shopee" || patch.platform === "tiktok" ? patch.platform : "";
  }
  if (patch.position !== undefined) data["position"] = Math.max(0, Math.floor(patch.position));
  if (patch.is_active !== undefined) data["is_active"] = Boolean(patch.is_active);
  try {
    await updateDoc(doc(db, "profiles", uid, "products", productId), data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductDoc(uid: string, productId: string): Promise<void> {
  const path = `profiles/${uid}/products/${productId}`;
  try {
    await deleteDoc(doc(db, "profiles", uid, "products", productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function swapProductPositions(uid: string, first: ProductItem, second: ProductItem): Promise<void> {
  const path = `profiles/${uid}/products`;
  const batch = writeBatch(db);
  batch.update(doc(db, "profiles", uid, "products", first.id), {
    position: Math.max(0, Math.floor(second.position)),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, "profiles", uid, "products", second.id), {
    position: Math.max(0, Math.floor(first.position)),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function fetchOwnerAnalytics(uid: string): Promise<ProfileAnalytics> {
  const today = new Date();
  const days: string[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(isoDate(d));
  }
  const startDay = days[0]!;
  const sevenDaysAgo = days[days.length - 7]!;

  try {
    const [statsSnap, dailySnap, links, products] = await Promise.all([
      getDoc(doc(db, "profiles", uid, "stats", "summary")),
      getDocs(
        query(
          collection(db, "profiles", uid, "dailyViews"),
          where("date", ">=", startDay),
          orderBy("date", "asc"),
          limit(31),
        ),
      ),
      fetchOwnerLinks(uid),
      fetchOwnerProducts(uid),
    ]);

    const dailyMap = new Map<string, number>();
    dailySnap.docs.forEach((d) => {
      const data = d.data();
      dailyMap.set(String(data["date"]), Number(data["views"] ?? 0));
    });

    const daily = days.map((date) => ({ date, views: dailyMap.get(date) ?? 0 }));
    const views30d = daily.reduce((sum, entry) => sum + entry.views, 0);
    const views7d = daily
      .filter((entry) => entry.date >= sevenDaysAgo)
      .reduce((sum, entry) => sum + entry.views, 0);

    const stats = statsSnap.exists() ? statsSnap.data() : {};
    return {
      viewsTotal: Number(stats["viewsTotal"] ?? views30d),
      views30d,
      views7d,
      clicksTotal: Number(stats["clicksTotal"] ?? 0),
      clicks30d: Number(stats["clicksTotal"] ?? 0),
      productClicksTotal: Number(stats["productClicksTotal"] ?? 0),
      daily,
      links: links
        .map((l) => ({ id: l.id, title: l.title, clicks: l.click_count }))
        .sort((a, b) => b.clicks - a.clicks),
      products: products
        .map((p) => ({ id: p.id, title: p.title, clicks: p.click_count }))
        .sort((a, b) => b.clicks - a.clicks),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `profiles/${uid}/stats/summary`);
  }
}

export async function fetchPublicBioByUsername(rawUsername: string): Promise<BioData | null> {
  const username = sanitizeUsername(rawUsername);
  if (!USERNAME_PATTERN.test(username)) return null;

  const usernameSnap = await getDoc(doc(db, "usernames", username));
  if (!usernameSnap.exists()) return null;

  const profileId = String(usernameSnap.data()["profile_id"] ?? "");
  if (!profileId) return null;

  const profileSnap = await getDoc(doc(db, "profiles", profileId));
  if (!profileSnap.exists() || !profileSnap.data()["is_public"]) return null;

  const profile = mapProfile(profileSnap.id, profileSnap.data());
  const [linksSnap, productsSnap] = await Promise.all([
    getDocs(query(collection(db, "profiles", profileId, "links"), where("is_active", "==", true), limit(100))),
    getDocs(query(collection(db, "profiles", profileId, "products"), where("is_active", "==", true), limit(100))),
  ]);

  const links = linksSnap.docs
    .map((d) => mapLink(d.id, d.data()))
    .sort((a, b) => a.position - b.position);
  const products = productsSnap.docs
    .map((d) => mapProduct(d.id, d.data()))
    .sort((a, b) => a.position - b.position);

  return {
    profile,
    links,
    products,
    avatarUrl: profile.avatar_url,
    backgroundVideoUrl: profile.background_video_path,
  };
}

export async function trackPublicProfileView(profileId: string): Promise<void> {
  const today = isoDate(new Date());
  const statsRef = doc(db, "profiles", profileId, "stats", "summary");
  const dailyRef = doc(db, "profiles", profileId, "dailyViews", today);

  try {
    await Promise.all([
      updateDoc(statsRef, { viewsTotal: increment(1) }).catch(() => undefined),
      runTransaction(db, async (tx) => {
        const snap = await tx.get(dailyRef);
        if (!snap.exists()) {
          tx.set(dailyRef, { profile_id: profileId, date: today, views: 1 });
        } else {
          tx.update(dailyRef, { views: increment(1) });
        }
      }).catch(() => undefined),
    ]);
  } catch {
    // Public view tracking is best-effort and never breaks rendering.
  }
}

export async function trackPublicLinkClick(profileId: string, linkId: string): Promise<void> {
  await Promise.all([
    updateDoc(doc(db, "profiles", profileId, "links", linkId), { click_count: increment(1) }).catch(() => undefined),
    updateDoc(doc(db, "profiles", profileId, "stats", "summary"), { clicksTotal: increment(1) }).catch(() => undefined),
  ]);
}

export async function trackPublicProductClick(profileId: string, productId: string): Promise<void> {
  await Promise.all([
    updateDoc(doc(db, "profiles", profileId, "products", productId), { click_count: increment(1) }).catch(
      () => undefined,
    ),
    updateDoc(doc(db, "profiles", profileId, "stats", "summary"), { productClicksTotal: increment(1) }).catch(
      () => undefined,
    ),
  ]);
}

export async function uploadUserImage(
  file: File,
  kind: "avatars" | "products" | "banners",
): Promise<string> {
  if (kind === "avatars") {
    return compressImageToDataUrl(file, {
      maxDimension: 360,
      maxDataUrlLength: 100000,
      initialQuality: 0.82,
    });
  }
  if (kind === "banners") {
    return compressImageToDataUrl(file, {
      maxDimension: 960,
      maxDataUrlLength: 230000,
      initialQuality: 0.78,
    });
  }
  return compressImageToDataUrl(file, {
    maxDimension: 720,
    maxDataUrlLength: 200000,
    initialQuality: 0.78,
  });
}

export async function uploadUserAsset(
  uid: string,
  file: File,
  folder: "avatars" | "products" | "banners" | "videos",
): Promise<string> {
  if (folder === "avatars" || folder === "products" || folder === "banners") {
    return uploadUserImage(file, folder);
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const storageRef = ref(storage, `users/${uid}/${folder}/${Date.now()}-${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

/** Server-safe Firestore REST query for /sitemap.xml without holding WebChannel sockets open. */
export async function fetchSitemapProfilesRest(): Promise<{ username: string; updated_at: string }[]> {
  try {
    const endpoint =
      `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}` +
      `/databases/${FIREBASE_CONFIG.firestoreDatabaseId}/documents:runQuery`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "profiles" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "is_public" },
              op: "EQUAL",
              value: { booleanValue: true },
            },
          },
          select: {
            fields: [{ fieldPath: "username" }],
          },
          limit: 500,
        },
      }),
    });
    if (!response.ok) return [];
    const rows = (await response.json()) as {
      document?: {
        fields?: { username?: { stringValue?: string } };
        updateTime?: string;
      };
    }[];
    return rows
      .map((row) => {
        const username = row.document?.fields?.username?.stringValue;
        if (!username) return null;
        return { username, updated_at: row.document?.updateTime ?? new Date().toISOString() };
      })
      .filter((item): item is { username: string; updated_at: string } => item !== null);
  } catch {
    return [];
  }
}
