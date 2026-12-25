import { describe, expect, it } from "vitest";

import { isProfileOwnedStoragePath } from "@/lib/storage-path-security";

describe("profile-owned storage paths", () => {
  it("accepts only valid object paths under the owning profile folder", () => {
    expect(isProfileOwnedStoragePath("owner-123/loop.mp4", "owner-123")).toBe(true);
    expect(isProfileOwnedStoragePath("other-owner/private.mp4", "owner-123")).toBe(false);
    expect(isProfileOwnedStoragePath("owner-123/../other-owner/private.mp4", "owner-123")).toBe(false);
    expect(isProfileOwnedStoragePath("owner-123/", "owner-123")).toBe(false);
  });
});