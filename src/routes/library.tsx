import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Loader2, Plus, Trash2, UserRound } from "lucide-react";
import { Header, TrackRow } from "@/components/sc";
import { useApp } from "@/lib/store";
import { getSpotifyPlaylist } from "@/lib/spotify.functions";
import { searchTracks, type Track } from "@/lib/youtube.functions";

export const Route = createFileRoute("/library")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  head: () => ({
    meta: [
      { title: "Library — Wavecloud" },
      { name: "description", content: "Your liked tracks, playlists, followed artists and listening history." },
      { property: "og:title", content: "Library — Wavecloud" },
      { property: "og:description", content: "Your liked tracks, playlists, followed artists and listening history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LibraryPage,
});

function SpotifyImport({ onDone }: { onDone: (id: string) => void }) {
  const { importPlaylist } = useApp();
  const getPl = useServerFn(getSpotifyPlaylist);
  const search = useServerFn(searchTracks);
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (!url.trim()) return;
    setBusy(true);
    try {
      setStatus("Reading playlist…");
      const pl = await getPl({ data: { url: url.trim() } });
      const found: (Track | null)[] = new Array(pl.tracks.length).fill(null);
      let done = 0;
      const queue = pl.tracks.map((t, i) => ({ t, i }));
      const worker = async () => {
        for (let job = queue.shift(); job; job = queue.shift()) {
          try {
            const r = await search({ data: { q: `${job.t.artist} ${job.t.title} audio`.slice(0, 200) } });
            found[job.i] = r[0] ?? null;
          } catch {}
          done++;
          setStatus(`Finding songs… ${done}/${pl.tracks.length}`);
        }
      };
      await Promise.all(Array.from({ length: 5 }, worker));
      const tracks = found.filter((x): x is Track => !!x).filter((t, i, a) => a.findIndex((y) => y.id === t.id) === i);
      const id = importPlaylist(pl.name, tracks);
      setStatus(`Imported ${tracks.length} of ${pl.tracks.length} songs.`);
      setUrl("");
      onDone(id);
    } catch (e: any) {
      setStatus(e?.message ?? "Import failed.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mb-4 rounded-xl border border-border bg-card p-3">
      <p className="mb-2 text-sm font-semibold">Import from Spotify</p>
      <form onSubmit={(e) => { e.preventDefault(); run(); }} className="flex gap-2">
        <input value={url} onChange={(e) => setUrl(e.target.value)} disabled={busy} placeholder="Paste public playlist link" className="min-w-0 flex-1 rounded-md bg-muted px-3 py-2 text-sm outline-none" />
        <button disabled={busy} className="rounded-md bg-primary px-3 text-sm text-primary-foreground disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Import"}</button>
      </form>
      {status && <p className="mt-2 text-xs text-muted-foreground">{status}</p>}
    </div>
  );
}

function LibraryPage() {
  const { likes, playlists, history, createPlaylist, deletePlaylist, following, toggleFollow, accountBusy } = useApp();
  const { tab: requestedTab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab = ["likes", "playlists", "history", "following"].includes(requestedTab ?? "") ? requestedTab : "likes";
  const [open, setOpen] = useState<string | null>(null);
  const [name, setName] = useState("");
  const pl = playlists.find((p) => p.id === open);
  return (
    <div>
      <Header title="Library" />
      <div className="flex border-b border-border px-4">
        {(["likes", "playlists", "history", "following"] as const).map((t) => (
          <button key={t} onClick={() => { void navigate({ search: { tab: t } }); setOpen(null); }} className={`flex-1 border-b-2 py-2.5 text-sm font-semibold capitalize transition-colors ${tab === t ? "border-foreground text-foreground" : "border-transparent text-muted-foreground"}`}>{t}</button>
        ))}
      </div>
      <div className="px-4 pt-3">
        {tab === "likes" && (likes.length ? likes.map((t) => <TrackRow key={t.id} t={t} list={likes} />) : <p className="py-8 text-center text-sm text-muted-foreground">Tap the heart on any track to like it.</p>)}
        {tab === "history" && history.map((t) => <TrackRow key={t.id} t={t} list={history} />)}
        {tab === "following" && (accountBusy ? <p role="status" className="py-8 text-center text-sm text-muted-foreground">Loading artists…</p> : following.length ? following.map((artist) => <div key={artist.id} className="flex items-center gap-3 py-3">
          <Link to="/artist/$artistId" params={{ artistId: artist.id }} className="flex min-w-0 flex-1 items-center gap-3" aria-label={`View ${artist.name}'s profile`}>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">{artist.avatar ? <img src={artist.avatar} alt="" width={56} height={56} loading="lazy" className="h-full w-full object-cover" /> : <UserRound className="h-6 w-6 text-muted-foreground" />}</div>
            <div className="min-w-0"><p className="truncate text-sm font-bold">{artist.name}</p><p className="text-xs text-muted-foreground">Following</p></div>
          </Link>
          <button onClick={() => toggleFollow(artist)} aria-label={`Unfollow ${artist.name}`} className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold">Unfollow</button>
        </div>) : <p className="py-8 text-center text-sm text-muted-foreground">No followed artists yet. Tap an artist's name on a song, then Follow.</p>)}
        {tab === "playlists" && !pl && (
          <>
            <SpotifyImport onDone={() => {}} />
            <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { createPlaylist(name.trim()); setName(""); } }} className="mb-3 flex gap-2">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New playlist name" className="flex-1 rounded-md bg-muted px-3 py-2 text-sm outline-none" />
              <button className="rounded-md bg-primary px-3 text-primary-foreground"><Plus className="h-4 w-4" /></button>
            </form>
            {playlists.map((p) => (
              <div key={p.id} className="flex items-center gap-3 py-2">
                <button onClick={() => setOpen(p.id)} className="flex flex-1 items-center gap-3 text-left">
                  <div className="h-14 w-14 overflow-hidden rounded-sm bg-muted">{p.tracks[0] && <img src={p.tracks[0].thumb} alt="" className="h-full w-full object-cover" />}</div>
                  <div><p className="font-semibold">{p.name}</p><p className="text-xs text-muted-foreground">{p.tracks.length} tracks</p></div>
                </button>
                <button onClick={() => deletePlaylist(p.id)}><Trash2 className="h-4 w-4 text-muted-foreground" /></button>
              </div>
            ))}
          </>
        )}
        {pl && (
          <>
            <button onClick={() => setOpen(null)} className="mb-2 text-sm text-primary">← Playlists</button>
            <h2 className="text-xl font-bold">{pl.name}</h2>
            {pl.tracks.length === 0 && <p className="py-6 text-sm text-muted-foreground">Add tracks with the ⋯ menu on any song.</p>}
            {pl.tracks.map((t) => <TrackRow key={t.id} t={t} list={pl.tracks} />)}
          </>
        )}
      </div>
    </div>
  );
}
