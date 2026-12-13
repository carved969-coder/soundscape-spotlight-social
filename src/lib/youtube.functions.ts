import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { searchYouTube } from "./youtube-data.server";

export type Track = {
  id: string;
  title: string;
  artist: string;
  duration: string;
  thumb: string;
  /** Licensed direct media URL; YouTube IDs are handled by the legacy adapter. */
  audioUrl?: string | undefined;
  artistId?: string | undefined;
  artistThumb?: string | undefined;
};

export const searchTracks = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ q: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => {
    try {
      return await searchYouTube(data.q);
    } catch {
      return [] as Track[];
    }
  });
