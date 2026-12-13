import type { CSSProperties, ReactNode } from "react";

type Frame = { label: string; bg?: string; anim?: string; deco?: string[]; glow?: string };
export const FRAMES: Record<string, Frame> = {
  none: { label: "None" },
  neon: { label: "Neon", bg: "conic-gradient(from var(--frame-angle), var(--primary), oklch(0.75 0.2 200), var(--primary))", anim: "frame-spin 3s linear infinite", glow: "var(--primary)" },
  rainbow: { label: "Rainbow", bg: "conic-gradient(from var(--frame-angle), oklch(0.7 0.25 20), oklch(0.85 0.2 90), oklch(0.75 0.2 150), oklch(0.7 0.2 250), oklch(0.7 0.25 320), oklch(0.7 0.25 20))", anim: "frame-spin 4s linear infinite" },
  fire: { label: "Fire", bg: "linear-gradient(0deg, oklch(0.6 0.25 25), oklch(0.8 0.2 70))", anim: "frame-pulse 1.6s ease-in-out infinite", glow: "oklch(0.7 0.22 40)", deco: ["🔥", "🔥"] },
  gold: { label: "Gold", bg: "linear-gradient(135deg, oklch(0.9 0.12 90), oklch(0.65 0.13 70), oklch(0.92 0.1 95))", deco: ["👑"] },
  ice: { label: "Frost", bg: "linear-gradient(135deg, oklch(0.95 0.05 220), oklch(0.7 0.12 230))", glow: "oklch(0.8 0.1 220)", deco: ["❄️", "❄️"] },
  love: { label: "Hearts", bg: "linear-gradient(135deg, oklch(0.75 0.18 0), oklch(0.6 0.22 350))", deco: ["💖", "💕"] },
  stars: { label: "Cosmic", bg: "conic-gradient(from var(--frame-angle), oklch(0.35 0.15 290), oklch(0.6 0.2 300), oklch(0.35 0.15 260), oklch(0.35 0.15 290))", anim: "frame-spin 6s linear infinite", deco: ["✨", "⭐"] },
  hood: { label: "Dark Hood", bg: "radial-gradient(circle at 50% 0%, oklch(0.45 0 0), oklch(0.15 0 0) 70%)", glow: "oklch(0 0 0)", deco: ["🦇", "🌑"] },
  crimson: { label: "Crimson Hood", bg: "radial-gradient(circle at 50% 0%, oklch(0.55 0.22 25), oklch(0.25 0.12 25) 70%)", glow: "oklch(0.5 0.22 25)", deco: ["🩸", "🗡️"] },
  rosesBlack: { label: "Dark Roses", bg: "linear-gradient(135deg, oklch(0.3 0 0), oklch(0.12 0 0))", deco: ["🥀", "🥀", "🖤", "🥀"] },
  rosesBlue: { label: "Blue Roses", bg: "linear-gradient(135deg, oklch(0.6 0.18 255), oklch(0.3 0.12 260))", glow: "oklch(0.6 0.18 255)", deco: ["💙", "🌹", "💙", "🦋"] },
  rosesPurple: { label: "Purple Roses", bg: "linear-gradient(135deg, oklch(0.6 0.22 320), oklch(0.3 0.14 310))", glow: "oklch(0.6 0.22 320)", deco: ["🌹", "💜", "🌸", "💜"] },
  rosesWhite: { label: "White Roses", bg: "linear-gradient(135deg, oklch(0.97 0 0), oklch(0.7 0.02 280))", deco: ["🤍", "🌼", "🤍", "🕊️"] },
  catHood: { label: "Cat Hood", bg: "linear-gradient(180deg, oklch(0.55 0.2 275), oklch(0.3 0.15 275))", glow: "oklch(0.55 0.2 275)", deco: ["🐱", "🐾", "🐾"] },
  devil: { label: "Daredevil", bg: "linear-gradient(135deg, oklch(0.55 0.24 10), oklch(0.3 0.15 10))", anim: "frame-pulse 2s ease-in-out infinite", glow: "oklch(0.55 0.24 10)", deco: ["😈", "🔱"] },
  scythe: { label: "Reaper", bg: "conic-gradient(from var(--frame-angle), oklch(0.85 0 0), oklch(0.3 0 0), oklch(0.6 0.2 320), oklch(0.85 0 0))", anim: "frame-spin 5s linear infinite", deco: ["💀", "⚰️"] },
  circus: { label: "Monkey Pop", bg: "linear-gradient(135deg, oklch(0.75 0.15 60), oklch(0.55 0.22 25))", deco: ["🐵", "🎈", "🍌"] },
  sakura: { label: "Sakura", bg: "linear-gradient(135deg, oklch(0.88 0.08 350), oklch(0.7 0.15 350))", deco: ["🌸", "🌸", "🌸"] },
  galaxy: { label: "Galaxy", bg: "conic-gradient(from var(--frame-angle), oklch(0.3 0.15 270), oklch(0.6 0.25 330), oklch(0.7 0.18 200), oklch(0.3 0.15 270))", anim: "frame-spin 3s linear infinite", glow: "oklch(0.6 0.25 300)", deco: ["🪐", "🌟", "☄️"] },
  music: { label: "Vinyl", bg: "repeating-radial-gradient(circle, oklch(0.2 0 0) 0 2px, oklch(0.35 0 0) 2px 4px)", deco: ["🎧", "🎵"] },
};

export const FONTS: Record<string, { label: string; family: string }> = {
  default: { label: "Default", family: "'Inter Tight', system-ui, sans-serif" },
  bebas: { label: "Bold", family: "'Bebas Neue', sans-serif" },
  pacifico: { label: "Script", family: "'Pacifico', cursive" },
  playfair: { label: "Elegant", family: "'Playfair Display', serif" },
  pixel: { label: "Pixel", family: "'Press Start 2P', monospace" },
  mono: { label: "Mono", family: "'Space Mono', monospace" },
  marker: { label: "Marker", family: "'Permanent Marker', cursive" },
  orbitron: { label: "Future", family: "'Orbitron', sans-serif" },
};

export function appFontFamily(font: string): string {
  return FONTS[font]?.family ?? "'Inter Tight', system-ui, sans-serif";
}

const POS: CSSProperties[] = [
  { top: -10, right: -8, fontSize: "1.4em" },
  { bottom: -6, left: -8, fontSize: "1.1em" },
  { top: -8, left: -10, fontSize: "1.1em" },
  { bottom: -8, right: -6, fontSize: "1.2em" },
];

const badgeFiles = import.meta.glob("../assets/badges/*.png", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const uploadedBadgeFiles = import.meta.glob("../assets/badges/*.png.asset.json", { eager: true, import: "default" }) as Record<string, { url: string }>;

const BADGE_LABELS: Record<string, string> = {
  "symbol-hash": "Green Hashtag",
  "rank-green": "Green Rank",
  "spark-green": "Green Sparkles",
  "crown-gold": "Gold Crown",
  "tools-blue": "Blue Tools",
  "fox-red": "Red Rank",
  "link-blue": "Blue Link",
  "helmet-astronaut": "Astronaut",
  "shield-purple": "Purple Shield",
  "shield-orange": "Orange Shield",
  "key-green": "Green Key",
  "code-blue": "Blue Code",
  "key-gold": "Gold Key",
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const badgeImages = [
  ...Object.entries(badgeFiles),
  ...Object.entries(uploadedBadgeFiles).map(([path, asset]) => [path, asset.url] as const),
];

export const BADGES: Record<string, { label: string; img: string }> = Object.fromEntries(
  badgeImages.map(([path, url]) => {
    const id = path.split("/").pop()!.replace(/\.png(?:\.asset\.json)?$/, "");
    const [kind, ...rest] = id.split("-");
    const c = cap(rest.join("-"));
    const legacyLabel =
      kind === "pad" ? `${c} Controller` :
      kind === "level" ? (rest[0] === "star" ? "Star Level" : `Level ${rest[0]}`) :
      kind === "monitor" ? `${c} Streamer` :
      kind === "sword" ? `${c} Sword` :
      `${c} Gift`;
    return [id, { label: BADGE_LABELS[id] ?? legacyLabel, img: url }];
  }),
);

export function Framed({ frame, round, size, children }: { frame: string; round: boolean; size: number; children: ReactNode }) {
  const f = FRAMES[frame] ?? FRAMES["none"]!;
  const r = round ? "9999px" : "1.5rem";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size, fontSize: size / 5 }}>
      {f.bg && (
        <div className="absolute" style={{ inset: -5, borderRadius: r, background: f.bg, animation: f.anim, boxShadow: f.glow ? `0 0 14px 2px ${f.glow}` : undefined, ["--frame-c" as any]: f.glow }} />
      )}
      <div className="relative h-full w-full overflow-hidden border-4 border-background bg-muted" style={{ borderRadius: r }}>{children}</div>
      {f.deco?.map((d, i) => (
        <span key={i} className="absolute select-none" style={{ ...POS[i], animation: "frame-float 2.4s ease-in-out infinite", animationDelay: `${i * 0.8}s` }}>{d}</span>
      ))}
    </div>
  );
}

export const THEMES: Record<string, { label: string; bg: string; card: string; muted: string; fg: string; mutedFg: string }> = {
  midnight: { label: "Midnight", bg: "oklch(0.14 0 0)", card: "oklch(0.19 0 0)", muted: "oklch(0.24 0 0)", fg: "oklch(0.97 0 0)", mutedFg: "oklch(0.68 0 0)" },
  amoled: { label: "Pure Black", bg: "oklch(0 0 0)", card: "oklch(0.12 0 0)", muted: "oklch(0.18 0 0)", fg: "oklch(0.97 0 0)", mutedFg: "oklch(0.65 0 0)" },
  ocean: { label: "Ocean", bg: "oklch(0.17 0.04 245)", card: "oklch(0.22 0.05 245)", muted: "oklch(0.27 0.05 245)", fg: "oklch(0.97 0.01 230)", mutedFg: "oklch(0.72 0.04 235)" },
  forest: { label: "Forest", bg: "oklch(0.17 0.035 155)", card: "oklch(0.22 0.04 155)", muted: "oklch(0.27 0.04 155)", fg: "oklch(0.97 0.01 150)", mutedFg: "oklch(0.72 0.04 150)" },
  grape: { label: "Grape", bg: "oklch(0.16 0.05 300)", card: "oklch(0.21 0.06 300)", muted: "oklch(0.26 0.06 300)", fg: "oklch(0.97 0.01 300)", mutedFg: "oklch(0.72 0.05 300)" },
  wine: { label: "Wine", bg: "oklch(0.16 0.045 15)", card: "oklch(0.21 0.05 15)", muted: "oklch(0.26 0.05 15)", fg: "oklch(0.97 0.01 15)", mutedFg: "oklch(0.72 0.04 15)" },
  mocha: { label: "Mocha", bg: "oklch(0.18 0.02 60)", card: "oklch(0.23 0.025 60)", muted: "oklch(0.28 0.025 60)", fg: "oklch(0.96 0.015 80)", mutedFg: "oklch(0.72 0.03 70)" },
  slate: { label: "Slate", bg: "oklch(0.2 0.015 260)", card: "oklch(0.25 0.018 260)", muted: "oklch(0.3 0.02 260)", fg: "oklch(0.97 0.005 260)", mutedFg: "oklch(0.72 0.02 260)" },
};
