import { createAudioPlayer } from 'expo-audio';
import type { PickedFile } from '../services/types.ts';
import { playUntilDone } from './player.ts';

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
