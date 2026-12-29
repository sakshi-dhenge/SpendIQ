import { shopsAmong, type App } from '../core/apps.ts';
import { useVisits } from '../state/visits.ts';
import { guard } from './index';

const same = (a: App[] | undefined, b: App[]) => a?.length === b.length && b.every((x, i) => x.pkg === a[i].pkg && x.name === a[i].name);

/** Looks up which shops are on this phone. Nothing else of the phone's list outlives this function. */
export async function readApps() {
  if (!guard.apps) return;
  const { apps } = useVisits.getState();
  const found = await guard.apps().then(shopsAmong, () => {
    console.warn('The apps on this phone could not be read');
    return apps ?? [];
  });
  if (!same(apps, found)) useVisits.setState({ apps: found });
}
