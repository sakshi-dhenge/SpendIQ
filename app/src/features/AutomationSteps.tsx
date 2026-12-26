import { Linking, View } from 'react-native';
import { WATCHABLE } from '../core/apps.ts';
import { automationCopy } from '../i18n/automation.ts';
import { categoryWords } from '../i18n/words.ts';
import { useStore } from '../state/store.ts';
import { Button, Card, T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

/** iPhone only: how to make the Shortcuts automation that shows the budget when a watched app opens. */
export function AutomationSteps() {
  const { categories, profile } = useStore();
  const t = automationCopy[profile.lang];
  const watched = WATCHABLE.filter((a) => profile.watchedApps.includes(a.pkg));
  const perBudget = categories.flatMap((k) => {
    const apps = watched.filter((a) => a.categoryId === k.id).map((a) => a.name);
    return apps.length ? [t.show(apps.join(', '), categoryWords(profile.lang, k).budget)] : [];
  });
  return (
    <Card style={{ padding: 16, gap: 14 }}>
      <View><T w="m">{t.title}</T><T size="small" color={c.sub}>{t.note}</T></View>
      {[t.start, t.pick, perBudget, t.hide].map((step, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <T w="s" color={c.sub} style={{ width: 14 }}>{i + 1}</T>
          <View style={{ flex: 1, gap: 4 }}>{[step].flat().map((line) => <T key={line}>{line}</T>)}</View>
        </View>
      ))}
      <Button label={t.open} onPress={() => void Linking.openURL('shortcuts://')} />
    </Card>
  );
}

export const TryIt = () => {
  const lang = useStore((s) => s.profile.lang);
  return <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>{automationCopy[lang].tryIt}</T>;
};
