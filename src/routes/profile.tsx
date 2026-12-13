import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Link as LinkIcon, MapPin, Pause, Play, Shuffle, Star, X } from "lucide-react";
import { TrackRow, Waveform } from "@/components/sc";
import { useApp, type Profile } from "@/lib/store";
import { BADGES, FONTS, FRAMES, Framed, THEMES } from "@/lib/frames";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Your Profile — Wavecloud" },
      { name: "description", content: "Customize your banner, avatar, accent color and spotlight track." },
      { property: "og:title", content: "Your Profile — Wavecloud" },
      { property: "og:description", content: "Customize your banner, avatar, accent color and spotlight track." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

const ACCENTS = ["oklch(0.62 0.24 25)", "oklch(0.65 0.24 15)", "oklch(0.7 0.2 150)", "oklch(0.65 0.2 250)", "oklch(0.65 0.25 310)", "oklch(0.85 0.17 95)", "var(--pure-black)"];
const BANNERS = [
  "linear-gradient(135deg, oklch(0.5 0.22 25), oklch(0.2 0.06 15))",
  "linear-gradient(135deg, oklch(0.4 0.15 250), oklch(0.2 0.05 200))",
  "linear-gradient(135deg, oklch(0.5 0.2 150), oklch(0.25 0.1 100))",
  "linear-gradient(160deg, oklch(0.25 0 0), oklch(0.45 0.2 15))",
];

const readFile = (f: File, cb: (s: string) => void, max = 800) => {
  const url = URL.createObjectURL(f);
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    const context = c.getContext("2d");
    if (!context) { URL.revokeObjectURL(url); return; }
    context.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    cb(c.toDataURL("image/jpeg", 0.85));
  };
  img.src = url;
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="mt-4 rounded-xl border border-border bg-card p-4"><p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>{children}</div>;
}

function Editor({ onClose }: { onClose: () => void }) {
  const { profile, setProfile } = useApp();
  const [p, setP] = useState<Profile>(profile);
  const input = "mt-1 w-full rounded-xl bg-foreground/5 border border-foreground/10 px-3 py-2.5 text-sm outline-none focus:border-primary";
  const field = (k: keyof Profile, label: string, multi = false, ph = "") => (
    <label className="block">
      <span className="text-xs text-muted-foreground">{label}</span>
      {multi ? (
        <textarea value={p[k] as string} placeholder={ph} onChange={(e) => setP({ ...p, [k]: e.target.value })} rows={3} className={input} />
      ) : (
        <input value={p[k] as string} placeholder={ph} onChange={(e) => setP({ ...p, [k]: e.target.value })} className={input} />
      )}
    </label>
  );
  return (
    <div className="ambient fixed inset-0 z-50 mx-auto max-w-md overflow-y-auto p-4 pb-10" style={{ ["--primary" as any]: p.accent, ["--primary-foreground" as any]: p.accent === "var(--pure-black)" ? "var(--foreground)" : "var(--background)" }}>
      <div className="glass sticky top-0 z-10 mb-2 flex items-center justify-between rounded-full px-4 py-2.5">
        <button onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        <h2 className="font-semibold">Edit profile</h2>
        <button onClick={() => { setProfile(p); onClose(); }} className="rounded-full bg-primary px-4 py-1 text-sm font-semibold text-primary-foreground">Save</button>
      </div>
      <Section title="Banner">
        <div className="h-28 rounded-2xl" style={{ background: p.banner.startsWith("data:") ? `url(${p.banner}) center/cover` : p.banner }} />
        <div className="mt-3 flex gap-2">
          {BANNERS.map((b) => <button key={b} onClick={() => setP({ ...p, banner: b })} className={`h-9 flex-1 rounded-xl ${p.banner === b ? "ring-2 ring-foreground" : ""}`} style={{ background: b }} />)}
          <label className="flex h-9 flex-1 cursor-pointer items-center justify-center rounded-xl bg-foreground/10 text-xs">Upload<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0], (s) => setP((q) => ({ ...q, banner: s })), 1400)} /></label>
        </div>
      </Section>
      <Section title="Picture">
        <div className="flex items-center gap-4">
          <Framed frame={p.frame} round={p.avatarShape === "circle"} size={80}>{p.avatar && <img src={p.avatar} alt="" className="h-full w-full object-cover" />}</Framed>
          <div className="flex flex-col gap-2">
            <label className="cursor-pointer rounded-full bg-foreground/10 px-4 py-1.5 text-center text-sm">Change picture<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0], (s) => setP((q) => ({ ...q, avatar: s })), 400)} /></label>
            <div className="flex rounded-full bg-foreground/10 p-0.5 text-xs">
              {(["circle", "squircle"] as const).map((sh) => <button key={sh} onClick={() => setP({ ...p, avatarShape: sh })} className={`flex-1 rounded-full px-3 py-1 capitalize ${p.avatarShape === sh ? "bg-foreground text-background" : ""}`}>{sh === "circle" ? "Round" : "Rounded square"}</button>)}
            </div>
          </div>
        </div>
      </Section>
      <Section title="About you">
        <div className="space-y-3">
          {field("name", "Display name")}
          {field("handle", "Username")}
          {field("pronouns", "Pronouns", false, "she/her, he/him…")}
          {field("location", "Location")}
          {field("website", "Link", false, "instagram.com/you")}
          {field("tags", "Favorite genres (comma separated)", false, "hip hop, lo-fi, house")}
          {field("bio", "Bio", true)}
        </div>
      </Section>
      <Section title="Profile frame">
        <div className="grid grid-cols-3 gap-3">
          {Object.entries(FRAMES).map(([id, f]) => (
            <button key={id} onClick={() => setP({ ...p, frame: id })} className={`flex flex-col items-center gap-2 rounded-2xl p-3 ${p.frame === id ? "bg-foreground/15 ring-2 ring-primary" : "bg-foreground/5"}`}>
              <Framed frame={id} round={p.avatarShape === "circle"} size={48}>{p.avatar && <img src={p.avatar} alt="" className="h-full w-full object-cover" />}</Framed>
              <span className="text-xs">{f.label}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Name font">
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(FONTS).map(([id, f]) => (
            <button key={id} onClick={() => setP({ ...p, nameFont: id })} className={`truncate rounded-xl px-3 py-2.5 text-base ${p.nameFont === id ? "bg-foreground/15 ring-2 ring-primary" : "bg-foreground/5"}`} style={{ fontFamily: f.family }}>{p.name || f.label}</button>
          ))}
        </div>
      </Section>
      <Section title="App theme">
        <div className="grid grid-cols-4 gap-2">
          {Object.entries(THEMES).map(([id, t]) => (
            <button key={id} onClick={() => setP({ ...p, theme: id })} className={`flex flex-col items-center gap-1.5 rounded-xl p-2 text-[11px] ${p.theme === id ? "bg-foreground/15 ring-2 ring-primary" : "bg-foreground/5"}`}>
              <span className="h-8 w-full rounded-lg border" style={{ background: `linear-gradient(135deg, ${t.bg} 55%, ${t.card} 55%)` }} />
              {t.label}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Accent color (whole app)">
        <div className="flex flex-wrap gap-3">
          {ACCENTS.map((a, i) => <Button key={a} variant="outline" size="icon" aria-label={["Red", "Pink", "Green", "Blue", "Purple", "Yellow", "Pure black"][i] + " accent"} aria-pressed={p.accent === a} onClick={() => setP({ ...p, accent: a })} className={`h-9 w-9 rounded-full border-foreground/40 ${p.accent === a ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : ""}`} style={{ background: a }} />)}
        </div>
      </Section>
      <Section title="Badges">
        <label className="mb-3 flex items-center justify-between text-sm">Show badges on my profile
          <input type="checkbox" checked={p.showBadges} onChange={(e) => setP({ ...p, showBadges: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
        </label>
        <div className="grid grid-cols-4 gap-2">
          {Object.entries(BADGES).map(([id, b]) => {
            const on = (p.badges ?? []).includes(id);
            return (
              <button key={id} aria-pressed={on} onClick={() => setP({ ...p, badges: on ? p.badges.filter((x) => x !== id) : [...(p.badges ?? []), id] })} className={`flex flex-col items-center gap-1 rounded-2xl p-2 ${on ? "bg-foreground/15 ring-2 ring-primary" : "bg-foreground/5 opacity-60"}`}>
                <img src={b.img} alt={b.label} width={48} height={48} loading="lazy" decoding="async" className="h-12 w-12 object-contain drop-shadow-lg" />
                <span className="text-center text-[10px] leading-tight">{b.label}</span>
              </button>
            );
          })}
        </div>
      </Section>
      <Section title="Display">
        <label className="flex items-center justify-between text-sm">Show likes, playlists & reposts counts
          <input type="checkbox" checked={p.showStats} onChange={(e) => setP({ ...p, showStats: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
        </label>
        {p.spotlight && <button onClick={() => setP({ ...p, spotlight: null })} className="mt-3 text-sm text-destructive">Remove Spotlight track</button>}
      </Section>
    </div>
  );
}

function ProfilePage() {
  const { profile: p, likes, reposts, playlists, history, current, playing, playTrack, toggle, time, duration, user, accountStatus, accountBusy, signOut, retryAccount } = useApp();
  const [authErr, setAuthErr] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const google = async () => {
    setAuthErr("");
    setAuthBusy(true);
    try {
      const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/profile" });
      if (r.error) setAuthErr("Sign-in failed. Please try again.");
    } catch { setAuthErr("Sign-in failed. Please try again."); }
    finally { setAuthBusy(false); }
  };
  const [tab, setTab] = useState<"Tracks" | "Likes" | "Playlists" | "Reposts">("Tracks");
  const [edit, setEdit] = useState(false);
  const sp = p.spotlight;
  const spActive = sp && current?.id === sp.id;
  const lists = { Tracks: history, Likes: likes, Reposts: reposts };
  const playList = tab !== "Playlists" && lists[tab].length ? lists[tab] : likes.length ? likes : history;
  const playFirst = () => { if (playList[0]) playTrack(playList[0], playList); };
  const shufflePlay = () => {
    if (!playList.length) return;
    const shuffled = [...playList].sort(() => Math.random() - 0.5);
    playTrack(shuffled[0]!, shuffled);
  };
  return (
    <div>
      <div className="h-36 w-full" style={{ background: p.banner.startsWith("data:") ? `url(${p.banner}) center/cover` : p.banner }} />
      <div className="px-4">
        <div className="-mt-12 flex items-end justify-between">
          <Framed frame={p.frame} round={p.avatarShape === "circle"} size={96}>
            {p.avatar ? <img src={p.avatar} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-3xl font-bold" style={{ color: p.accent }}>{p.name[0]}</div>}
          </Framed>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight" style={{ fontFamily: FONTS[p.nameFont]?.family }}>{p.name}</h1>
        {p.showBadges && (p.badges ?? []).length > 0 && (
          <div className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-card p-1.5">
            {p.badges.filter((id) => BADGES[id]).map((id) => (
              <img key={id} src={BADGES[id]?.img} alt={BADGES[id]?.label} title={BADGES[id]?.label} width={32} height={32} className="h-8 w-8 object-contain drop-shadow" />
            ))}
          </div>
        )}
        <p className="mt-0.5 text-sm text-muted-foreground">
          @{p.handle}{p.pronouns && ` · ${p.pronouns}`}{p.location && ` · ${p.location}`}
        </p>
        {p.showStats && (
          <p className="mt-1 text-sm text-muted-foreground">
            <b className="text-foreground">{likes.length}</b> Likes · <b className="text-foreground">{playlists.length}</b> Playlists · <b className="text-foreground">{reposts.length}</b> Reposts
          </p>
        )}
        <div className="mt-4 flex items-center justify-between">
          <Button disabled={accountBusy || accountStatus.startsWith("Couldn't load")} variant="secondary" onClick={() => setEdit(true)} className="rounded-full px-5 py-1.5 text-sm font-semibold">Edit profile</Button>
          <div className="flex items-center gap-3">
            <button onClick={shufflePlay} disabled={!playList.length} aria-label="Shuffle" className="p-2 text-muted-foreground hover:text-foreground disabled:opacity-40">
              <Shuffle className="h-5 w-5" />
            </button>
            <button onClick={playFirst} disabled={!playList.length} aria-label="Play" className="flex h-12 w-12 items-center justify-center rounded-full bg-foreground text-background disabled:opacity-40">
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </button>
          </div>
        </div>
        {p.bio && <p className="mt-3 text-sm leading-relaxed text-foreground/90">{p.bio}</p>}
        {p.website && <a href={p.website.startsWith("http") ? p.website : `https://${p.website}`} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 text-sm text-primary"><LinkIcon className="h-3.5 w-3.5" />{p.website.replace(/^https?:\/\//, "")}</a>}
        {p.tags && <div className="mt-2.5 flex flex-wrap gap-1.5">{p.tags.split(",").map((t) => t.trim()).filter(Boolean).map((t) => <span key={t} className="rounded-full bg-secondary px-3 py-0.5 text-xs text-muted-foreground">#{t}</span>)}</div>}

        <div className="mt-5 rounded-xl border border-border bg-card p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground"><Star className="h-3.5 w-3.5 fill-primary text-primary" /> Spotlight</p>
          {sp ? (
            <div className="flex gap-3">
              <button onClick={() => (spActive ? toggle() : playTrack(sp))} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md">
                <img src={sp.thumb} alt="" className="h-full w-full scale-[1.35] object-cover" />
                <div className="absolute inset-0 flex items-center justify-center bg-background/40">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background">
                    {spActive && playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
                  </span>
                </div>
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{sp.title}</p>
                <p className="truncate text-xs text-muted-foreground">{sp.artist}</p>
                <div className="mt-1"><Waveform id={sp.id} progress={spActive && duration ? time / duration : 0} height={28} bars={50} /></div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Pin a track: tap ⋯ on any song and choose "Set as Spotlight".</p>
          )}
        </div>

        <div className="mt-5 flex border-b border-border">
          {(["Tracks", "Likes", "Playlists", "Reposts"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`flex-1 border-b-2 pb-2.5 text-sm font-semibold transition-colors ${tab === t ? "border-foreground text-foreground" : "border-transparent text-muted-foreground"}`}>{t}</button>
          ))}
        </div>
        <div className="pt-2">
          {tab !== "Playlists" ? (
            lists[tab].length ? lists[tab].map((t) => <TrackRow key={t.id} t={t} list={lists[tab]} />) : <p className="py-8 text-center text-sm text-muted-foreground">Nothing here yet.</p>
          ) : playlists.length ? (
            <div className="grid grid-cols-2 gap-3 pt-2">
              {playlists.map((pl) => (
                <button key={pl.id} onClick={() => pl.tracks[0] && playTrack(pl.tracks[0], pl.tracks)} className="text-left">
                  <div className="aspect-square overflow-hidden rounded-2xl bg-muted">{pl.tracks[0] && <img src={pl.tracks[0].thumb} alt="" className="h-full w-full scale-[1.35] object-cover" />}</div>
                  <p className="mt-1 text-sm font-semibold">{pl.name}</p>
                  <p className="text-xs text-muted-foreground">{pl.tracks.length} tracks</p>
                </button>
              ))}
            </div>
          ) : <p className="py-8 text-center text-sm text-muted-foreground">Create playlists in Library.</p>}
        </div>
        {user ? (
          <div className="mt-8 text-center text-xs text-muted-foreground">
            <p>Signed in as {user.email}</p>
            <p role="status" className="mt-1">{accountStatus}</p>
            {accountStatus.startsWith("Couldn't") && <Button variant="link" onClick={retryAccount}>Retry</Button>}
            <Button variant="link" disabled={accountBusy || authBusy} onClick={async () => {
              setAuthBusy(true); setAuthErr("");
              try { await signOut(); } catch { setAuthErr("Couldn't sign out safely. Try again."); }
              finally { setAuthBusy(false); }
            }}>Sign out</Button>
          </div>
        ) : (
          <div className="mt-8">
            <Button variant="outline" disabled={authBusy || accountBusy} onClick={google} className="flex w-full items-center justify-center gap-2 glass rounded-full py-2.5 text-sm font-semibold">
              <svg viewBox="0 0 48 48" className="h-4 w-4"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              Continue with Google
            </Button>
          </div>
        )}
        {authErr && <p role="alert" className="mt-1 text-xs text-destructive">{authErr}</p>}
      </div>
      {edit && <Editor onClose={() => setEdit(false)} />}
    </div>
  );
}
