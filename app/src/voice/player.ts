import type { AudioPlayer } from 'expo-audio';

export type Playing = {
  /** Settles when the line ends or is stopped, and rejects if it can't be played. */
  done: Promise<void>;
  stop(): void;
};

export function playUntilDone(player: AudioPlayer): Playing {
  let stop = () => {};
  const done = new Promise<void>((resolve, reject) => {
    let ended = false;
    const end = (settle: () => void) => {
      if (ended) return;
      ended = true;
      sub.remove();
      player.pause();
      player.remove();
      settle();
    };
    stop = () => end(resolve);
    const sub = player.addListener('playbackStatusUpdate', (s) => {
      const { error } = s;
      if (error) end(() => reject(new Error(String(error))));
      else if (s.didJustFinish) stop();
    });
  });
  player.play();
  return { done, stop };
}
