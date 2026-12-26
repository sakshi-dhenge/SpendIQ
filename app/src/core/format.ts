/** Indian digit grouping without Intl, which differs between Hermes, browsers and Node. */
export function rupees(n: number) {
  const s = String(Math.abs(Math.round(n)));
  const head = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${n < 0 ? '-' : ''}₹${head ? `${head},` : ''}${s.slice(-3)}`;
}

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const oneDecimal = (n: number) => String(Math.round(n * 10) / 10);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (d: Date) => MONTHS[d.getMonth()];
export const shortDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
export const longDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const clock = (d: Date) =>
  `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'am' : 'pm'}`;

/** For the smallest places: "₹840", "₹12.5k", "₹1.2L". Rounds down, so it never promises more than there is. */
export function shortRupees(n: number) {
  if (n < 10_000) return rupees(n);
  const [size, unit] = n < 100_000 ? [1000, 'k'] : [100_000, 'L'];
  return `₹${oneDecimal(Math.floor((n / size) * 10) / 10)}${unit}`;
}
