import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import type { Page, Recap } from '../../../brain/recap/index.ts';
import { rupees } from '../../../core/format.ts';
import { plainCopy, told } from '../../../i18n/recap/plain.ts';
import { Button, Pair, T } from '../../../ui/kit.tsx';
import { c } from '../../../ui/tokens.ts';
import type { Look, PageProps } from '../look.ts';

function Plain({ page, recap, children }: { page: Page; recap: Recap; children?: ReactNode }) {
  const { title, lines } = told(page, recap);
  return (
    <View style={{ flex: 1, paddingHorizontal: 24, paddingVertical: 24, gap: 12 }}>
      <T size="title" w="m" accessibilityRole="header">{title}</T>
      {lines.map((x) => <T key={x} size="big">{x}</T>)}
      <View style={{ flex: 1 }} />
      {children}
    </View>
  );
}
const Tells = ({ page, recap }: { page: Page; recap: Recap }) => <Plain page={page} recap={recap} />;

function Story({ page, recap, acts }: PageProps<'story'>) {
  const [out, setOut] = useState(false);
  return (
    <Plain page={page} recap={recap}>
      <T size="h1" w="s">{rupees(out ? page.without.before : page.before)}</T>
      <Button kind="soft" label={out ? plainCopy.putBack : plainCopy.out} onPress={() => { setOut(!out); acts.restart(); }} />
    </Plain>
  );
}
function Worth({ page, recap, acts }: PageProps<'worth'>) {
  return (
    <Plain page={page} recap={recap}>
      {acts.answer === undefined
        ? <Pair><Button kind="soft" label={plainCopy.yes} onPress={() => acts.say(true)} /><Button kind="soft" label={plainCopy.no} onPress={() => acts.say(false)} /></Pair>
        : <><T size="h1" w="s">{acts.answer ? plainCopy.yes : plainCopy.no}</T><Button kind="soft" label={plainCopy.change} onPress={acts.change} /></>}
    </Plain>
  );
}
function Decide({ page, recap, acts }: PageProps<'decide'>) {
  const { standing, steps, choices } = acts;
  return (
    <Plain page={page} recap={recap}>
      {standing === 'kept' || standing === 'cancelled' ? <T size="h1" w="s">{plainCopy.done[standing]}</T> : (
        <>
          {steps ? <><T w="s">{steps.title}</T><T>{steps.body}</T></> : null}
          <Pair>{choices.map((x) => <Button key={x.label} kind="soft" {...x} />)}</Pair>
        </>
      )}
    </Plain>
  );
}
const Ahead = ({ page, recap, acts }: PageProps<'ahead'>) => <Plain page={page} recap={recap}>{acts.ways ? <Button label={plainCopy.ways} onPress={acts.ways} /> : null}</Plain>;

const says = (page: Page, recap: Recap) => { const { title, lines } = told(page, recap); return `${[title, ...lines].join('. ')}.`; };

/** Every fact in plain type, to see that it all works before it is drawn. */
export const plain: Look = {
  id: 'plain',
  drawn: false,
  colours: { page: c.page, ink: c.ink, track: c.soft },
  pages: { cover: Tells, story: Story, habit: Tells, unbought: Tells, worth: Worth, decide: Decide, ahead: Ahead },
  say: { cover: says, story: says, habit: says, unbought: says, worth: says, decide: says, ahead: says },
};
