type Box = { x: number; y: number; w: number; h: number };
const n1 = (n: number) => Math.round(n * 10) / 10;

/** A field of printed dots as one path, to be drawn with round ends. Every other row is moved by half, and `inside` leaves some out. */
export function dots({ x, y, w, h }: Box, step: number, inside: (x: number, y: number) => boolean = () => true): string {
  let d = '';
  for (let row = 0; row * step <= h; row++) {
    for (let at = row % 2 ? step : 0; at <= w; at += step * 2) {
      const [px, py] = [n1(x + at), n1(y + row * step)];
      if (inside(px, py)) d += `M${px} ${py}h.01`;
    }
  }
  return d;
}
