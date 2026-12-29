import { createAudioPlayer } from 'expo-audio';
import type { PickedFile } from '../services/types.ts';
import { playUntilDone, type Playing } from './player.ts';

export const uploadPart = async (f: PickedFile): Promise<Blob> => {
  const blob = await (await fetch(f.uri)).blob();
  // A browser records WebM or MP4 whatever we ask for, so trust the recording over our label.
  return new File([blob], f.name, { type: blob.type || f.mime });
};

export async function playMp3(bytes: Uint8Array) {
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'audio/mpeg' }));
  const playing = playUntilDone(createAudioPlayer(url));
  const free = () => URL.revokeObjectURL(url);
  playing.done.then(free, free);
  return playing;
}

const canStream = () => typeof MediaSource !== 'undefined' && MediaSource.isTypeSupported('audio/mpeg') && typeof Audio !== 'undefined';

/** Plays an MP3 stream as chunks arrive on browsers that support MediaSource for audio/mpeg. */
export async function playStream(body: ReadableStream<Uint8Array>, onComplete?: (bytes: Uint8Array) => void): Promise<Playing | undefined> {
  if (!canStream()) return undefined;
  const ms = new MediaSource();
  const url = URL.createObjectURL(ms);
  const el = new Audio(url);
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let ended = false;
  let started = false;

  let stop = () => {};
  const done = new Promise<void>((resolve, reject) => {
    const finish = (settle: () => void) => {
      if (ended) return;
      ended = true;
      void reader.cancel().catch(() => {});
      el.pause();
      el.removeAttribute('src');
      el.load();
      URL.revokeObjectURL(url);
      settle();
    };
    stop = () => finish(resolve);
    el.addEventListener('ended', () => stop());
    el.addEventListener('error', () => finish(() => reject(new Error('Stream playback failed'))));

    ms.addEventListener('sourceopen', async () => {
      if (ended) return;
      let sb: SourceBuffer;
      try { sb = ms.addSourceBuffer('audio/mpeg'); } catch (e) { return finish(() => reject(e)); }
      const waitUpdate = () => (sb.updating ? new Promise<void>((r) => sb.addEventListener('updateend', () => r(), { once: true })) : Promise.resolve());
      try {
        for (;;) {
          const { done: eof, value } = await reader.read();
          if (ended) return;
          if (value?.byteLength) {
            chunks.push(value);
            total += value.byteLength;
            await waitUpdate();
            if (ended) return;
            sb.appendBuffer(value as Uint8Array<ArrayBuffer>);
            if (!started) {
              started = true;
              el.play().catch((e) => finish(() => reject(e)));
            }
          }
          if (eof) break;
        }
        await waitUpdate();
        if (!ended && ms.readyState === 'open') ms.endOfStream();
        if (!ended && total && onComplete) {
          const all = new Uint8Array(total);
          let off = 0;
          for (const c of chunks) { all.set(c, off); off += c.byteLength; }
          onComplete(all);
        }
        if (!started) stop();
      } catch (e) {
        finish(() => reject(e));
      }
    }, { once: true });
  });
  return { done, stop };
}
