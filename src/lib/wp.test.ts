import { describe, expect, it } from "vitest";
import { decodeEntities, pickPrimaryType } from "./wp";
import { canonicalVimeoUrl, embedUrl, parseVideoUrl } from "./video-source";

describe("parseVideoUrl", () => {
  it("parses a plain Vimeo URL", () => {
    expect(parseVideoUrl("https://vimeo.com/123456789")).toEqual({
      provider: "vimeo",
      id: "123456789",
      hash: undefined,
      url: "https://vimeo.com/123456789",
    });
  });

  it("parses an unlisted Vimeo URL with the hash in the path", () => {
    expect(parseVideoUrl("https://vimeo.com/123456789/abcdef1234")).toMatchObject({
      provider: "vimeo",
      id: "123456789",
      hash: "abcdef1234",
      url: "https://vimeo.com/123456789/abcdef1234",
    });
  });

  it("parses an unlisted Vimeo URL with the hash as ?h=", () => {
    expect(parseVideoUrl("https://vimeo.com/123456789?h=abcdef1234")).toMatchObject({
      provider: "vimeo",
      id: "123456789",
      hash: "abcdef1234",
    });
  });

  it("parses a player.vimeo.com embed URL", () => {
    expect(parseVideoUrl("https://player.vimeo.com/video/123456789?h=abcdef1234")).toMatchObject({
      provider: "vimeo",
      id: "123456789",
      hash: "abcdef1234",
      url: "https://vimeo.com/123456789/abcdef1234",
    });
  });

  // Shapes found in the live CMS
  it.each([
    "https://vimeo.com/1243272631?fl=ip&fe=ec&share=copy",
    "https://vimeo.com/1221419481?share=copy&fl=sv&fe=ci",
    "https://vimeo.com/1109328102?share=copy#t=0",
    "https://www.vimeo.com/1109328102",
    "  https://vimeo.com/1109328102  ",
  ])("ignores share params, fragments, www and whitespace: %s", (raw) => {
    const v = parseVideoUrl(raw);
    expect(v.provider).toBe("vimeo");
    expect(v.url).toMatch(/^https:\/\/vimeo\.com\/\d+$/);
    expect(v).toMatchObject({ hash: undefined });
  });

  it("does not mistake a non-hex path segment for a hash", () => {
    expect(parseVideoUrl("https://vimeo.com/123456789/review")).toMatchObject({ hash: undefined });
  });

  it("parses YouTube watch URLs", () => {
    expect(parseVideoUrl("https://www.youtube.com/watch?v=DrNM5QhAr_M")).toEqual({
      provider: "youtube",
      id: "DrNM5QhAr_M",
      url: "https://www.youtube.com/watch?v=DrNM5QhAr_M",
    });
    expect(parseVideoUrl("https://m.youtube.com/watch?v=DrNM5QhAr_M&t=10")).toMatchObject({
      provider: "youtube",
      id: "DrNM5QhAr_M",
    });
  });

  it("parses youtu.be short URLs", () => {
    expect(parseVideoUrl("https://youtu.be/DrNM5QhAr_M")).toMatchObject({ provider: "youtube", id: "DrNM5QhAr_M" });
  });

  it.each([undefined, null, "", "   "])("returns none for empty input: %j", (raw) => {
    expect(parseVideoUrl(raw)).toEqual({ provider: "none", url: "" });
  });

  it.each(["not a url", "https://vimeo.com/channels/staffpicks", "https://example.com/video.mp4"])(
    "returns none for unsupported input: %s",
    (raw) => {
      expect(parseVideoUrl(raw).provider).toBe("none");
    },
  );
});

describe("embedUrl and canonicalVimeoUrl", () => {
  it("builds player URLs", () => {
    expect(embedUrl(parseVideoUrl("https://vimeo.com/1/abcdef"))).toBe("https://player.vimeo.com/video/1?h=abcdef");
    expect(embedUrl(parseVideoUrl("https://youtu.be/x"))).toBe("https://www.youtube-nocookie.com/embed/x");
    expect(embedUrl({ provider: "none", url: "" })).toBeUndefined();
    expect(canonicalVimeoUrl("1")).toBe("https://vimeo.com/1");
  });
});

describe("decodeEntities", () => {
  it("decodes the named and numeric entities WordPress emits", () => {
    expect(decodeEntities("Nuii Yuzu Lemon &amp; Cheesecake")).toBe("Nuii Yuzu Lemon & Cheesecake");
    expect(decodeEntities("SAMSUNG GALAXY UNPACKED &#038; EMILY IN PARIS")).toBe(
      "SAMSUNG GALAXY UNPACKED & EMILY IN PARIS",
    );
    expect(decodeEntities("T&#8217;WAY / BARCELONA")).toBe("T’WAY / BARCELONA");
    expect(decodeEntities("V &#8220;WINTER AHEAD&#8221; MV")).toBe("V “WINTER AHEAD” MV");
    expect(decodeEntities("&#8216;Archaeology of love&#8217; trailer")).toBe("‘Archaeology of love’ trailer");
    expect(decodeEntities("&quot;a&quot; &#039;b&#039; &hellip;")).toBe("\"a\" 'b' …");
  });

  it("turns en and em dashes into hyphens (no em dashes on the site)", () => {
    expect(decodeEntities("Samsung &#8211; Voices of Galaxy")).toBe("Samsung - Voices of Galaxy");
    expect(decodeEntities("a &#8212; b")).toBe("a - b");
  });

  it("decodes any other decimal or hex entity", () => {
    expect(decodeEntities("caf&#233; &#xE9;")).toBe("café é");
  });

  it("leaves unknown named entities alone", () => {
    expect(decodeEntities("&bogus; text")).toBe("&bogus; text");
  });

  it("trims and collapses whitespace, including non-breaking spaces", () => {
    expect(decodeEntities("  KIM  KYU HA ")).toBe("KIM KYU HA");
    expect(decodeEntities("Craig MCDEAN ")).toBe("Craig MCDEAN");
    expect(decodeEntities("John&nbsp;PARK ")).toBe("John PARK");
  });
});

describe("pickPrimaryType", () => {
  it("prefers commercial, then feature films, then animation", () => {
    expect(pickPrimaryType(["animation", "commercial"])).toBe("commercial");
    expect(pickPrimaryType(["animation", "feature-films"])).toBe("feature-films");
    expect(pickPrimaryType(["animation"])).toBe("animation");
  });

  it("falls back to commercial when a work has no type", () => {
    expect(pickPrimaryType([])).toBe("commercial");
  });
});
