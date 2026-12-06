import type { VisualImage } from "@/lib/visual-template-moments";

type CommonsPage = {
  title?: string;
  imageinfo?: Array<{
    thumburl?: string;
    url?: string;
    descriptionurl?: string;
    mime?: string;
    extmetadata?: Record<string, { value?: string }>;
  }>;
};

function plainText(value: string | undefined): string {
  return (value ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/\s+/g, " ").trim();
}

/** Find a directly displayable, attributed image in Wikimedia Commons. */
export async function findCommonsImage(query: string, signal = AbortSignal.timeout(12_000)): Promise<VisualImage | null> {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: query.slice(0, 180),
    gsrnamespace: "6",
    gsrlimit: "6",
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata",
    iiurlwidth: "1000",
    format: "json",
    formatversion: "2",
  }).toString();

  const response = await fetch(url, {
    headers: { "User-Agent": "StillpointPodcastVisuals/1.0 (Wikimedia Commons image search)" },
    signal,
    next: { revalidate: 86_400 },
  });
  if (!response.ok) throw new Error(`Wikimedia Commons search failed (${response.status}).`);
  const payload: unknown = await response.json();
  if (!payload || typeof payload !== "object" || !("query" in payload)) return null;
  const queryData = payload.query;
  if (!queryData || typeof queryData !== "object" || !("pages" in queryData) || !Array.isArray(queryData.pages)) return null;

  for (const rawPage of queryData.pages as CommonsPage[]) {
    const info = rawPage.imageinfo?.[0];
    const imageUrl = info?.thumburl ?? info?.url;
    if (!imageUrl || !info?.descriptionurl || !info.mime?.startsWith("image/")) continue;
    const metadata = info.extmetadata ?? {};
    const artist = plainText(metadata.Artist?.value || metadata.Credit?.value);
    const license = plainText(metadata.LicenseShortName?.value);
    const credit = [artist, license && `License: ${license}`].filter(Boolean).join(" · ");
    return {
      url: imageUrl,
      alt: plainText(rawPage.title?.replace(/^File:/, "")) || "Image from Wikimedia Commons",
      ...(credit ? { credit } : {}),
      sourceUrl: info.descriptionurl,
    };
  }
  return null;
}
