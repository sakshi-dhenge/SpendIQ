const months = 'january february march april may june july august september october november december'.split(' ');
const monthOf = (s: string) => months.findIndex(m => m === s || m.slice(0, 3) === s) + 1;
const numeric = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/;
const withoutTime = (s: string) => s.trim().toLowerCase().replace(/(?:,?\s+|t)\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?$/, '');

function iso(y: number, m: number, d: number) {
  const date = new Date(Date.UTC(y, m - 1, d));
  if (y >= 2000 && date.getUTCMonth() === m - 1 && date.getUTCDate() === d) return date.toISOString().slice(0, 10);
}

type Period = { start?: string; end: string };

export function dayOf(text: string, period: Period, monthFirst = false): string | undefined {
  const s = withoutTime(text);
  const year = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (year) return iso(+year[1], +year[2], +year[3]);
  const digits = numeric.exec(s);
  const day = /^(\d{1,2})[-/. ]*([a-z]+)(?:[-/., ]*(\d{4}|\d{2}))?$/.exec(s);
  const month = /^([a-z]+)[-/. ]+(\d{1,2})(?:[-/., ]+(\d{4}|\d{2}))?$/.exec(s);
  const parts = digits ?? day ?? month;
  if (!parts) return;
  const swap = month || (digits && monthFirst);
  const d = +parts[swap ? 2 : 1];
  const m = digits ? +parts[swap ? 1 : 2] : monthOf(parts[swap ? 1 : 2]);
  if (parts[3]) return iso(+parts[3] + (parts[3].length === 2 ? 2000 : 0), m, d);
  const end = +period.end.slice(0, 4);
  for (let y = end; y >= end - 4; y--) {
    const found = iso(y, m, d);
    if (found && found <= period.end && (!period.start || found >= period.start)) return found;
  }
}

export function pageDates(cells: string[], period: Period) {
  const dates = cells.map(s => withoutTime(s)).filter(s => numeric.test(s));
  const monthFirst = dates.some(s => !dayOf(s, period) && dayOf(s, period, true) && +s.split(/[-/.]/)[1] > 12)
    && !dates.some(s => dayOf(s, period) && !dayOf(s, period, true));
  return (s: string) => dayOf(s, period, monthFirst);
}

export function periodOf(lines: string[], today: string): Period {
  for (const line of lines) {
    const printed = line.toLowerCase().match(/\b(?:period|from|statement(?: for| period)?)\s*:?\s*(?:from\s+)?(.{3,24}?)\s*(?:\bto\b|\buntil\b|\s[-–]\s)\s*(.{3,24})$/);
    if (printed) {
      const start = dayOf(printed[1], { end: today }), end = dayOf(printed[2], { end: today });
      if (start && end && start <= end) return { start, end };
    }
    const month = line.toLowerCase().match(/\b(?:period|statement(?: for| period)?)\s*:?\s*([a-z]+)[ -](20\d\d)$/);
    if (month && monthOf(month[1])) {
      const end = new Date(Date.UTC(+month[2], monthOf(month[1]), 0)).toISOString().slice(0, 10);
      return { start: end.slice(0, 8) + '01', end };
    }
  }
  return { end: today };
}
