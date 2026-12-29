import { View } from 'react-native';
import { LANGS, LANGUAGES, type Lang } from '../core/langs.ts';
import { languageCopy } from '../i18n/language.ts';
import { chooseLanguage, useChoosing } from '../state/language.ts';
import { useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { feedback, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

/** All eleven, each by its own name in its own letters, in two columns, so that nobody has to scroll or read a language they don't know. */
export function Languages({ onDone }: { onDone?: (lang: Lang) => void }) {
  const lang = useStore((s) => s.profile.lang);
  const { to, failed } = useChoosing();
  const value = to ?? lang;
  const pick = (l: Lang) => { if (l !== value) feedback('tick'); void chooseLanguage(l).then((ok) => { if (ok) onDone?.(l); }); };
  return (
    <View>
      <View accessibilityRole="radiogroup" accessibilityLabel={languageCopy[lang].title} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
        {LANGS.map((l) => {
          const on = l === value;
          return (
            <Tap key={l} accessibilityRole="radio" accessibilityState={{ selected: on, checked: on, busy: l === to }} onPress={() => pick(l)} style={{ flexBasis: '40%', flexGrow: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <T w={on ? 's' : 'm'} numberOfLines={1}>{LANGUAGES[l].name}</T>
              {on ? <Icon name="check" size={20} /> : null}
            </Tap>
          );
        })}
        {/* Keeps the last one as wide as the others. */}
        {LANGS.length % 2 ? <View style={{ flexBasis: '40%', flexGrow: 1 }} /> : null}
      </View>
      {failed ? <T size="small" color={c.low} accessibilityLiveRegion="polite" style={{ paddingTop: 8 }}>{languageCopy[lang].failed(LANGUAGES[failed].name)}</T> : null}
    </View>
  );
}
