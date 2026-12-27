import { placeOf, type Kind } from '../../app/src/core/merchants.ts';
import { merchantName, type PlaceMatch } from '../../app/src/services/types.ts';
import type { Provider } from '../src/provider.ts';

// Held out of prompts, rules and mocks. Missing labels mean there is too little evidence to name a business.
const cases: [said: string, kind?: Kind, name?: string][] = [
  ['Pearlarchbakeshop', 'eating_out', 'Pearl Arch Bake Shop'],
  ['Pebblepottandoori', 'eating_out', 'Pebble Pot Tandoori'],
  ['Moonloopgelato', 'eating_out', 'Moon Loop Gelato'],
  ['Silverfernchashma', 'health', 'Silver Fern Chashma'],
  ['Tamarindwaymedicos', 'health', 'Tamarind Way Medicos'],
  ['Palmtreephysiother', 'health', 'Palm Tree Physiotherapy'],
  ['Foxtrailbackpackers', 'travel', 'Fox Trail Backpackers'],
  ['Greengateinnandsuite', 'travel', 'Green Gate Inn and Suites'],
  ['Oakfieldcarrentals', 'travel', 'Oak Field Car Rentals'],
  ['Redlotusoutfitters', 'store', 'Red Lotus Outfitters'],
  ['Cobaltbayreadymades', 'store', 'Cobalt Bay Readymades'],
  ['Cottonbridgefootwear', 'store', 'Cotton Bridge Footwear'],
  ['Sevenskybowlingalley', 'fun', 'Seven Sky Bowling Alley'],
  ['Willowbendmultiplex', 'fun', 'Willow Bend Multiplex'],
  ['Orangecartfreshveg', 'grocery', 'Orange Cart Fresh Veg'],
  ['Hilltopdailyneeds', 'grocery', 'Hill Top Daily Needs'],
  ['Coralpeaksystemspvt'],
  ['Westlineassociates'],
  ['Silverarchindialim'],
  ['Ambercloudventures'],
];

export async function evaluatePlaces(live?: Provider) {
  const guesses = new Map<string, Pick<PlaceMatch, 'kind' | 'name'>>();
  const left: string[] = [];
  for (const [said] of cases) {
    const found = placeOf(said);
    if (found && found.kind !== 'local') guesses.set(said, found);
    else if (merchantName(said)) left.push(said);
  }
  function score(label: string) {
    const named = cases.filter(([, kind]) => kind);
    const right = named.filter(([said, kind]) => guesses.get(said)?.kind === kind);
    const clean = right.filter(([said, , name]) => guesses.get(said)?.name === name);
    const skipped = cases.filter(([said, kind]) => !kind && !guesses.has(said));
    console.log(label, {
      correctKind: right.length, exactKindAndName: clean.length, labelled: named.length,
      correctlyOmitted: skipped.length, ambiguous: cases.length - named.length,
    });
  }
  score('Phone rules');
  console.log('Names eligible for AI', left.length);
  if (live && left.length) {
    const start = performance.now();
    const places = await live.places(left);
    for (const place of places) guesses.set(place.said, place);
    score('Phone rules and Sarvam');
    console.log('Model call in ms', Math.round(performance.now() - start));
  }
}
