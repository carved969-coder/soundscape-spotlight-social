import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { searchTracks, type Track } from "@/lib/youtube.functions";
import { getSpotifyPlaylist } from "@/lib/spotify.functions";
import { useState } from "react";
import { Loader2, Flame } from "lucide-react";
import { ArtistLink, Header, TrackRow } from "@/components/sc";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Stream — Wavecloud" },
      { name: "description", content: "Your music stream: trending tracks, fresh drops and recent plays." },
      { property: "og:title", content: "Stream — Wavecloud" },
      { property: "og:description", content: "Your music stream: trending tracks, fresh drops and recent plays." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const SHELVES = [
    { title: "Hip hop heat", q: "new hip hop songs official audio" },
  { title: "Chill & lo-fi", q: "lofi chill beats track" },
];

function Shelf({ title, q }: { title: string; q: string }) {
  const search = useServerFn(searchTracks);
  const { data, isLoading } = useQuery({ queryKey: ["s", q], queryFn: () => search({ data: { q } }), staleTime: 600000 });
  const { playTrack } = useApp();
  return (
    <section className="mb-6">
      <h2 className="mb-3 px-4 text-lg font-bold">{title}</h2>
      <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-2">
        {isLoading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-36 w-36 shrink-0 animate-pulse rounded bg-muted" />)}
        {data?.slice(0, 12).map((t) => (
          <div key={t.id} className="w-36 shrink-0 text-left">
            <button onClick={() => playTrack(t, data)} className="w-full text-left">
              <img src={t.thumb} alt="" className="aspect-square w-36 rounded object-cover" loading="lazy" />
              <p className="mt-2 line-clamp-2 text-sm font-semibold">{t.title}</p>
            </button>
            <ArtistLink track={t} className="block truncate text-xs text-muted-foreground" />
          </div>
        ))}
      </div>
    </section>
  );
}

const CHARTS = [
  { title: "Spotify Top 50 · Global", id: "37i9dQZEVXbMDoHDwVN2tF" },
  { title: "Viral 50 · Global", id: "37i9dQZEVXbLiRSasKsNU9" },
];

function Chart({ title, id }: { title: string; id: string }) {
  const read = useServerFn(getSpotifyPlaylist);
  const search = useServerFn(searchTracks);
  const { playTrack } = useApp();
  const [busy, setBusy] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["chart", id],
    queryFn: () => read({ data: { url: `https://open.spotify.com/playlist/${id}` } }),
    staleTime: 3600000,
  });
  const play = async (i: number) => {
    if (!data) return;
    setBusy(i);
    try {
      const pick = async (s: { title: string; artist: string }) =>
        (await search({ data: { q: `${s.artist} ${s.title} audio`.slice(0, 200) } }))[0];
      const first = await pick(data.tracks[i]!);
      if (first) {
        playTrack(first, [first]);
        const rest: Track[] = [first];
        for (const s of data.tracks.slice(i + 1, i + 6)) {
          const t = await pick(s);
          if (t) rest.push(t);
        }
        playTrack(first, rest);
      }
    } finally { setBusy(null); }
  };
  if (isError) return null;
  const list = data?.tracks.slice(0, all ? 50 : 5) ?? [];
  return (
    <section className="mx-4 mt-4 mb-6 rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-bold"><Flame className="h-4 w-4 text-primary" />{title}</h2>
        {data && data.tracks.length > 5 && (
          <button onClick={() => setAll(!all)} className="text-xs font-semibold text-muted-foreground hover:text-foreground">
            {all ? "Show less" : "See all"}
          </button>
        )}
      </div>
      {isLoading && <div className="h-40 animate-pulse rounded-2xl bg-muted" />}
      {list.map((s, i) => (
        <button key={i} onClick={() => play(i)} className="flex w-full items-center gap-3 rounded-md px-1 py-2 text-left hover:bg-foreground/5">
          <span className={`w-6 text-center text-base font-extrabold ${i < 3 ? "text-primary" : "text-muted-foreground"}`}>{i + 1}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{s.title}</p>
            <p className="truncate text-xs text-muted-foreground">{s.artist}</p>
          </div>
          {busy === i && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
        </button>
      ))}
    </section>
  );
}

function Home() {
  const { history } = useApp();
  return (
    <div>
      <Header title="Home" />
      {CHARTS.map((c) => <Chart key={c.id} {...c} />)}
      {SHELVES.map((s) => <Shelf key={s.q} {...s} />)}
      {history.length > 0 && (
        <section className="px-4">
          <h2 className="mb-2 text-lg font-bold">Recently played</h2>
          {history.slice(0, 8).map((t) => <TrackRow key={t.id} t={t} list={history} />)}
        </section>
      )}
    </div>
  );
}
