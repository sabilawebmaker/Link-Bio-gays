import { describe, expect, it } from "vitest";

import { isValidBackgroundVideoDuration } from "@/lib/video-validation";

describe("background video duration", () => {
  it("accepts videos from 5 through 10 seconds", () => {
    expect(isValidBackgroundVideoDuration(5)).toBe(true);
    expect(isValidBackgroundVideoDuration(10)).toBe(true);
  });

  it("rejects videos outside the 5–10 second range", () => {
    expect(isValidBackgroundVideoDuration(4.99)).toBe(false);
    expect(isValidBackgroundVideoDuration(10.01)).toBe(false);
  });
});