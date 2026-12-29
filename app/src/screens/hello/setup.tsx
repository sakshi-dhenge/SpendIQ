import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LANGUAGES } from '../../core/langs.ts';
import type { Lang } from '../../core/types.ts';
import { OnSky } from '../../features/OnSky.tsx';
import { lookAround } from '../../features/person';
import { languageCopy } from '../../i18n/language.ts';
import { youCopy } from '../../i18n/you.ts';
import { chooseLanguage, phoneLanguage, useChoosing } from '../../state/language.ts';
import { useStore } from '../../state/store.ts';
import { Fade } from '../../ui/Fade.tsx';
import { Button, T, Tap, useReducedMotion, Whisper, Wide } from '../../ui/kit.tsx';
import { lazyScreen } from '../../ui/lazyScreen.web.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { air, c, EDGE, TEXT } from '../../ui/tokens.ts';

const LazySetup = lazyScreen(() => import('../later.ts').then((m) => ({ default: m.Setup })), false);

const few = (own: Lang): Lang[] => [own, ...(['en-IN', 'hi-IN', 'mr-IN'] as const).filter((x) => x !== own)].slice(0, 3);

// Kept inline here so the setup chunk never hoists the 35 KB startCopy table or setup steps into __common.
const MIX: Record<Lang, string> = {
  'en-IN': 'You can mix them in one sentence.',
  'hi-IN': 'इन्हें एक ही वाक्य में मिला सकते हैं।',
  'mr-IN': 'एकाच वाक्यात मिसळल्या तरी चालेल.',
  'bn-IN': 'একই বাক্যে মিশিয়েও বলতে পারেন।',
  'ta-IN': 'ஒரே வாக்கியத்தில் கலந்தும் பேசலாம்.',
  'te-IN': 'ఒకే వాక్యంలో భాషలు కలపొచ్చు.',
  'kn-IN': 'ಒಂದೇ ವಾಕ್ಯದಲ್ಲಿ ಭಾಷೆಗಳನ್ನು ಬೆರೆಸಬಹುದು.',
  'ml-IN': 'ഒരു വാക്യത്തിൽ തന്നെ കലർത്തിയും പറയാം.',
  'gu-IN': 'તમે એક જ વાક્યમાં મિક્સ કરીને બોલી શકો છો.',
  'pa-IN': 'ਚਾਹੋ ਤਾਂ ਇੱਕੋ ਵਾਕ ਵਿੱਚ ਭਾਸ਼ਾਵਾਂ ਮਿਲਾ ਕੇ ਬੋਲੋ।',
  'od-IN': 'ଗୋଟିଏ ବାକ୍ୟରେ ମିଶାଇ ବି କହିପାରିବେ।',
};

function Up({ still, children }: { still: boolean; children: ReactNode }) {
  const y = useSharedValue(still ? 0 : 74);
  useEffect(() => { if (!still) y.value = withTiming(0, { duration: 520 }); }, [still, y]);
  return <Animated.View style={useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))}>{children}</Animated.View>;
}

function Hello({ lang, offer, still }: { lang: Lang; offer: Lang[]; still: boolean }) {
  const [i, setI] = useState(0);
  const moved = useRef(false);
  const round = [lang, ...offer.filter((x) => x !== lang)];
  useEffect(() => {
    setI(0);
    if (still) return;
    let left = round.length;
    const id = setInterval(() => { moved.current = true; setI((n) => (n + 1) % round.length); if (!--left) clearInterval(id); }, 1500);
    return () => clearInterval(id);
  }, [still, round.join()]);
  return <View style={{ minHeight: 72, overflow: 'hidden' }}><Up key={i} still={still || !moved.current}><T size="hero" w="s">{LANGUAGES[round[i] ?? lang].hello}</T></Up></View>;
}

/** Lean first screen of the live demo on web: keeps setup-*.js ~3 KB and hands off to `later.ts` once setup begins. */
function HelloDemo({ onBegin }: { onBegin: () => void }) {
  const lang = useStore((s) => s.profile.lang);
  const still = useReducedMotion();
  const inset = useSafeAreaInsets();
  const [chose, setChose] = useState(false);
  const [own, setOwn] = useState<Lang>(() => phoneLanguage() ?? 'en-IN');
  const { to, failed } = useChoosing();
  useEffect(() => { if (!few(own).includes(lang)) setOwn(lang); }, [lang, own]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as unknown as { __spendiqBoot?: { lang?: Lang; action?: string }; __spendiqReady?: () => void };
    const queued = w.__spendiqBoot;
    if (queued) {
      delete w.__spendiqBoot;
      if (queued.lang && queued.lang in LANGUAGES) { setChose(true); void chooseLanguage(queued.lang); }
      if (queued.action === 'begin') onBegin();
      else if (queued.action === 'look') void lookAround();
      else if (queued.action === 'allLangs') { setChose(true); router.push('/language'); }
    }
    const id = requestAnimationFrame(() => w.__spendiqReady?.());
    return () => cancelAnimationFrame(id);
  }, [onBegin]);
  const offer = few(few(own).includes(lang) ? own : lang);
  return (
    <OnSky>
      <View style={{ flex: 1, paddingTop: Math.max(inset.top, 12) }}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: TEXT, paddingTop: 24, paddingBottom: 16 }}>
          <View accessibilityLiveRegion="polite">
            <Hello lang={lang} offer={offer} still={still || chose} />
            <View style={{ marginTop: 16 }}>
              <T color={air.sub}>{youCopy[lang].first}</T>
            </View>
          </View>
          <Wide style={{ paddingTop: 24 }}>
            <View style={{ gap: 12 }}>
              <Segments options={offer.map((id): [Lang, string] => [id, LANGUAGES[id].name])} value={to ?? lang} onPick={(id) => { setChose(true); void chooseLanguage(id); }} />
              {failed ? <Whisper>{languageCopy[lang].failed(LANGUAGES[failed].name)}</Whisper> : null}
              <Tap onPress={() => { setChose(true); router.push('/language'); }} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><T size="small" w="m" color={c.onSky}>{languageCopy[lang].all}</T></Tap>
              <Whisper>{MIX[lang]}</Whisper>
            </View>
          </Wide>
        </ScrollView>
        <View style={{ paddingHorizontal: EDGE, paddingTop: 12, paddingBottom: Math.max(inset.bottom, 12), backgroundColor: c.page }}>
          <Fade />
          <View style={{ gap: 8 }}>
            <Button label={youCopy[lang].begin} onPress={onBegin} />
            <Button kind="soft" label={youCopy[lang].look} onPress={() => void lookAround()} />
          </View>
        </View>
      </View>
    </OnSky>
  );
}

export default function SetupHelloWeb() {
  const [first] = useState(() => !useStore.getState().ready);
  const { demo, step } = useLocalSearchParams<{ demo?: string; step?: string }>();
  const [started, setStarted] = useState(false);
  if (!first && demo && !step && !started) {
    return <HelloDemo onBegin={() => setStarted(true)} />;
  }
  return <LazySetup startAt={started ? 'goal' : undefined} />;
}
