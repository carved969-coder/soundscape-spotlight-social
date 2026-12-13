import type { Track } from "./youtube.functions";
import type { Artist } from "./artists";

export function parseYouTubeData(html: string): Record<string, any> {
  const match = html.match(/(?:var ytInitialData = |window\["ytInitialData"\] = )(\{.*?\});<\/script>/s);
  if (!match?.[1]) throw new Error("YouTube didn't return music data. Please try again.");
  return JSON.parse(match[1]);
}

export async function fetchYouTubeData(path: string) {
  const response = await fetch(`https://www.youtube.com${path}`, {
    headers: { "user-agent": "Mozilla/5.0", "accept-language": "en-US,en;q=0.9" },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("YouTube is unavailable. Please try again.");
  return parseYouTubeData(await response.text());
}

export function tracksFromYouTube(data: unknown, fallback?: Artist): Track[] {
  const tracks: Track[] = [];
  const walk = (node: any) => {
    if (!node || typeof node !== "object" || tracks.length >= 30) return;
    if (Array.isArray(node)) { node.forEach(walk); return; }
    const video = node.videoRenderer ?? node.gridVideoRenderer;
    if (video?.videoId) {
      const owner = video.ownerText?.runs?.[0] ?? video.shortBylineText?.runs?.[0];
      const channel = video.channelThumbnailSupportedRenderers?.channelThumbnailWithLinkRenderer;
      const artistId = owner?.navigationEndpoint?.browseEndpoint?.browseId ?? channel?.navigationEndpoint?.browseEndpoint?.browseId ?? fallback?.id;
      const artistThumb = channel?.thumbnail?.thumbnails?.[0]?.url ?? fallback?.avatar;
      const duration = video.lengthText?.simpleText ?? "";
      if (duration && !tracks.some((track) => track.id === video.videoId)) tracks.push({
        id: video.videoId,
        title: video.title?.runs?.map((run: any) => run.text).join("") ?? video.title?.simpleText ?? "Untitled",
        artist: owner?.text ?? fallback?.name ?? "Unknown",
        duration, thumb: `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`,
        ...(artistId ? { artistId } : {}), ...(artistThumb ? { artistThumb } : {}),
      });
      return;
    }
    Object.values(node).forEach(walk);
  };
  walk(data);
  return tracks;
}

export async function searchYouTube(q: string) {
  return tracksFromYouTube(await fetchYouTubeData(`/results?search_query=${encodeURIComponent(q)}&sp=EgIQAQ%253D%253D`));
}

export function channelProfileFromData(data: Record<string, any>, id: string) {
  const metadata = data["metadata"]?.channelMetadataRenderer;
  if (!metadata?.title) throw new Error("This artist profile isn't available. Try again from a song.");
  const header = data["header"];
  const oldBanner = header?.c4TabbedHeaderRenderer?.banner?.thumbnails;
  const newBanner = header?.pageHeaderRenderer?.content?.pageHeaderViewModel?.banner?.imageBannerViewModel?.image?.sources;
  const bannerImages = newBanner ?? oldBanner ?? [];
  const artist: Artist = {
    id, name: metadata.title,
    avatar: metadata.avatar?.thumbnails?.at(-1)?.url ?? "",
  };
  return {
    ...artist, description: metadata.description ?? "", banner: bannerImages.at(-1)?.url ?? "",
    channelUrl: `https://www.youtube.com/channel/${id}`,
    tracks: tracksFromYouTube(data["contents"], artist), notice: "",
  };
}