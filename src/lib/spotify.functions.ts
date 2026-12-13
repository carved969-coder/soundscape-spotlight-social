import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getSpotifyPlaylist = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ url: z.string().min(1).max(500) }).parse(d))
  .handler(async ({ data }) => {
    const m = data.url.match(/playlist[/:]([A-Za-z0-9]{10,40})/);
    if (!m) throw new Error("That doesn't look like a Spotify playlist link.");
    const res = await fetch(`https://open.spotify.com/embed/playlist/${m[1]}`, {
      headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124 Safari/537.36" },
    });
    const html = await res.text();
    const j = html.match(/id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
    if (!j) throw new Error("Couldn't read that playlist. Make sure it's public.");
    const e = JSON.parse(j[1]!)?.props?.pageProps?.state?.data?.entity;
    if (!e?.trackList) throw new Error("Couldn't read that playlist. Make sure it's public.");
    return {
      name: String(e.name ?? "Spotify playlist"),
      tracks: (e.trackList as any[]).map((t) => ({ title: String(t.title ?? ""), artist: String(t.subtitle ?? "") })),
    };
  });
