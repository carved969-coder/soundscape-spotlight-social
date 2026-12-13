import type React from "react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Track } from "./youtube.functions";
import type { User } from "@supabase/supabase-js";
import { appFontFamily, THEMES } from "./frames";
import { useAccountData } from "./use-account-data";
import type { AccountData, AppPrefs } from "./account-data";
import { usePlayback } from "./use-playback";
import type { RepeatMode } from "./playback";
import { sameArtist, toggleArtistFollow, type Artist } from "./artists";

export type Playlist = { id: string; name: string; tracks: Track[] };
export type { AppPrefs };
export const defaultAppPrefs: AppPrefs = {
  appName: "", customLogo: "", customBg: "", customCard: "", customFg: "",
  wallpaper: "", wallpaperDim: 70, appFont: "default", surface: "matte",
  radius: "classic", waveform: "mirrored", playerStyle: "pill", navStyle: "bar",
  homeSections: { top50: true, viral50: true, hiphop: true, lofi: true, recent: true },
};
export type Profile = {
  name: string;
  handle: string;
  bio: string;
  location: string;
  avatar: string;
  banner: string;
  accent: string;
  spotlight: Track | null;
  avatarShape: "circle" | "squircle";
  website: string;
  tags: string;
  pronouns: string;
  showStats: boolean;
  frame: string;
  badges: string[];
  showBadges: boolean;
  nameFont: string;
  theme: string;
  appPrefs: AppPrefs;
};

const defaultProfile: Profile = {
  name: "New Listener",
  handle: "listener",
  bio: "Tap Edit to tell the world what you're into.",
  location: "",
  avatar: "",
  banner: "linear-gradient(135deg, oklch(0.5 0.22 25), oklch(0.2 0.06 15))",
  accent: "oklch(0.62 0.24 25)",
  spotlight: null,
  avatarShape: "circle",
  website: "",
  tags: "",
  pronouns: "",
  showStats: true,
  frame: "none",
  badges: [],
  showBadges: true,
  nameFont: "default",
  theme: "midnight",
  appPrefs: defaultAppPrefs,
};

type Ctx = {
  queue: Track[];
  index: number;
  current: Track | null;
  playing: boolean;
  time: number;
  duration: number;
  expanded: boolean;
  setExpanded: (b: boolean) => void;
  playTrack: (t: Track, list?: Track[]) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (s: number) => void;
  volume: number;
  setVolume: (volume: number) => void;
  shuffle: boolean;
  setShuffle: (shuffle: boolean) => void;
  repeat: RepeatMode;
  setRepeat: (repeat: RepeatMode) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  playbackError: string | null;
  following: Artist[];
  isFollowing: (artist: Artist) => boolean;
  toggleFollow: (artist: Artist) => void;
  likes: Track[];
  isLiked: (id: string) => boolean;
  toggleLike: (t: Track) => void;
  reposts: Track[];
  toggleRepost: (t: Track) => void;
  history: Track[];
  playlists: Playlist[];
  createPlaylist: (name: string) => string;
  addToPlaylist: (pid: string, t: Track) => void;
  deletePlaylist: (pid: string) => void;
  importPlaylist: (name: string, tracks: Track[]) => string;
  profile: Profile;
  setProfile: (p: Profile) => void;
  user: User | null;
  accountStatus: string;
  accountBusy: boolean;
  signOut: () => Promise<void>;
  retryAccount: () => void;
};

const g = globalThis as unknown as { __appCtx?: React.Context<Ctx | null> };
const C = (g.__appCtx ??= createContext<Ctx | null>(null));
export const useApp = () => {
  const c = useContext(C);
  if (!c) throw new Error("no ctx");
  return c;
};

const initialAccount: AccountData = { profile: defaultProfile, likes: [], reposts: [], history: [], playlists: [], following: [] };

export function AppProvider({ children }: { children: ReactNode }) {
  const playback = usePlayback();
  const { queue, index, current, playing, time, duration, toggle, next, prev, seek } = playback;
  const [expanded, setExpanded] = useState(false);
  const account = useAccountData(initialAccount);
  const { likes, reposts, history, playlists, following } = account.value;
  const setField = <K extends keyof AccountData>(key: K) => (next: AccountData[K] | ((old: AccountData[K]) => AccountData[K])) =>
    account.update((old) => ({ ...old, [key]: typeof next === "function" ? next(old[key]) : next }));
  const setLikes = setField("likes");
  const setReposts = setField("reposts");
  const setHistory = setField("history");
  const setPlaylists = setField("playlists");
  const setProfile = (p: Profile) => setField("profile")(p);
  const merged = {
    ...defaultProfile,
    ...account.value.profile,
    appPrefs: {
      ...defaultAppPrefs,
      ...(account.value.profile?.appPrefs ?? {}),
      homeSections: {
        ...defaultAppPrefs.homeSections,
        ...(account.value.profile?.appPrefs?.homeSections ?? {}),
      },
    },
  } as Profile;
  const profile = merged.accent === "oklch(0.7 0.2 45)" ? { ...merged, accent: defaultProfile.accent } : merged;
  const user = account.user;
  const playTrack = (t: Track, list?: Track[]) => {
    setHistory((h) => [t, ...h.filter((x) => x.id !== t.id)].slice(0, 50));
    playback.playTrack(t, list);
  };
  const toggleIn = (set: typeof setLikes) => (t: Track) =>
    set((l) => (l.some((x) => x.id === t.id) ? l.filter((x) => x.id !== t.id) : [t, ...l]));

  return (
    <C.Provider
      value={{
        queue, index, current, playing, time, duration, expanded, setExpanded,
        playTrack, toggle, next, prev, seek,
        volume: playback.volume, setVolume: playback.setVolume,
        shuffle: playback.shuffle, setShuffle: playback.setShuffle,
        repeat: playback.repeat, setRepeat: playback.setRepeat,
        pause: playback.pause, resume: playback.resume, stop: playback.stop,
        playbackError: playback.error,
        following, isFollowing: (artist) => following.some((item) => sameArtist(item, artist)),
        toggleFollow: (artist) => setField("following")((old) => toggleArtistFollow(old, artist)),
        likes, isLiked: (id) => likes.some((x) => x.id === id), toggleLike: toggleIn(setLikes),
        reposts, toggleRepost: toggleIn(setReposts), history,
        playlists,
        createPlaylist: (name) => {
          const id = Date.now().toString(36);
          setPlaylists((p) => [...p, { id, name, tracks: [] }]);
          return id;
        },
        addToPlaylist: (pid, t) =>
          setPlaylists((p) =>
            p.map((x) => (x.id === pid && !x.tracks.some((y) => y.id === t.id) ? { ...x, tracks: [...x.tracks, t] } : x)),
          ),
        deletePlaylist: (pid) => setPlaylists((p) => p.filter((x) => x.id !== pid)),
        importPlaylist: (name, tracks) => {
          const id = Date.now().toString(36);
          setPlaylists((p) => [...p, { id, name, tracks }]);
          return id;
        },
        profile, setProfile, user, accountStatus: account.status, accountBusy: account.busy,
        signOut: account.signOut, retryAccount: account.retry,
      }}
    >
      <ThemeVars accent={profile.accent} theme={profile.theme} font={profile.nameFont} prefs={profile.appPrefs} />
      <audio ref={playback.audioRef} preload="metadata" aria-hidden="true" />
      <div style={{ display: "contents" }}>
      <div style={{ position: "fixed", left: -10, top: -10, width: 1, height: 1, overflow: "hidden" }}>
        <div ref={playback.videoRef} />
      </div>
      {children}
      </div>
    </C.Provider>
  );
}

export const fmt = (s: number) => {
  s = Math.max(0, Math.floor(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const RADII: Record<AppPrefs["radius"], string> = {
  sharp: "0.2rem",
  classic: "0.625rem",
  rounded: "1.1rem",
  pill: "1.5rem",
};

function ThemeVars({ accent, theme, font, prefs }: { accent: string; theme: string; font: string; prefs: AppPrefs }) {
  useEffect(() => {
    const t = THEMES[theme] ?? THEMES["midnight"];
    if (!t) return;
    const black = accent === "var(--pure-black)";
    const bg = prefs.customBg || t.bg;
    const card = prefs.customCard || t.card;
    const fg = prefs.customFg || t.fg;
    const r = document.documentElement.style;
    const v: Record<string, string> = {
      "--primary": accent, "--ring": black ? fg : accent, "--background": bg, "--card": card, "--popover": card,
      "--muted": t.muted, "--secondary": t.muted, "--accent": t.muted, "--foreground": fg,
      "--card-foreground": fg, "--popover-foreground": fg, "--muted-foreground": t.mutedFg,
      "--primary-foreground": black ? fg : bg,
      "--radius": RADII[prefs.radius] ?? RADII.classic,
      "--app-font": appFontFamily(font),
      "--wallpaper": prefs.wallpaper ? `url(${prefs.wallpaper})` : "none",
      "--wallpaper-dim": String(Math.max(0.1, Math.min(0.95, prefs.wallpaperDim / 100))),
    };
    document.documentElement.dataset["blackAccent"] = String(black);
    document.documentElement.dataset["surface"] = prefs.surface;
    Object.entries(v).forEach(([k, x]) => r.setProperty(k, x));
  }, [accent, theme, font, prefs]);
  return null;
}
