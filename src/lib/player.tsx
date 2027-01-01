import { useEffect, useRef, useState, type ReactNode } from "react";
import { getState, playlistReciter, setState } from "./store";
import { cachedAudioUrl, surahTracks } from "./downloads";
import { playlistStart, followingSurah, randomSurah } from "./playback";
import { PlayerCtx, type PlayerContextValue, type Track, type Repeat } from "./player-context";
import { AudioPreloader } from "./audio-preloader";
import { isNativeApp } from "./platform";
import { onMediaAction, startMediaPlayback, stopMediaPlayback, updateMediaPlayback } from "./media-playback";

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [repeat, setRepeat] = useState<Repeat>("off");
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [reciter, setReciter] = useState<string | null>(null);
  const request = useRef(0);
  const blobUrl = useRef<string | null>(null);
  const preloader = useRef<AudioPreloader | null>(null);
  const st = useRef({ queue, index, repeat, speed });
  st.current = { queue, index, repeat, speed };
  const meta = useRef({ title: "CoranProFree", artist: "CoranProFree" });
  const mediaStarted = useRef(false);

  /** Mirrors playback state to the native foreground service / Media Session (no-op on web). */
  function notifyMedia(playing: boolean) {
    const payload = { title: meta.current.title, artist: meta.current.artist, playing };
    if (!mediaStarted.current) {
      mediaStarted.current = true;
      void startMediaPlayback(payload);
    } else {
      void updateMediaPlayback(payload);
    }
  }

  useEffect(() => {
    const el = new Audio();
    audio.current = el;
    preloader.current = new AudioPreloader(cachedAudioUrl);
    bindAudio(el);
    return () => { request.current++; audio.current?.pause(); preloader.current?.clear(); if (blobUrl.current) URL.revokeObjectURL(blobUrl.current); stopMediaPlayback(); mediaStarted.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function bindAudio(el: HTMLAudioElement) {
    el.onplay = () => { if (audio.current === el) setPlaying(true); notifyMedia(true); };
    el.onpause = () => { if (audio.current === el) setPlaying(false); notifyMedia(false); };
    el.onerror = () => { if (audio.current === el) { setError(true); setPlaying(false); } stopMediaPlayback(); mediaStarted.current = false; };
    el.ontimeupdate = () => { if (audio.current === el) { setProgress(el.duration ? el.currentTime / el.duration : 0); setCurrentTime(el.currentTime); setDuration(el.duration || 0); } };
    el.onended = () => {
      if (audio.current !== el) return;
      const { queue, index, repeat } = st.current;
      if (repeat === "ayah") { void load(index, queue); return; }
      if (index + 1 < queue.length) { void load(index + 1, queue); return; }
      if (repeat === "surah") { void load(0, queue); return; }
      const preferences = getState();
      const next = followingSurah(queue[index]?.s ?? 114, preferences.playlist, preferences.autoAdvance, preferences.playlistShuffle);
      if (next) { void playNext(next); return; }
      setPlaying(false);
      stopMediaPlayback(); mediaStarted.current = false;
    };
  }

  function prepareNext(i: number, q: Track[]) {
    const next = st.current.repeat === "ayah" ? i : i + 1 < q.length ? i + 1 : st.current.repeat === "surah" ? 0 : -1;
    const track = q[next];
    if (track) preloader.current?.prepare(track.url);
    else preloader.current?.clear();
  }

  useEffect(() => { prepareNext(index, queue); }, [index, queue, repeat]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (audio.current) audio.current.playbackRate = speed; }, [speed]);

  useEffect(() => {
    return onMediaAction((action) => {
      if (action === "play") audio.current?.play().catch(() => setError(true));
      else if (action === "pause") audio.current?.pause();
      else if (action === "next") load(Math.min(st.current.index + 1, st.current.queue.length - 1), st.current.queue);
      else if (action === "prev") load(Math.max(st.current.index - 1, 0), st.current.queue);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function load(i: number, q: Track[]) {
    let el = audio.current; const tr = q[i];
    if (!el || !tr) return;
    const id = ++request.current;
    el.pause(); setIndex(i); setError(false); setProgress(0); setCurrentTime(0); setDuration(0);
    st.current = { ...st.current, queue: q, index: i };
    const ready = preloader.current?.take(tr.url);
    let url: string;
    if (ready) {
      el.removeAttribute("src");
      el.load();
      el = ready.audio;
      audio.current = el;
      bindAudio(el);
      url = ready.url;
    } else {
      try { url = await cachedAudioUrl(tr.url); } catch { url = tr.url; }
    }
    if (id !== request.current) { if (url.startsWith("blob:")) URL.revokeObjectURL(url); return; }
    if (blobUrl.current) URL.revokeObjectURL(blobUrl.current);
    blobUrl.current = url.startsWith("blob:") ? url : null;
    if (!ready) el.src = url;
    el.playbackRate = st.current.speed;
    meta.current = { title: `Surah ${tr.s} · ${tr.a}`, artist: "CoranProFree" };
    el.play().catch(() => { if (id === request.current) setError(true); });
    prepareNext(i, q);
    setState(() => ({ lastListen: { s: tr.s, a: tr.a } }));
    if (!isNativeApp() && "mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: `Surah ${tr.s} · ${tr.a}`, artist: "CoranProFree" });
      navigator.mediaSession.setActionHandler("nexttrack", () => load(Math.min(st.current.index + 1, st.current.queue.length - 1), st.current.queue));
      navigator.mediaSession.setActionHandler("previoustrack", () => load(Math.max(st.current.index - 1, 0), st.current.queue));
    }
  }

  /** Playlist surahs keep the reciter chosen when they were added. */
  function playNext(n: number) {
    const s = getState();
    return playSurah(n, s.playlist.includes(n) ? playlistReciter(s, n) : undefined);
  }

  async function playSurah(n: number, withReciter?: string) {
    const id = ++request.current;
    preloader.current?.clear();
    audio.current?.pause(); setError(false);
    const preferences = getState();
    const r = withReciter ?? preferences.reciter;
    try {
      const tracks = await surahTracks(n, preferences.lang, r);
      if (id !== request.current) return;
      setReciter(r); setQueue(tracks); await load(0, tracks);
    } catch { if (id === request.current) { setError(true); setPlaying(false); } }
  }

  async function playRandomSurah() {
    // Always draw from the full Quran (never restricted to the playlist), and
    // skip the surah currently playing so repeated taps always change.
    await playSurah(randomSurah(st.current.queue[st.current.index]?.s));
  }

  const value: PlayerContextValue = {
    queue, index, playing, error, speed, repeat, progress, currentTime, duration,
    playSurah, reciter,
    playRandomSurah,
    playPlaylist: () => { const s = getState(); const n = playlistStart(s.playlist, s.playlistShuffle); if (n) void playNext(n); },
    nextSurah: () => {
      const preferences = getState();
      const n = followingSurah(queue[index]?.s ?? 114, preferences.playlist, true, preferences.playlistShuffle);
      if (n) void playNext(n);
    },
    playQueue: (q, start) => { setReciter(getState().reciter); setQueue(q); void load(start, q); },
    toggle: () => {
      const el = audio.current; if (!el) return;
      if (error) { void load(index, queue); return; }
      el.paused ? el.play().catch(() => setError(true)) : el.pause();
    },
    next: () => load(Math.min(index + 1, queue.length - 1), queue),
    prev: () => load(Math.max(index - 1, 0), queue),
    setSpeed, setRepeat,
    seek: (delta) => { const el = audio.current; if (el && el.duration) el.currentTime = Math.max(0, Math.min(el.duration, el.currentTime + delta)); },
    seekTo: (t) => { const el = audio.current; if (el && el.duration) el.currentTime = Math.max(0, Math.min(el.duration, t)); },
    stop: () => { request.current++; preloader.current?.clear(); audio.current?.pause(); if (blobUrl.current) URL.revokeObjectURL(blobUrl.current); blobUrl.current = null; st.current.queue = []; setQueue([]); stopMediaPlayback(); mediaStarted.current = false; },
  };
  return <PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider>;
}
