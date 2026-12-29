import type { ComponentType } from 'react';
import type { Page, PageKind, PageOf, Recap } from '../../brain/recap/index.ts';
import type { Standing } from '../../core/repeats.ts';
import type { Lang } from '../../core/types.ts';
import type { Choice } from '../Renewal.tsx';

/**
 * A look is one way to draw a recap. It gets the facts of a page and what can be done on it, and returns the page. The
 * lines at the top, the buttons, the clock and the moving are the pager's, and every rupee comes from `brain/recap/`.
 *
 * To add one: make a folder beside `plain/`, export a `Look` from it, put its words in `i18n/recap/`, and add it to
 * `looks.ts`. See it at /recap?look=its-id&page=3.
 */

/** What each kind of page can do. A page with nothing here only tells. */
type Doing = {
  cover: object;
  story: object;
  habit: object;
  unbought: object;
  /**
   * `choices` are two buttons with their words, and change by themselves: keep it or how to stop it, then the way out of
   * `steps`. Once `standing` is "kept" or "cancelled" it is decided and they have no use. Undo stands at the bottom of the app.
   */
  decide: { standing: Standing; steps?: { title: string; body: string }; choices: [Choice, Choice] };
  /**
   * Two buttons with their words. `plan` is the main one: it plans the next month with Chanakya, and is there only while the month
   * told is still going on. `ways` opens "Ways to save", is the quieter one, and is left out when that page would be empty.
   */
  ahead: { plan?: Choice; ways?: Choice };
};
/** `restart` gives the page its whole time again. Call it when a tap shows something new to read. */
export type Acts<K extends PageKind> = Doing[K] & { restart(): void };

export type PageProps<K extends PageKind = PageKind> = {
  page: PageOf<K>;
  acts: Acts<K>;
  recap: Recap;
  lang: Lang;
  now: Date;
  /** The room there is. A page fills it exactly and never scrolls. */
  width: number;
  height: number;
  /** With `bleed`, how much of that the bars cover at each end: words and buttons stay between them. Both are 0 without it. */
  top: number;
  bottom: number;
  /** It is the page in front. The others are drawn too, so a movement should wait for this. */
  here: boolean;
  /** Reduced motion: show the end of every movement at once. */
  still: boolean;
};

/** `ink` is also the button's ground, and `page` the words on it. `track` is the empty part of the lines at the top. */
export type LookColours = { page: string; ink: string; track: string; /** The page is dark, so the phone's own clock and signs have to be light. */ dark?: boolean };

export type Look = {
  id: string;
  /** Whether chance may pick it. Without this it opens only when asked for by name. */
  drawn: boolean;
  colours: LookColours;
  /** The colours of one page, where they aren't the same on all. The pager takes those of the page in front. */
  coloursOf?(page: Page, recap: Recap): LookColours;
  /** The pages take the whole screen, under the phone's own signs too, and the bars lie over them with no ground of their own. */
  bleed?: true;
  /** The font of the pager's buttons, once it is loaded. The app's own when left out. */
  font?: string;
  /** Whether this look tells a page. The first and the last are always there, and without this every page is. */
  tells?(page: Page, recap: Recap): boolean;
  /** A hook that loads fonts and pictures. The recap waits for it. */
  useReady?(): boolean;
  pages: { [K in PageKind]: ComponentType<PageProps<K>> };
  /** What Listen reads for a page, as whole sentences. The cover's says how many payments there were and what they came to. */
  say: { [K in PageKind]: (page: PageOf<K>, recap: Recap, lang: Lang) => string };
};

/** The recap with only the pages this look tells. */
export function toldBy(look: Pick<Look, 'tells'>, recap: Recap): Recap {
  return { ...recap, pages: recap.pages.filter((p, i, all) => !i || i === all.length - 1 || (look.tells?.(p, recap) ?? true)) };
}

/** What chance picks from. A look that isn't drawn stands in only until there is another. */
export function drawable(looks: Pick<Look, 'id' | 'drawn'>[]): string[] {
  const own = looks.filter((x) => x.drawn);
  return (own.length ? own : looks).map((x) => x.id);
}
