import { z } from "zod";

const track = z.object({ id: z.string(), title: z.string(), artist: z.string(), duration: z.string(), thumb: z.string(), audioUrl: z.string().optional(), artistId: z.string().optional(), artistThumb: z.string().optional() });
const appPrefs = z.object({
  appName: z.string().default(""),
  customLogo: z.string().default(""),
  customBg: z.string().default(""),
  customCard: z.string().default(""),
  customFg: z.string().default(""),
  wallpaper: z.string().default(""),
  wallpaperDim: z.number().default(70),
  appFont: z.string().default("default"),
  surface: z.enum(["matte", "glass", "minimal"]).default("matte"),
  radius: z.enum(["sharp", "classic", "rounded", "pill"]).default("classic"),
  waveform: z.enum(["mirrored", "bars", "line"]).default("mirrored"),
  playerStyle: z.enum(["pill", "bar"]).default("pill"),
  navStyle: z.enum(["bar", "pill"]).default("bar"),
  homeSections: z.object({
    top50: z.boolean().default(true),
    viral50: z.boolean().default(true),
    hiphop: z.boolean().default(true),
    lofi: z.boolean().default(true),
    recent: z.boolean().default(true),
  }).default({ top50: true, viral50: true, hiphop: true, lofi: true, recent: true }),
}).default({
  appName: "", customLogo: "", customBg: "", customCard: "", customFg: "",
  wallpaper: "", wallpaperDim: 70, appFont: "default", surface: "matte",
  radius: "classic", waveform: "mirrored", playerStyle: "pill", navStyle: "bar",
  homeSections: { top50: true, viral50: true, hiphop: true, lofi: true, recent: true },
});
export const accountDataSchema = z.object({
  profile: z.object({
    name: z.string(), handle: z.string(), bio: z.string(), location: z.string(),
    avatar: z.string(), banner: z.string(), accent: z.string(), spotlight: track.nullable(),
    avatarShape: z.enum(["circle", "squircle"]).default("circle"), website: z.string().default(""),
    tags: z.string().default(""), pronouns: z.string().default(""), showStats: z.boolean().default(true),
    frame: z.string().default("none"), badges: z.array(z.string()).default([]), showBadges: z.boolean().default(true),
    nameFont: z.string().default("default"), theme: z.string().default("midnight"),
    appPrefs,
  }),
  likes: z.array(track), reposts: z.array(track), history: z.array(track),
  playlists: z.array(z.object({ id: z.string(), name: z.string(), tracks: z.array(track) })),
  following: z.array(z.object({ id: z.string(), name: z.string(), avatar: z.string() })).default([]),
});
export type AppPrefs = z.infer<typeof appPrefs>;
export type AccountData = z.infer<typeof accountDataSchema>;

export function assertAccountOwner(expected: string, actual: string) {
  if (expected !== actual) throw new Error("Account changed. Please try again.");
}

export function mayImportGuest(claimed: string | null, userId: string) {
  return claimed === null || claimed === userId;
}