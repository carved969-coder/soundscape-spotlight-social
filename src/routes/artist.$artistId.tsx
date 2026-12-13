import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Play, UserRound } from "lucide-react";
import { getArtist } from "@/lib/artists.functions";
import { TrackRow } from "@/components/sc";
import { useApp } from "@/lib/store";

const artistOptions = (id: string) => queryOptions({
  queryKey: ["artist", id], queryFn: () => getArtist({ data: { id } }), staleTime: 5 * 60 * 1000,
});

export const Route = createFileRoute("/artist/$artistId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(artistOptions(params.artistId)),
  head: ({ loaderData }) => {
    const title = `${loaderData?.name ?? "Artist"} — Wavecloud`;
    const description = loaderData?.description?.slice(0, 160) || "Explore this artist's songs and follow them in Wavecloud.";
    const image = loaderData?.banner || loaderData?.avatar;
    return { meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "profile" }, { name: "twitter:card", content: "summary_large_image" },
      ...(image?.startsWith("https://") ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
    ] };
  },
  pendingComponent: () => <p role="status" className="p-6 text-center text-muted-foreground">Loading artist…</p>,
  errorComponent: ({ reset }) => {
    const router = useRouter();
    return <div className="p-6"><h1 className="text-xl font-bold">Artist unavailable</h1><p className="my-3 text-sm text-muted-foreground">YouTube couldn't load this profile. Your music can keep playing.</p><button className="rounded-full bg-foreground px-4 py-2 text-background" onClick={() => { void router.invalidate(); reset(); }}>Try again</button><Link to="/library" className="ml-4 text-sm">Back to Library</Link></div>;
  },
  notFoundComponent: () => <div className="p-6">Artist not found. <Link to="/search">Find another artist</Link></div>,
  component: ArtistPage,
});

function ArtistPage() {
  const { artistId } = Route.useParams();
  const { data: artist } = useSuspenseQuery(artistOptions(artistId));
  const { isFollowing, toggleFollow, playTrack, accountBusy, accountStatus, user } = useApp();
  const followed = isFollowing(artist);
  return <div>
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur-md">
      <Link to="/library" aria-label="Back to Library"><ArrowLeft className="h-5 w-5" /></Link>
      <span className="truncate font-bold">Artist</span>
    </header>
    {artist.banner && <img src={artist.banner} alt="" width={1200} height={300} fetchPriority="high" className="h-36 w-full object-cover" />}
    <section className="px-4 pt-5">
      <div className="flex items-center gap-4">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted">
          {artist.avatar ? <img src={artist.avatar} alt="" width={96} height={96} fetchPriority={artist.banner ? "auto" : "high"} className="h-full w-full object-cover" /> : <UserRound className="h-10 w-10 text-muted-foreground" />}
        </div>
        <div className="min-w-0"><p className="text-xs text-muted-foreground">{artist.channelUrl ? "YouTube channel" : "Artist search"}</p><h1 className="break-words text-2xl font-extrabold">{artist.name}</h1></div>
      </div>
      <div className="mt-5 flex items-center gap-3">
        <button aria-pressed={followed} disabled={accountBusy || accountStatus.includes("Couldn't load")} onClick={() => toggleFollow(artist)} className={`rounded-full border border-border px-5 py-2 text-sm font-semibold disabled:opacity-40 ${followed ? "bg-muted text-foreground" : "bg-foreground text-background"}`}>{followed ? "Following" : "Follow"}</button>
        <button onClick={() => artist.tracks[0] && playTrack(artist.tracks[0], artist.tracks)} disabled={!artist.tracks.length} aria-label={`Play ${artist.name}`} className="ml-auto flex h-11 w-11 items-center justify-center rounded-full bg-foreground text-background disabled:opacity-40"><Play className="ml-0.5 h-5 w-5 fill-current" /></button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{user ? accountStatus : "Follow here to save on this device. Sign in on Profile to sync with your account."}</p>
      {artist.notice && <p className="mt-4 text-xs text-muted-foreground">{artist.notice}</p>}
      {artist.description && <section className="mt-6"><h2 className="mb-2 font-bold">About</h2><p className="whitespace-pre-line break-words text-sm text-muted-foreground">{artist.description}</p></section>}
      {artist.channelUrl && <a href={artist.channelUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-muted-foreground underline">View on YouTube</a>}
      <h2 className="mb-2 mt-6 text-lg font-bold">{artist.channelUrl ? "Songs & videos" : "Music results"}</h2>
      {artist.tracks.length ? artist.tracks.map((track) => <TrackRow key={track.id} t={track} list={artist.tracks} />) : <p className="py-5 text-sm text-muted-foreground">No playable songs available from this channel right now.</p>}
    </section>
  </div>;
}