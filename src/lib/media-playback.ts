import { registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { isNativeApp } from "./platform";

export interface PlaybackMeta {
  title: string;
  artist: string;
  playing: boolean;
}

interface MediaPlaybackPlugin {
  start(meta: PlaybackMeta): Promise<void>;
  update(meta: PlaybackMeta): Promise<void>;
  stop(): Promise<void>;
  addListener(
    eventName: "mediaAction",
    listener: (info: { action: string }) => void,
  ): Promise<PluginListenerHandle> & PluginListenerHandle;
}

const MediaPlayback = registerPlugin<MediaPlaybackPlugin>("MediaPlayback");

/** Start the native foreground service / Media Session (no-op on web). */
export function startMediaPlayback(meta: PlaybackMeta): Promise<void> {
  if (!isNativeApp()) return Promise.resolve();
  return MediaPlayback.start(meta);
}

/** Update metadata / playing state of the native notification (no-op on web). */
export function updateMediaPlayback(meta: PlaybackMeta): Promise<void> {
  if (!isNativeApp()) return Promise.resolve();
  return MediaPlayback.update(meta);
}

/** Stop the native foreground service and remove its notification (no-op on web). */
export function stopMediaPlayback(): Promise<void> {
  if (!isNativeApp()) return Promise.resolve();
  return MediaPlayback.stop();
}

/** Registers native media-button handling. Returns a cleanup function (no-op on web). */
export function onMediaAction(listener: (action: string) => void): () => void {
  if (!isNativeApp()) return () => {};
  const handle = MediaPlayback.addListener("mediaAction", (info) => listener(info.action));
  return () => {
    handle.then((h) => h.remove()).catch(() => {});
  };
}
