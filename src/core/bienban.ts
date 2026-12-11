// Biên bản rules (docs/plans/plan-8.md decisions 10 and 13). Pure core (CONSTITUTION 11). T-290 needs only which files are
// biên bản files; Task 3 adds the rest.

export const BB_DIR = 'Tài liệu/Biên bản'

/** The month of a biên bản file name (`YYYY-MM Biên bản họp BCS.pdf` or `.md`, NFC), else null. */
export function bbMonth(name: string): string | null {
  return /^(\d{4}-(0[1-9]|1[0-2])) Biên bản họp BCS\.(pdf|md)$/.exec(name.normalize('NFC'))?.[1] ?? null
}

/** A biên bản file: directly in `Tài liệu/Biên bản/` with a biên bản name. Other files there are ordinary documents. */
/** `anyCase`: letter case ignored for the folder and the name, as Windows does (trashDocument's real-path guard, T-304). */
export function isBienBanFile(rel: string, anyCase = false): boolean {
  const low = (s: string) => anyCase ? s.toLowerCase() : s
  const r = low(rel.normalize('NFC')), dir = low(BB_DIR) + '/'
  return r.startsWith(dir) && !r.slice(dir.length).includes('/') && (anyCase ? BB_ANY.test(r.slice(dir.length)) : bbMonth(r.slice(dir.length)) !== null)
}
const BB_ANY = /^\d{4}-(0[1-9]|1[0-2]) biên bản họp bcs\.(pdf|md)$/
