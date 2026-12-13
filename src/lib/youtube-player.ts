import type { VideoEngine, VideoEvents } from "./playback";

interface YouTubePlayer {
  loadVideoById(id: string): void; playVideo(): void; pauseVideo(): void; stopVideo(): void;
  seekTo(time: number, allowSeekAhead: boolean): void; setVolume(value: number): void;
  getCurrentTime(): number; getDuration(): number; destroy(): void;
}
type YouTubeWindow = Window & {
  YT?: { Player: new (element: HTMLElement, options: unknown) => YouTubePlayer };
  onYouTubeIframeAPIReady?: () => void;
};

/** Legacy YouTube tracks remain playable; they are not direct HTML5 audio sources. */
export function createYouTubeEngine(host: HTMLElement, events: VideoEvents): VideoEngine {
  const win = window as YouTubeWindow;
  let player: YouTubePlayer | undefined;
  let ready = false;
  let destroyed = false;
  let desiredPlay = false;
  let pendingId: string | undefined;
  let pendingTime = 0;
  let volume = 1;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const mount = () => {
    if (destroyed || player || !win.YT?.Player) return;
    const target = document.createElement("div"); host.appendChild(target);
    player = new win.YT.Player(target, {
      height: "1", width: "1", playerVars: { playsinline: 1, controls: 0, origin: window.location.origin },
      events: {
        onReady: () => {
          if (destroyed) return;
          ready = true; if (timeout) clearTimeout(timeout);
          player?.setVolume(volume * 100);
          if (pendingId && desiredPlay) player?.loadVideoById(pendingId);
        },
        onStateChange: (event: { data: number }) => {
          if (destroyed) return;
          if (event.data === 1) {
            if (!desiredPlay) { player?.pauseVideo(); return; }
            if (pendingTime) { player?.seekTo(pendingTime, true); pendingTime = 0; }
            events.playing(player?.getDuration() ?? 0);
          } else if (event.data === 2) events.paused();
          else if (event.data === 0) events.ended();
        },
        onError: () => events.error("YouTube couldn't play this song. Try another track or press play to retry."),
        onAutoplayBlocked: () => events.error("Your browser blocked playback. Press play to start the song."),
      },
    });
  };
  const previousReady = win.onYouTubeIframeAPIReady;
  const onReady = () => { previousReady?.(); mount(); };
  if (win.YT?.Player) mount();
  else {
    win.onYouTubeIframeAPIReady = onReady;
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement("script"); script.src = "https://www.youtube.com/iframe_api";
      script.onerror = () => { if (!destroyed) events.error("Couldn't connect to YouTube. Check your connection and try again."); };
      document.body.appendChild(script);
    }
  }
  timeout = setTimeout(() => { if (!ready && !destroyed) events.error("YouTube is taking too long to connect. Press play to retry."); }, 15000);
  const timer = setInterval(() => {
    if (ready && desiredPlay && !destroyed) events.progress(player?.getCurrentTime() ?? 0, player?.getDuration() ?? 0);
  }, 500);
  return {
    load: (id) => { pendingId = id; pendingTime = 0; desiredPlay = true; if (ready) player?.loadVideoById(id); },
    play: () => {
      desiredPlay = true; mount();
      if (ready && pendingId) {
        player?.playVideo();
        // A paused-before-ready track has not been loaded yet.
        if (!(player?.getDuration())) player?.loadVideoById(pendingId);
      }
    },
    pause: () => { desiredPlay = false; if (ready) player?.pauseVideo(); },
    stop: () => { desiredPlay = false; pendingId = undefined; if (ready) player?.stopVideo(); },
    seek: (time) => { if (ready) player?.seekTo(time, true); else pendingTime = time; },
    volume: (value) => { volume = value; if (ready) player?.setVolume(value * 100); },
    destroy: () => {
      destroyed = true; clearInterval(timer); if (timeout) clearTimeout(timeout);
      if (win.onYouTubeIframeAPIReady === onReady) {
        if (previousReady) win.onYouTubeIframeAPIReady = previousReady;
        else delete win.onYouTubeIframeAPIReady;
      }
      player?.destroy(); host.replaceChildren();
    },
  };
}