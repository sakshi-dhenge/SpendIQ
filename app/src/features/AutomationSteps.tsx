import { Linking, Platform, View } from 'react-native';
import { WATCHABLE } from '../core/apps.ts';
import { automationCopy } from '../i18n/automation.ts';
import { categoryWords } from '../i18n/words.ts';
import { useStore } from '../state/store.ts';
import { Chip, T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

/** iPhone only: how to make the Shortcuts automation that shows the budget when a watched app opens. */
export function AutomationSteps() {
  const { categories, profile } = useStore();
  const t = automationCopy[profile.lang];
  const ios = Number.parseInt(String(Platform.Version), 10) >= 27 ? 'ios27' : 'earlier';
  const watched = WATCHABLE.filter((a) => profile.watchedApps.includes(a.pkg));
  const perBudget = categories.flatMap((k) => {
    const apps = watched.filter((a) => a.categoryId === k.id).map((a) => a.name);
    return apps.length ? [{ apps: apps.join(', '), budget: categoryWords(profile.lang, k).budget }] : [];
  });
  return (
    <View style={{ gap: 16 }}>
      <View><T w="s" size="big">{t.title}</T><T size="small" color={c.sub}>{t.note}</T></View>
      {[t.start[ios], t.pick[ios], t.show, t.hide[ios]].map((step, i) => (
        <View key={step} style={{ flexDirection: 'row', gap: 12 }}>
          <T w="m" color={c.sub} style={{ width: 16 }}>{i + 1}</T>
          <View style={{ flex: 1, gap: 4 }}>
            <T>{step}</T>
            {step === t.show ? perBudget.map((b) => (
              <View key={b.apps} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <T size="small" color={c.sub} style={{ flexShrink: 1 }}>{b.apps}</T>
                <T size="small" w="m">{b.budget}</T>
              </View>
            )) : null}
          </View>
        </View>
      ))}
      <View style={{ flexDirection: 'row' }}><Chip label={t.open} onPress={() => void Linking.openURL('shortcuts://')} /></View>
    </View>
  );
}

export const TryIt = () => {
  const lang = useStore((s) => s.profile.lang);
  return <T size="small" color={c.onSky}>{automationCopy[lang].tryIt}</T>;
};
