import logo from "@/assets/logo.png";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Heart, Home, Library, ListPlus, MoreHorizontal, Pause, Play, Repeat2, Search, SkipBack, SkipForward, ChevronDown, User, Star,
} from "lucide-react";
import { fmt, useApp } from "@/lib/store";
import type { Track } from "@/lib/youtube.functions";
import { artistForTrack } from "@/lib/artists";

export function ArtistLink({ track, className, onClick }: { track: Track; className?: string; onClick?: () => void }) {
  const artist = artistForTrack(track);
  return <Link to="/artist/$artistId" params={{ artistId: artist.id }} onClick={onClick} className={className} aria-label={`View ${artist.name}'s profile`}>{artist.name}</Link>;
}

export function Waveform({ id, progress, onSeek, bars = 70, height = 44 }: { id: string; progress: number; onSeek?: (p: number) => void; bars?: number; height?: number }) {
  const heights = useMemo(() => {
    let h = 0;
    for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return Array.from({ length: bars }, (_, i) => {
      h = (h * 1103515245 + 12345) >>> 0;
      const env = 0.5 + 0.5 * Math.sin((i / bars) * Math.PI);
      return 0.22 + 0.78 * env * ((h % 1000) / 1000);
    });
  }, [id, bars]);
  const topH = Math.round(height * 0.65);
  const botH = height - topH;
  return (
    <div
      className="flex w-full cursor-pointer flex-col justify-center"
      style={{ height }}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onSeek?.((e.clientX - r.left) / r.width);
      }}
    >
      <div className="flex w-full items-end gap-[2px]" style={{ height: topH }}>
        {heights.map((v, i) => (
          <div
            key={i}
            className={i / bars < progress ? "bg-primary" : "bg-foreground/75"}
            style={{ flex: 1, height: `${v * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-[1px] flex w-full items-start gap-[2px]" style={{ height: botH }}>
        {heights.map((v, i) => (
          <div
            key={i}
            className={i / bars < progress ? "bg-primary/45" : "bg-foreground/30"}
            style={{ flex: 1, height: `${v * 100}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export function TrackRow({ t, list }: { t: Track; list: Track[] }) {
  const { playTrack, current, playing, isLiked, toggleLike, playlists, addToPlaylist, toggleRepost, reposts, profile, setProfile } = useApp();
  const [menu, setMenu] = useState(false);
  const active = current?.id === t.id;
  return (
    <div className="relative flex items-center gap-3 py-2">
      <button onClick={() => playTrack(t, list)} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
        <img src={t.thumb} alt="" className="h-full w-full scale-[1.35] object-cover" loading="lazy" />
        {active && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/55">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-background">
              {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
            </span>
          </div>
        )}
      </button>
      <div className="min-w-0 flex-1 text-left">
        <button onClick={() => playTrack(t, list)} className={`block w-full truncate text-left text-sm font-bold ${active ? "text-primary" : ""}`}>{t.title}</button>
        <ArtistLink track={t} className="block truncate text-xs text-muted-foreground" />
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span>▶ {t.duration}</span>
          {isLiked(t.id) && <Heart className="h-3 w-3 fill-primary text-primary" />}
        </p>
      </div>
      <button onClick={() => toggleLike(t)} aria-label="Like" className="p-1">
        <Heart className={`h-5 w-5 ${isLiked(t.id) ? "fill-primary text-primary" : "text-muted-foreground"}`} />
      </button>
      <button onClick={() => setMenu(!menu)} className="p-1 text-muted-foreground" aria-label="More">
        <MoreHorizontal className="h-5 w-5" />
      </button>
      {menu && (
        <div className="absolute right-0 top-14 z-30 w-56 rounded-lg border border-border bg-popover p-1 text-sm shadow-xl" onMouseLeave={() => setMenu(false)}>
          <Link to="/artist/$artistId" params={{ artistId: artistForTrack(t).id }} onClick={() => setMenu(false)} className="flex w-full items-center gap-2 rounded px-3 py-2 hover:bg-foreground/10"><User className="h-4 w-4" /> View artist</Link>
          <button className="flex w-full items-center gap-2 rounded px-3 py-2 hover:bg-foreground/10" onClick={() => { toggleRepost(t); setMenu(false); }}>
            <Repeat2 className="h-4 w-4" /> {reposts.some((r) => r.id === t.id) ? "Remove repost" : "Repost"}
          </button>
          <button className="flex w-full items-center gap-2 rounded px-3 py-2 hover:bg-foreground/10" onClick={() => { setProfile({ ...profile, spotlight: t }); setMenu(false); }}>
            <Star className="h-4 w-4" /> Set as Spotlight
          </button>
          <p className="px-3 pt-2 text-xs text-muted-foreground">Add to playlist</p>
          {playlists.length === 0 && <p className="px-3 py-2 text-xs text-muted-foreground">Create one in Library</p>}
          {playlists.map((p) => (
            <button key={p.id} className="flex w-full items-center gap-2 rounded px-3 py-2 hover:bg-foreground/10" onClick={() => { addToPlaylist(p.id, t); setMenu(false); }}>
              <ListPlus className="h-4 w-4" /> {p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FullPlayer() {
  const { current, playing, toggle, next, prev, time, duration, seek, setExpanded, isLiked, toggleLike, toggleRepost, reposts } = useApp();
  if (!current) return null;
  const progress = duration ? time / duration : 0;
  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col overflow-hidden bg-background">
      <img src={current.thumb} alt="" className="absolute inset-0 h-full w-full scale-150 object-cover opacity-55 blur-3xl" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/55 to-background/95" />
      <div className="relative h-1 w-full bg-foreground/15">
        <div className="h-full bg-primary transition-[width]" style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="relative flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-block bg-background/85 px-2 py-0.5 text-lg font-bold leading-snug">{current.title}</span>
            <div className="mt-1">
              <ArtistLink track={current} onClick={() => setExpanded(false)} className="inline-block bg-background/85 px-2 py-0.5 text-sm text-muted-foreground" />
            </div>
          </div>
          <button onClick={() => setExpanded(false)} aria-label="Close" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background/60">
            <ChevronDown className="h-6 w-6" />
          </button>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-6">
          <img src={current.thumb} alt="" className="aspect-square w-64 rounded-md object-cover shadow-2xl" />
          <div className="flex items-center gap-3 text-2xl font-light tabular-nums tracking-tight">
            <span>{fmt(time)}</span>
            <span className="h-5 w-px bg-foreground/30" />
            <span className="text-foreground/60">{fmt(duration)}</span>
          </div>
        </div>
        <Waveform id={current.id} progress={progress} onSeek={(p) => seek(p * duration)} height={76} bars={90} />
        <div className="my-6 flex items-center justify-around">
          <button onClick={() => toggleLike(current)} aria-label="Like"><Heart className={`h-6 w-6 ${isLiked(current.id) ? "fill-primary text-primary" : "text-foreground/80"}`} /></button>
          <button onClick={prev} aria-label="Previous"><SkipBack className="h-7 w-7 fill-current" /></button>
          <button onClick={toggle} aria-label="Play/Pause" className="flex h-16 w-16 items-center justify-center rounded-full bg-foreground text-background shadow-lg">
            {playing ? <Pause className="h-8 w-8 fill-current" /> : <Play className="ml-1 h-8 w-8 fill-current" />}
          </button>
          <button onClick={next} aria-label="Next"><SkipForward className="h-7 w-7 fill-current" /></button>
          <button onClick={() => toggleRepost(current)} aria-label="Repost"><Repeat2 className={`h-6 w-6 ${reposts.some((r) => r.id === current.id) ? "text-primary" : "text-foreground/80"}`} /></button>
        </div>
      </div>
    </div>
  );
}

export function PlayerBar() {
  const { current, playing, toggle, time, duration, expanded, setExpanded, isLiked, toggleLike } = useApp();
  if (!current) return null;
  if (expanded) return <FullPlayer />;
  const p = duration ? time / duration : 0;
  const ring = `conic-gradient(var(--primary) ${p * 360}deg, transparent 0deg)`;
  return (
    <div className="fixed inset-x-3 bottom-[4.25rem] z-40 mx-auto max-w-[26rem] rounded-full border border-border bg-card/95 px-2 py-2 shadow-2xl backdrop-blur-md">
      <div className="flex items-center gap-3">
        <button onClick={toggle} aria-label="Play/Pause" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full p-[3px]" style={{ background: ring }}>
          <span className="flex h-full w-full items-center justify-center rounded-full bg-foreground text-background">
            {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
          </span>
        </button>
        <div className="min-w-0 flex-1 text-left">
          <button onClick={() => setExpanded(true)} className="block w-full truncate text-left text-sm font-bold">{current.title}</button>
          <ArtistLink track={current} className="block truncate text-xs text-muted-foreground" />
        </div>
        <button onClick={() => toggleLike(current)} aria-label="Like" className="pr-2">
          <Heart className={`h-5 w-5 ${isLiked(current.id) ? "fill-primary text-primary" : "text-muted-foreground"}`} />
        </button>
      </div>
    </div>
  );
}

export function BottomNav() {
  const items = [
    { to: "/", icon: Home, label: "Home" },
    { to: "/search", icon: Search, label: "Search" },
    { to: "/library", icon: Library, label: "Library" },
    { to: "/profile", icon: User, label: "Profile" },
  ] as const;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto flex h-14 max-w-md border-t border-border bg-background/95 backdrop-blur-md">
      {items.map(({ to, icon: I, label }) => (
        <Link key={to} to={to} className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-muted-foreground transition-colors" activeProps={{ className: "!text-foreground" }} activeOptions={{ exact: true }}>
          <I className="h-5 w-5" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function Header({ title }: { title: string }) {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/95 px-4 py-3 backdrop-blur-md">
      <h1 className="text-xl font-extrabold tracking-tight">{title}</h1>
      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
        <img src={logo} alt="Wavecloud" className="h-5 w-5 object-contain" />
      </div>
    </header>
  );
}
