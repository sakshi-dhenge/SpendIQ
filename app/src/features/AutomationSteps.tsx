import { Linking, Platform, View } from 'react-native';
import { WATCHABLE } from '../core/apps.ts';
import { automationCopy } from '../i18n/automation.ts';
import { categoryWords } from '../i18n/words.ts';
import { useStore } from '../state/store.ts';
import { Card, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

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
    <Card style={{ padding: 16, gap: 14 }}>
      <View><T w="m">{t.title}</T><T size="small" color={c.sub}>{t.note}</T></View>
      {[t.start[ios], t.pick[ios], t.show, t.hide[ios]].map((step, i) => (
        <View key={step} style={{ flexDirection: 'row', gap: 12 }}>
          <T w="s" color={c.sub} style={{ width: 14 }}>{i + 1}</T>
          <View style={{ flex: 1, gap: 6 }}>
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
      <Tap onPress={() => void Linking.openURL('shortcuts://')} style={{ minHeight: 48, borderRadius: radius.button, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center' }}><T w="s">{t.open}</T></Tap>
    </Card>
  );
}

export const TryIt = () => {
  const lang = useStore((s) => s.profile.lang);
  return <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>{automationCopy[lang].tryIt}</T>;
};
