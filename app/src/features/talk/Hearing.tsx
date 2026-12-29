import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { T } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { c, EDGE, PAD, radius } from '../../ui/tokens.ts';
import { caughtUp, NEXT_MS } from './catchUp.ts';

const LINE = 28;

/**
 * Their words while they say them, on a card over the field. It lies above the page, so nothing they are reading moves until they
 * are done. Words arrive in bursts and are let out one at a time.
 */
export function Hearing({ words, still }: { words: string; still: boolean }) {
  const all = words.split(/\s+/).filter(Boolean);
  const [out, setOut] = useState(0);
  const now = still ? all.length : Math.min(out, all.length);
  useEffect(() => {
    if (now >= all.length) return undefined;
    const timer = setTimeout(() => setOut(caughtUp(now, all.length)), NEXT_MS);
    return () => clearTimeout(timer);
  }, [now, all.length]);
  if (!all.length) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: EDGE, right: EDGE, bottom: '100%', paddingBottom: 12 }}>
      <Rise still={still}>
        <View accessibilityLiveRegion="polite" style={{ borderRadius: radius.card, backgroundColor: c.page, boxShadow: `0 2px 16px ${c.shade}`, paddingHorizontal: PAD, paddingVertical: 16 }}>
          {/* The newest line is always on show, however long they talk. */}
          <View style={{ maxHeight: LINE * 4, overflow: 'hidden', justifyContent: 'flex-end' }}><T size="big">{all.slice(0, now).join(' ') || ' '}</T></View>
        </View>
      </Rise>
    </View>
  );
}
