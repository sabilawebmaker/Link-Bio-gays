import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { isAdminSetupSecretValid } from "@/lib/admin-setup-security";

const migration = readFileSync(
  resolve(process.cwd(), "drizzle/migrations/0003_tighten_public_analytics_and_avatars.sql"),
  "utf8",
);

describe("public analytics and avatar access migration", () => {
  it("accepts page views only for published profiles", () => {
    expect(migration).toContain("WHERE p.id = page_views.profile_id AND p.is_public");
  });

  it("accepts link clicks only for active links on published profiles", () => {
    expect(migration).toContain("WHERE p.id = link_clicks.profile_id AND p.is_public");
    expect(migration).toContain("AND l.profile_id = link_clicks.profile_id");
    expect(migration).toContain("AND l.is_active");
  });

  it("accepts product clicks only for active products on published profiles", () => {
    expect(migration).toContain("WHERE p.id = product_clicks.profile_id AND p.is_public");
    expect(migration).toContain("AND p.profile_id = product_clicks.profile_id");
    expect(migration).toContain("AND p.is_active");
  });

  it("removes anonymous avatar file reads", () => {
    expect(migration).toContain('DROP POLICY IF EXISTS "Avatars are publicly readable" ON storage.objects');
    expect(migration).not.toContain('CREATE POLICY "Avatars are publicly readable"');
  });
});

describe("first admin setup access", () => {
  it("requires the configured one-time setup secret", () => {
    expect(isAdminSetupSecretValid("first-run-code", "first-run-code")).toBe(true);
    expect(isAdminSetupSecretValid("wrong-code", "first-run-code")).toBe(false);
    expect(isAdminSetupSecretValid("first-run-code", undefined)).toBe(false);
  });
});