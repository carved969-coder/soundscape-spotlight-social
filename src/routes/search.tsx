import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Search as SearchIcon } from "lucide-react";
import { searchTracks } from "@/lib/youtube.functions";
import { Header, TrackRow } from "@/components/sc";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Search — Wavecloud" },
      { name: "description", content: "Search millions of songs and play them instantly." },
      { property: "og:title", content: "Search — Wavecloud" },
      { property: "og:description", content: "Search millions of songs and play them instantly." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
});

const GENRES = ["Hip Hop", "Electronic", "R&B", "Pop", "Lo-fi", "House", "Indie", "Drill"];

function SearchPage() {
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const search = useServerFn(searchTracks);
  const { data, isFetching } = useQuery({ queryKey: ["s", q], queryFn: () => search({ data: { q } }), enabled: !!q });
  return (
    <div>
      <Header title="Search" />
      <form onSubmit={(e) => { e.preventDefault(); setQ(input.trim()); }} className="px-4">
        <div className="flex items-center gap-2 rounded-md bg-muted px-3 py-2.5">
          <SearchIcon className="h-4 w-4 text-muted-foreground" />
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Search artists, tracks…" className="w-full bg-transparent text-sm outline-none" />
        </div>
      </form>
      {!q && (
        <div className="grid grid-cols-2 gap-3 p-4">
          {GENRES.map((g, i) => (
            <button key={g} onClick={() => { setInput(g); setQ(g + " songs"); }} className="h-20 rounded-md p-3 text-left font-bold" style={{ background: `oklch(0.45 0.15 ${i * 45})` }}>
              {g}
            </button>
          ))}
        </div>
      )}
      <div className="px-4 pt-3">
        {isFetching && <p className="text-sm text-muted-foreground">Searching…</p>}
        {data && !isFetching && data.length === 0 && <p className="text-sm text-muted-foreground">No results.</p>}
        {data?.map((t) => <TrackRow key={t.id} t={t} list={data} />)}
      </div>
    </div>
  );
}
