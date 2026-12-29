import { File, Paths } from 'expo-file-system';
import { createAudioPlayer } from 'expo-audio';
import type { PickedFile } from '../services/types.ts';
import { playUntilDone, type Playing } from './player.ts';

/** A file as an upload part. The type is stated, because Android guesses a different one for .m4a on each version. */
export const uploadPart = async (f: PickedFile): Promise<Blob> => {
  const file = new File(f.uri);
  return { name: f.name, type: f.mime, bytes: () => file.bytes() } as unknown as Blob;
};

let count = 0;
/** Plays an MP3. Returns how to stop it and a promise that settles when it ends. */
export async function playMp3(bytes: Uint8Array) {
  // Two names in turn, so a new line never overwrites the one still playing.
  const file = new File(Paths.cache, `coach-${count++ % 2}.mp3`);
  await file.write(bytes);
  return playUntilDone(createAudioPlayer(file.uri));
}

/** Native phones write a short file first; web overrides this in `audio.web.ts` with MediaSource streaming. */
export const playStream: ((body: ReadableStream<Uint8Array>, onComplete?: (bytes: Uint8Array) => void) => Promise<Playing | undefined>) | undefined = undefined;
