import type { ReactNode } from 'react';
import { Keyboard, Platform, TextInput, View } from 'react-native';
import type { Lang } from '../../core/types.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { feedback, Round, typed } from '../../ui/kit.tsx';
import { c, EDGE, PAD, radius, tall } from '../../ui/tokens.ts';
import type { Talk } from './useChat.ts';
import { Voice } from './Voice.tsx';

/** The button inside the field, with the same room on every side of it. */
const INSET = (tall.button - 44) / 2;
/** About five lines. After that the words scroll inside. */
const MOST = 128;

/**
 * The one place to type or talk, always at the bottom. The black button is the microphone, the paper plane once there are
 * words, and a stop while she works. While it listens, the field shows their voice until they tap it again.
 */
export function Composer({ talk, lang, still }: { talk: Talk; lang: Lang; still: boolean }) {
  const { copy } = useCopy();
  const say = talkCopy[lang];
  const { draft, listening, hearing, thinking, live } = talk;
  const words = !!draft.trim();
  // The keyboard goes away, because the answer needs the room.
  const send = () => { if (!words || thinking) return; Keyboard.dismiss(); talk.ask(draft); };
  const black = (icon: 'mic' | 'check' | 'send' | ReactNode, label: string, onPress: () => void) => <Round icon={icon} size={44} label={label} onPress={() => { feedback('tick'); onPress(); }} fill={c.ink} color={c.page} />;
  return (
    <View style={{ marginHorizontal: EDGE, minHeight: tall.button, borderRadius: tall.button / 2, backgroundColor: c.page, boxShadow: `0 2px 16px ${c.shade}`, flexDirection: 'row', alignItems: 'flex-end', padding: INSET, gap: 8 }}>
      {listening ? (
        <>
          <Round icon="close" size={44} label={copy.close} onPress={talk.stop} />
          <View accessible accessibilityLabel={say.listening} style={{ flex: 1, height: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
            {/* Flat until the microphone is really open, so nobody talks to a closed one. */}
            <Voice doing="voice" levels={talk.levels} height={32} color={c.ink} still={still || !hearing} />
          </View>
          {black(live ? 'check' : 'mic', live ? copy.ask.done : copy.ask.sampleLabel, talk.listen)}
        </>
      ) : (
        <>
          <TextInput
            value={draft} onChangeText={talk.setDraft} onSubmitEditing={send} placeholder={say.ask} placeholderTextColor={c.sub} accessibilityLabel={copy.ask.typeLabel}
            multiline submitBehavior="submit" returnKeyType="send" enablesReturnKeyAutomatically
            {...(Platform.OS === 'web' && { blurOnSubmit: true, rows: 1 })}
            style={[typed(lang), { flex: 1, minWidth: 0, minHeight: 44, maxHeight: MOST, paddingLeft: PAD, ...(lang === 'en-IN' ? { paddingVertical: 12 } : { paddingTop: 12, paddingBottom: 4 }) }, Platform.OS === 'web' ? ({ fieldSizing: 'content', resize: 'none' } as object) : { textAlignVertical: 'center' }]}
          />
          {thinking ? black(<View style={{ width: 16, height: 16, borderRadius: radius.mark / 2, backgroundColor: c.page }} />, say.stop, talk.stop) : words ? black('send', copy.ask.typeLabel, send) : black('mic', live ? copy.askByVoice : copy.ask.sampleLabel, talk.listen)}
        </>
      )}
    </View>
  );
}
