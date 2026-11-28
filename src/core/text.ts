// Accent-free search. Pure core (CONSTITUTION rule 11).

/** `Nguyễn Đức` → `nguyen duc` (NFC or NFD in; `đ` does not decompose, so it is mapped by hand). */
export const fold = (s: string): string =>
  s.normalize('NFC').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd')

/** True when every word of the query is inside some field (accents and case ignored). */
export function matches(query: string, ...fields: string[]): boolean {
  const folded = fields.map(fold)
  return fold(query).split(/\s+/).filter(Boolean).every(w => folded.some(f => f.includes(w)))
}
