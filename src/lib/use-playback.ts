import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { initialPlayback, PlaybackController, type RepeatMode } from "./playback";
import { createYouTubeEngine } from "./youtube-player";
import type { Track } from "./youtube.functions";

export function usePlayback() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLDivElement>(null);
  const controller = useRef<PlaybackController | null>(null);
  const [state, setState] = useState(initialPlayback);
  useEffect(() => {
    const audio = audioRef.current;
    const host = videoRef.current;
    if (!audio || !host) return;
    const engine = new PlaybackController(audio, (events) => createYouTubeEngine(host, events), navigator.mediaSession);
    controller.current = engine;
    try {
      const prefs = JSON.parse(localStorage.getItem("sc.playback-settings") ?? "null") as unknown;
      if (prefs && typeof prefs === "object") {
        if ("volume" in prefs && typeof prefs.volume === "number") engine.setVolume(prefs.volume);
        if ("shuffle" in prefs && typeof prefs.shuffle === "boolean") engine.setShuffle(prefs.shuffle);
        if ("repeat" in prefs && (prefs.repeat === "off" || prefs.repeat === "all" || prefs.repeat === "one")) engine.setRepeat(prefs.repeat);
      }
    } catch { /* Device storage is optional. */ }
    let lastSettings = "";
    let lastError: string | null = null;
    const unsubscribe = engine.subscribe((value) => {
      setState(value);
      const settings = JSON.stringify({ volume: value.volume, shuffle: value.shuffle, repeat: value.repeat });
      if (settings !== lastSettings) {
        lastSettings = settings;
        try { localStorage.setItem("sc.playback-settings", settings); } catch {}
      }
      if (value.error && value.error !== lastError) toast.error(value.error, { id: "playback-error" });
      if (!value.error && lastError) toast.dismiss("playback-error");
      lastError = value.error;
    });
    return () => { unsubscribe(); engine.dispose(); controller.current = null; };
  }, []);
  return {
    ...state, audioRef, videoRef,
    playTrack: (track: Track, list?: Track[]) => controller.current?.playTrack(track, list),
    toggle: () => controller.current?.toggle(), resume: () => controller.current?.resume(),
    pause: () => controller.current?.pause(), stop: () => controller.current?.stop(),
    next: () => controller.current?.next(), prev: () => controller.current?.previous(),
    seek: (time: number) => controller.current?.seek(time),
    setVolume: (volume: number) => controller.current?.setVolume(volume),
    setShuffle: (shuffle: boolean) => controller.current?.setShuffle(shuffle),
    setRepeat: (repeat: RepeatMode) => controller.current?.setRepeat(repeat),
  };
}