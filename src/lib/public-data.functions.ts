import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";

import { isAdminSetupSecretValid } from "@/lib/admin-setup-security";
import { isProfileOwnedStoragePath } from "@/lib/storage-path-security";
import type { Database } from "@/integrations/supabase/types";
import type { BioData, LinkItem, Profile, ProductItem, SocialLink } from "@/lib/types";

/**
 * Server-side public reads. Uses the publishable key with narrow anon SELECT
 * policies — never the admin client — except for signing avatar URLs, which
 * requires privileged storage access on a private bucket.
 */
function isValidHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function serverPublicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!isValidHttpUrl(url) || !key) return null;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    // Opaque sb_ keys are not JWTs: send apikey only.
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

function hasSupabaseAdminEnv(): boolean {
  return Boolean(
    isValidHttpUrl(process.env["SUPABASE_URL"]) && process.env["SUPABASE_SERVICE_ROLE_KEY"],
  );
}

export const getAdminExists = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverPublicClient();
  if (!supabase) return true;
  const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true });
  return (count ?? 0) > 0;
});

function toProfile(row: Database["public"]["Tables"]["profiles"]["Row"]): Profile {
  return {
    id: row.id,
    username: row.username,
    display_name: row.display_name,
    bio: row.bio,
    avatar_url: row.avatar_url,
    accent_color: row.accent_color,
    font_family: row.font_family,
    layout: row.layout,
    button_style: row.button_style,
    background_style: row.background_style,
    background_video_path: null,
    background_overlay_opacity: row.background_overlay_opacity,
    link_card_size: row.link_card_size,
    link_card_shape: row.link_card_shape,
    link_card_color: row.link_card_color,
    link_card_position: row.link_card_position,
    link_card_opacity: row.link_card_opacity,
    product_card_size: row.product_card_size,
    product_card_shape: row.product_card_shape,
    product_card_color: row.product_card_color,
    product_card_position: row.product_card_position,
    product_card_opacity: row.product_card_opacity,
    socials: (row.socials as SocialLink[] | null) ?? [],
    seo_title: row.seo_title,
    seo_description: row.seo_description,
    is_public: row.is_public,
  };
}

async function signStoragePath(
  path: string,
  bucket: "avatars" | "background-videos" = "avatars",
): Promise<string | null> {
  if (!hasSupabaseAdminEnv()) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.storage.from(bucket).createSignedUrl(path, 60 * 60 * 24 * 7);
  return data?.signedUrl ?? null;
}

export const getPublicProfile = createServerFn({ method: "GET" })
  .inputValidator((input: { username: string }) => input)
  .handler(async ({ data }): Promise<BioData | null> => {
    const supabase = serverPublicClient();
    if (!supabase) return null;
    const { data: row, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", data.username.toLowerCase())
      .eq("is_public", true)
      .maybeSingle();
    if (error || !row) return null;

    const [linksRes, productsRes, avatarUrl, backgroundVideoUrl] = await Promise.all([
      supabase
        .from("links")
        .select("*")
        .eq("profile_id", row.id)
        .eq("is_active", true)
        .order("position", { ascending: true }),
      supabase
        .from("products")
        .select("*")
        .eq("profile_id", row.id)
        .eq("is_active", true)
        .order("position", { ascending: true }),
      row.avatar_url && !row.avatar_url.startsWith("http") ? signStoragePath(row.avatar_url) : Promise.resolve(row.avatar_url),
      row.background_video_path && isProfileOwnedStoragePath(row.background_video_path, row.id)
        ? signStoragePath(row.background_video_path, "background-videos")
        : Promise.resolve(null),
    ]);

    const productsRows = (productsRes.data ?? []) as unknown as ProductItem[];
    // Product images live in the private bucket too — sign their paths.
    const products = await Promise.all(
      productsRows.map(async (row) => {
        let imageUrl = row.image_url;
        if (imageUrl && !imageUrl.startsWith("http")) imageUrl = await signStoragePath(imageUrl);
        return { ...row, image_url: imageUrl };
      }),
    );

    return {
      profile: toProfile(row),
      links: (linksRes.data ?? []) as unknown as LinkItem[],
      products,
      avatarUrl: (await avatarUrl) ?? null,
      backgroundVideoUrl: (await backgroundVideoUrl) ?? null,
    };
  });

export interface AdminClaimResult {
  ok: boolean;
  error?: string;
}

/**
 * First-run admin creation. Rejected once any profile exists; public sign-up
 * is disabled at the auth provider, so this is the only way to create an
 * account.
 */
export const createAdminAccount = createServerFn({ method: "POST" })
  .inputValidator((input: { email: string; password: string; username: string; displayName: string; setupSecret: string }) => input)
  .handler(async ({ data }): Promise<AdminClaimResult> => {
    if (!isAdminSetupSecretValid(data.setupSecret, process.env["CREATORBIO_ADMIN_SETUP_SECRET"])) {
      return { ok: false, error: "Kode setup tidak valid." };
    }

    const email = data.email.trim().toLowerCase();
    const username = data.username.trim().toLowerCase();
    const displayName = data.displayName.trim();

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: "Email tidak valid." };
    if (data.password.length < 8) return { ok: false, error: "Password minimal 8 karakter." };
    if (!/^[a-z0-9][a-z0-9-]{2,29}$/.test(username))
      return { ok: false, error: "Username 3-30 karakter, hanya huruf kecil, angka, dan tanda hubung." };

    if (!hasSupabaseAdminEnv()) {
      return {
        ok: false,
        error: "Supabase belum dikonfigurasi. Tambahkan variabel lingkungan di .env.",
      };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { count } = await supabaseAdmin.from("profiles").select("id", { count: "exact", head: true });
    if ((count ?? 0) > 0) {
      return { ok: false, error: "Akun admin sudah dibuat. Silakan masuk." };
    }

    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
    });
    if (createError || !created.user) {
      return { ok: false, error: "Gagal membuat akun. Coba email lain." };
    }

    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ username, display_name: displayName || username })
      .eq("id", created.user.id);

    if (updateError) {
      // Roll the user back so the username can be retried.
      await supabaseAdmin.auth.admin.deleteUser(created.user.id);
      return { ok: false, error: "Username sudah dipakai. Coba yang lain." };
    }

    return { ok: true };
  });

export const getSitemapUsernames = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverPublicClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("profiles")
    .select("username, updated_at")
    .eq("is_public", true)
    .order("updated_at", { ascending: false });
  return (data ?? []) as { username: string; updated_at: string }[];
});
