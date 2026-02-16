import { describe, it, expect } from "vitest";
import {
  isValidYouTubeUrl,
  extractVideoId,
} from "./youtube";

describe("YouTube URL validation", () => {
  it("should validate standard youtube.com URLs", () => {
    const url = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    expect(isValidYouTubeUrl(url)).toBe(true);
  });

  it("should validate youtu.be short URLs", () => {
    const url = "https://youtu.be/dQw4w9WgXcQ";
    expect(isValidYouTubeUrl(url)).toBe(true);
  });

  it("should validate youtube.com/embed URLs", () => {
    const url = "https://www.youtube.com/embed/dQw4w9WgXcQ";
    expect(isValidYouTubeUrl(url)).toBe(true);
  });

  it("should validate URLs without https", () => {
    const url = "http://www.youtube.com/watch?v=dQw4w9WgXcQ";
    expect(isValidYouTubeUrl(url)).toBe(true);
  });

  it("should reject invalid URLs", () => {
    expect(isValidYouTubeUrl("https://example.com")).toBe(false);
    expect(isValidYouTubeUrl("https://vimeo.com/123456")).toBe(false);
    expect(isValidYouTubeUrl("not a url")).toBe(false);
  });
});

describe("Video ID extraction", () => {
  it("should extract video ID from youtube.com URLs", () => {
    const url = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    expect(extractVideoId(url)).toBe("dQw4w9WgXcQ");
  });

  it("should extract video ID from youtu.be URLs", () => {
    const url = "https://youtu.be/dQw4w9WgXcQ";
    expect(extractVideoId(url)).toBe("dQw4w9WgXcQ");
  });

  it("should extract video ID from embed URLs", () => {
    const url = "https://www.youtube.com/embed/dQw4w9WgXcQ";
    expect(extractVideoId(url)).toBe("dQw4w9WgXcQ");
  });

  it("should handle video IDs directly", () => {
    const videoId = "dQw4w9WgXcQ";
    expect(extractVideoId(videoId)).toBe("dQw4w9WgXcQ");
  });

  it("should return null for invalid URLs", () => {
    expect(extractVideoId("https://example.com")).toBeNull();
    expect(extractVideoId("invalid")).toBeNull();
  });
});
