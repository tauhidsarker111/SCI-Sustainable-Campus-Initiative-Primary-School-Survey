/** Kaliganj upazila with a small margin. Anything outside is a typing or GPS mistake. */
export const inKaliganj = (lat: number, lng: number) => lat > 23.82 && lat < 24.08 && lng > 90.43 && lng < 90.69;

/** Reads "23.95, 90.56" (Bangla digits too) or a Google Maps link. */
export function parsePlace(text: string): [number, number] | null {
  let t = text.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  try { t = decodeURIComponent(t); } catch { /* keep as typed */ }
  const m = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ?? t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ?? t.match(/(-?\d{1,3}\.\d+)[,\s]+(-?\d{1,3}\.\d+)/);
  return m ? [+m[1], +m[2]] : null;
}
