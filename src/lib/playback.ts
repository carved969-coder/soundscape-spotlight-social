import type { Track } from "./youtube.functions";

export type RepeatMode = "off" | "all" | "one";
export type PlaybackState = {
  queue: Track[]; index: number; current: Track | null; playing: boolean;
  time: number; duration: number; volume: number; shuffle: boolean;
  repeat: RepeatMode; error: string | null;
};
export const initialPlayback: PlaybackState = {
  queue: [], index: 0, current: null, playing: false, time: 0, duration: 0,
  volume: 1, shuffle: false, repeat: "off", error: null,
};

export interface VideoEngine {
  load(id: string): void; play(): void; pause(): void; stop(): void;
  seek(time: number): void; volume(value: number): void; destroy(): void;
}
export type VideoEvents = {
  playing(duration: number): void; paused(): void; ended(): void;
  progress(time: number, duration: number): void; error(message: string): void;
};

/** One controller and one native audio node per root provider, never per page. */
export class PlaybackController {
  state: PlaybackState = { ...initialPlayback, queue: [] };
  private listeners = new Set<(state: PlaybackState) => void>();
  private cleanups: (() => void)[] = [];
  private video: VideoEngine | undefined;
  private source: "audio" | "youtube" = "audio";
  private wantsPlayback = false;
  private generation = 0;
  private retries = 0;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private pendingSeek: number | undefined;
  private disposed = false;

  constructor(private audio: HTMLAudioElement, private makeVideo: (events: VideoEvents) => VideoEngine,
    private mediaSession?: MediaSession) {
    const listen = (event: string, handler: () => void) => {
      audio.addEventListener(event, handler);
      this.cleanups.push(() => audio.removeEventListener(event, handler));
    };
    listen("playing", () => {
      if (this.source !== "audio") return;
      this.retries = 0; this.update({ playing: true, error: null });
    });
    listen("pause", () => {
      if (this.source !== "audio") return;
      this.update({ playing: false });
      if (this.wantsPlayback && !audio.ended && !audio.error) this.retry();
    });
    listen("timeupdate", () => this.readAudio());
    listen("durationchange", () => this.readAudio());
    listen("loadedmetadata", () => {
      if (this.source !== "audio") return;
      if (this.pendingSeek !== undefined) {
        audio.currentTime = this.clampTime(this.pendingSeek); this.pendingSeek = undefined;
      }
      this.readAudio();
    });
    listen("ended", () => { if (this.source === "audio") this.advance(true); });
    listen("error", () => {
      if (this.source !== "audio") return;
      this.update({ playing: false, error: "This audio couldn't load. Check your connection or try another track." });
    });
    const recover = () => {
      if (this.source === "audio" && this.wantsPlayback && audio.paused && !audio.error && !audio.ended) this.resume();
    };
    listen("canplay", recover);
    listen("stalled", () => {
      // Buffering is not a pause: leave the source and playback position intact.
      if (audio.paused) recover();
    });
    this.installMediaSession();
  }

  subscribe(listener: (state: PlaybackState) => void) {
    this.listeners.add(listener); listener(this.state);
    return () => { this.listeners.delete(listener); };
  }

  private update(patch: Partial<PlaybackState>) {
    if (this.disposed) return;
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener(this.state);
    this.syncMediaSession();
  }

  playTrack(track: Track, list?: Track[]) {
    const queue = list?.some((item) => item.id === track.id) ? [...list] : [track];
    const index = queue.findIndex((item) => item.id === track.id);
    const sameSource = this.state.current?.id === track.id && this.state.current.audioUrl === track.audioUrl;
    this.update({ queue, index, current: track });
    // Updating a queue for the same song must not rewind or recreate its source.
    if (sameSource) { if (!this.state.playing) this.resume(); return; }
    this.load(track);
  }

  private load(track: Track) {
    this.generation++; this.wantsPlayback = false; this.clearRetry(); this.retries = 0;
    this.audio.pause(); this.video?.stop(); this.pendingSeek = undefined;
    this.source = track.audioUrl ? "audio" : "youtube";
    this.update({ current: track, time: 0, duration: 0, playing: false, error: null });
    this.setMetadata(track);
    this.wantsPlayback = true;
    if (this.source === "audio" && track.audioUrl) {
      this.audio.src = track.audioUrl; this.audio.load(); this.resume();
    } else {
      this.video ??= this.makeVideo({
        playing: (duration) => {
          if (this.source !== "youtube") return;
          if (!this.wantsPlayback) { this.video?.pause(); return; }
          this.update({ playing: true, duration, error: null });
        },
        paused: () => { if (this.source === "youtube") this.update({ playing: false }); },
        ended: () => { if (this.source === "youtube") this.advance(true); },
        progress: (time, duration) => { if (this.source === "youtube") this.update({ time, duration }); },
        error: (error) => { if (this.source === "youtube") this.update({ error, playing: false }); },
      });
      this.video.volume(this.state.volume); this.video.load(track.id);
    }
  }

  resume = () => {
    if (!this.state.current || this.disposed) return;
    this.wantsPlayback = true; this.update({ error: null });
    if (this.source === "youtube") { this.video?.play(); return; }
    const generation = this.generation;
    if (this.audio.error) {
      this.pendingSeek = this.state.time;
      this.audio.load();
    }
    try {
      void this.audio.play().catch((error: unknown) => {
        if (this.disposed || generation !== this.generation || !this.wantsPlayback) return;
        if (error instanceof Error && error.name === "AbortError") return;
        this.update({ playing: false, error: "Playback was interrupted. Press play to resume." });
      });
    } catch {
      this.update({ playing: false, error: "Playback couldn't start. Press play to retry." });
    }
  };

  pause = () => {
    this.wantsPlayback = false; this.clearRetry();
    if (this.source === "audio") this.audio.pause(); else this.video?.pause();
    this.update({ playing: false });
  };
  stop = () => { this.pause(); this.seek(0); };
  toggle = () => { if (this.state.playing || (this.wantsPlayback && !this.state.error)) this.pause(); else this.resume(); };
  next = () => this.advance(false);
  previous = () => {
    if (this.state.time > 3 || this.state.index === 0) { this.seek(0); return; }
    this.select(this.state.index - 1);
  };

  private advance(ended: boolean) {
    const { queue, index, repeat, shuffle } = this.state;
    if (!queue.length) return;
    if (ended && repeat === "one") { this.seek(0); this.resume(); return; }
    if (shuffle && queue.length > 1) {
      const offset = 1 + Math.floor(Math.random() * (queue.length - 1));
      this.select((index + offset) % queue.length); return;
    }
    if (index + 1 < queue.length) this.select(index + 1);
    else if (repeat === "all") this.select(0);
    else if (ended) { this.wantsPlayback = false; this.update({ playing: false }); }
  }
  private select(index: number) {
    const track = this.state.queue[index];
    if (!track) return;
    this.update({ index }); this.load(track);
  }
  seek = (time: number) => {
    if (!this.state.current || !Number.isFinite(time)) return;
    const value = this.clampTime(time);
    if (this.source === "audio") {
      if (this.audio.readyState > 0) this.audio.currentTime = value;
      else this.pendingSeek = value;
    } else this.video?.seek(value);
    this.update({ time: value });
  };
  setVolume = (volume: number) => {
    if (!Number.isFinite(volume)) return;
    const value = Math.max(0, Math.min(1, volume));
    this.audio.volume = value; this.video?.volume(value); this.update({ volume: value });
  };
  setShuffle = (shuffle: boolean) => this.update({ shuffle });
  setRepeat = (repeat: RepeatMode) => this.update({ repeat });
  private clampTime(time: number) {
    return Math.max(0, this.state.duration > 0 ? Math.min(time, this.state.duration) : time);
  }
  private readAudio() {
    if (this.source !== "audio") return;
    this.update({ time: this.audio.currentTime || 0, duration: Number.isFinite(this.audio.duration) ? this.audio.duration : 0 });
  }
  private retry() {
    if (this.retryTimer || this.retries >= 2) return;
    this.retries++;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = undefined;
      if (this.wantsPlayback && !this.audio.error && !this.audio.ended) this.resume();
    }, 300);
  }
  private clearRetry() { if (this.retryTimer) clearTimeout(this.retryTimer); this.retryTimer = undefined; }
  private installMediaSession() {
    const actions: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
      play: this.resume, pause: this.pause, stop: this.stop, nexttrack: this.next, previoustrack: this.previous,
      seekto: (details) => { if (details.seekTime !== undefined) this.seek(details.seekTime); },
      seekbackward: (details) => this.seek(this.state.time - (details.seekOffset ?? 10)),
      seekforward: (details) => this.seek(this.state.time + (details.seekOffset ?? 10)),
    };
    for (const [action, handler] of Object.entries(actions)) {
      try {
        this.mediaSession?.setActionHandler(action as MediaSessionAction, handler);
        this.cleanups.push(() => { try { this.mediaSession?.setActionHandler(action as MediaSessionAction, null); } catch {} });
      } catch { /* Older browsers support only a subset of actions. */ }
    }
  }
  private setMetadata(track: Track) {
    if (!this.mediaSession || typeof MediaMetadata === "undefined") return;
    try {
      this.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: track.artist,
        artwork: track.thumb ? [{ src: track.thumb }] : [] });
    } catch { /* Invalid artwork must not prevent playback. */ }
  }
  private syncMediaSession() {
    if (!this.mediaSession) return;
    try {
      this.mediaSession.playbackState = this.state.playing ? "playing" : "paused";
      if (this.state.duration > 0) this.mediaSession.setPositionState?.({
        duration: this.state.duration, playbackRate: 1,
        position: Math.min(this.state.duration, Math.max(0, this.state.time)),
      });
      else this.mediaSession.setPositionState?.();
    } catch { /* Playback stays usable without position-state support. */ }
  }
  dispose() {
    this.disposed = true; this.wantsPlayback = false; this.generation++; this.clearRetry();
    this.cleanups.forEach((cleanup) => cleanup()); this.listeners.clear();
    this.audio.pause(); this.video?.destroy();
    if (this.mediaSession) { this.mediaSession.metadata = null; this.mediaSession.playbackState = "none"; }
  }
}