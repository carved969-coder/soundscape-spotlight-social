import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { PlaybackController, type VideoEngine, type VideoEvents } from "./playback";
import type { Track } from "./youtube.functions";

const first: Track = { id: "first", title: "First song", artist: "First artist", thumb: "https://example.com/first.jpg", duration: "3:00", audioUrl: "https://example.com/first.mp3" };
const second: Track = { ...first, id: "second", title: "Second song", audioUrl: "https://example.com/second.mp3" };
const third: Track = { ...first, id: "third", audioUrl: "https://example.com/third.mp3" };

describe("persistent playback", () => {
  let audio: HTMLAudioElement;
  let controller: PlaybackController;
  let play: Mock<() => Promise<void>>;
  let pause: Mock<() => void>;
  let load: Mock<() => void>;
  let actions: Map<MediaSessionAction, MediaSessionActionHandler | null>;
  let session: MediaSession;
  let video: VideoEngine;
  let videoEvents: VideoEvents | undefined;

  beforeEach(() => {
    audio = document.createElement("audio");
    Object.defineProperties(audio, {
      duration: { configurable: true, value: 180 },
      readyState: { configurable: true, value: 4 },
    });
    play = vi.fn<() => Promise<void>>().mockImplementation(() => {
      audio.dispatchEvent(new Event("playing")); return Promise.resolve();
    });
    pause = vi.fn().mockImplementation(() => audio.dispatchEvent(new Event("pause")));
    load = vi.fn();
    audio.play = play; audio.pause = pause; audio.load = load;
    video = { load: vi.fn(), play: vi.fn(), pause: vi.fn(), stop: vi.fn(), seek: vi.fn(), volume: vi.fn(), destroy: vi.fn() };
    actions = new Map();
    session = {
      metadata: null, playbackState: "none",
      setActionHandler: vi.fn((action: MediaSessionAction, handler: MediaSessionActionHandler | null) => actions.set(action, handler)),
      setPositionState: vi.fn(),
    } as unknown as MediaSession;
    vi.stubGlobal("MediaMetadata", class { constructor(data: object) { Object.assign(this, data); } });
    controller = new PlaybackController(audio, (events) => { videoEvents = events; return video; }, session);
  });
  afterEach(() => { controller.dispose(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("does not pause for visibility changes or browser blur", () => {
    controller.playTrack(first);
    pause.mockClear();
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("blur"));
    expect(pause).not.toHaveBeenCalled();
    expect(controller.state.playing).toBe(true);
  });
  it("keeps the source and position when a current track's queue is updated", () => {
    controller.playTrack(first); controller.seek(42);
    controller.setVolume(0.4); controller.setShuffle(true); controller.setRepeat("all");
    controller.playTrack(first, [first, second]);
    expect(load).toHaveBeenCalledTimes(1);
    expect(audio.currentTime).toBe(42);
    expect(controller.state).toMatchObject({ time: 42, volume: 0.4, shuffle: true, repeat: "all", playing: true });
    expect(controller.state.queue).toEqual([first, second]);
  });
  it("does not restart playback when a subscriber rerenders or reconnects", () => {
    controller.playTrack(first); controller.seek(29);
    const unsubscribe = controller.subscribe(vi.fn()); unsubscribe();
    const render = vi.fn(); controller.subscribe(render);
    expect(load).toHaveBeenCalledTimes(1);
    expect(render).toHaveBeenLastCalledWith(expect.objectContaining({ time: 29, current: first, playing: true }));
  });
  it("manual pause remains paused even when the source becomes playable", () => {
    controller.playTrack(first); controller.pause(); play.mockClear();
    audio.dispatchEvent(new Event("canplay"));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(play).not.toHaveBeenCalled(); expect(controller.state.playing).toBe(false);
  });
  it("recovers an unexpected native pause without resetting the position", () => {
    vi.useFakeTimers(); controller.playTrack(first); controller.seek(24); play.mockClear();
    audio.dispatchEvent(new Event("pause")); vi.advanceTimersByTime(300);
    expect(play).toHaveBeenCalledTimes(1); expect(audio.currentTime).toBe(24);
  });
  it("publishes song title, artist, artwork and device playback state", () => {
    controller.playTrack(first); audio.dispatchEvent(new Event("durationchange")); controller.seek(12);
    expect(session.metadata).toMatchObject({ title: "First song", artist: "First artist", artwork: [{ src: first.thumb }] });
    expect(session.playbackState).toBe("playing");
    expect(session.setPositionState).toHaveBeenLastCalledWith({ duration: 180, playbackRate: 1, position: 12 });
  });
  it("supports device play, pause and stop", () => {
    controller.playTrack(first); controller.seek(10);
    actions.get("pause")?.({ action: "pause" }); expect(controller.state.playing).toBe(false);
    actions.get("play")?.({ action: "play" }); expect(controller.state.playing).toBe(true);
    actions.get("stop")?.({ action: "stop" });
    expect(controller.state).toMatchObject({ playing: false, time: 0 });
  });
  it("supports device next, previous and all seeking controls", () => {
    controller.playTrack(first, [first, second]);
    actions.get("nexttrack")?.({ action: "nexttrack" }); expect(controller.state.current?.id).toBe("second");
    actions.get("previoustrack")?.({ action: "previoustrack" }); expect(controller.state.current?.id).toBe("first");
    actions.get("seekto")?.({ action: "seekto", seekTime: 30 });
    actions.get("seekforward")?.({ action: "seekforward", seekOffset: 5 }); expect(controller.state.time).toBe(35);
    actions.get("seekbackward")?.({ action: "seekbackward", seekOffset: 10 }); expect(controller.state.time).toBe(25);
  });
  it("clamps seeking and preserves volume when moving to the next song", () => {
    controller.playTrack(first, [first, second]); audio.dispatchEvent(new Event("durationchange"));
    controller.seek(250); expect(audio.currentTime).toBe(180);
    controller.seek(-20); expect(audio.currentTime).toBe(0);
    controller.setVolume(0.25); controller.next();
    expect(audio.volume).toBe(0.25); expect(controller.state.volume).toBe(0.25);
  });
  it("automatically advances after a song ends", () => {
    controller.playTrack(first, [first, second]); audio.dispatchEvent(new Event("ended"));
    expect(controller.state.current?.id).toBe("second"); expect(controller.state.playing).toBe(true);
  });
  it("repeats the current song in repeat-one mode", () => {
    controller.playTrack(first, [first, second]); controller.setRepeat("one"); controller.seek(179);
    audio.dispatchEvent(new Event("ended"));
    expect(controller.state.current?.id).toBe("first"); expect(audio.currentTime).toBe(0);
  });
  it("wraps the queue in repeat-all mode", () => {
    controller.playTrack(second, [first, second]); controller.setRepeat("all");
    audio.dispatchEvent(new Event("ended")); expect(controller.state.current?.id).toBe("first");
  });
  it("shuffle selects a different song while preserving the queue", () => {
    controller.playTrack(first, [first, second, third]); controller.setShuffle(true); controller.next();
    expect(controller.state.current?.id).not.toBe("first"); expect(controller.state.queue).toEqual([first, second, third]);
  });
  it("reports rejected playback and allows a manual retry", async () => {
    play.mockRejectedValueOnce(new DOMException("Blocked", "NotAllowedError"));
    controller.playTrack(first); await Promise.resolve();
    expect(controller.state.error).toContain("Press play"); expect(controller.state.playing).toBe(false);
    controller.toggle(); expect(controller.state.playing).toBe(true); expect(controller.state.error).toBeNull();
  });
  it("does not let an old play rejection overwrite a newer track", async () => {
    let reject: ((reason: Error) => void) | undefined;
    play.mockImplementationOnce(() => new Promise<void>((_resolve, fail) => { reject = fail; }));
    controller.playTrack(first); controller.playTrack(second);
    reject?.(new Error("old source")); await Promise.resolve();
    expect(controller.state.current?.id).toBe("second"); expect(controller.state.error).toBeNull();
  });
  it("reports audio source errors without clearing the song or its position", () => {
    controller.playTrack(first); controller.seek(21); audio.dispatchEvent(new Event("error"));
    expect(controller.state).toMatchObject({ current: first, time: 21, playing: false });
    expect(controller.state.error).toContain("couldn't load");
  });
  it("retains existing YouTube tracks and updates their queue without restarting", () => {
    const legacy: Track = { id: "youtube-id", title: "YouTube song", artist: "Artist", thumb: first.thumb, duration: "3:00" };
    controller.playTrack(legacy); videoEvents?.playing(180); videoEvents?.progress(15, 180);
    controller.playTrack(legacy, [legacy, first]);
    expect(video.load).toHaveBeenCalledTimes(1); expect(controller.state.time).toBe(15);
    expect(audio.src).toBe(""); expect(play).not.toHaveBeenCalled();
    controller.pause(); expect(video.pause).toHaveBeenCalled();
    controller.resume(); expect(video.play).toHaveBeenCalled();
  });
  it("removes device handlers and stops the engine only on final disposal", () => {
    controller.playTrack(first); pause.mockClear(); controller.dispose();
    expect(pause).toHaveBeenCalledTimes(1); expect(actions.get("play")).toBeNull();
    expect(session.metadata).toBeNull();
  });
});