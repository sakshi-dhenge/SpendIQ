import { router } from 'expo-router';
import { languageCopy } from '../i18n/language.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Languages } from '../features/Languages.tsx';
import { T } from '../ui/kit.tsx';
import { Sheet } from '../ui/Sheet.tsx';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Opened from More and from the first run. It closes once the app speaks the language that was tapped. */
export default function Language() {
  const { lang } = useCopy();
  return (
    <Sheet onClose={leave}>
      <T size="big" w="s" accessibilityRole="header" style={{ paddingBottom: 8 }}>{languageCopy[lang].title}</T>
      <Languages onDone={leave} />
    </Sheet>
  );
}
