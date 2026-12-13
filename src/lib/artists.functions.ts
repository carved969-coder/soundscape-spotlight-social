import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { channelProfileFromData, fetchYouTubeData, searchYouTube } from "./youtube-data.server";
import type { ArtistProfile } from "./artists";

export const getArtist = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({
    id: z.string().min(1).max(220).refine((id) => /^UC[A-Za-z0-9_-]{22}$/.test(id) || (id.startsWith("name:") && id.slice(5).trim().length > 0)),
  }).parse(input))
  .handler(async ({ data }): Promise<ArtistProfile> => {
    if (!data.id.startsWith("name:")) {
      return channelProfileFromData(await fetchYouTubeData(`/channel/${encodeURIComponent(data.id)}/videos`), data.id);
    }
    const name = data.id.slice(5);
    const tracks = await searchYouTube(`${name} music`.slice(0, 200));
    return {
      id: data.id, name, avatar: "", description: "", banner: "", tracks, channelUrl: "",
      notice: "This saved song has no channel link. These are YouTube search results, not a verified artist catalog.",
    };
  });