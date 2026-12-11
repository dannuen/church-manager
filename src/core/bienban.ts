// Biên bản rules (docs/plans/plan-8.md decisions 10 and 13). Pure core (CONSTITUTION 11). T-290 needs only which files are
// biên bản files; Task 3 adds the rest.

export const BB_DIR = 'Tài liệu/Biên bản'

/** The month of a biên bản file name (`YYYY-MM Biên bản họp BCS.pdf` or `.md`, NFC), else null. */
export function bbMonth(name: string): string | null {
  return /^(\d{4}-(0[1-9]|1[0-2])) Biên bản họp BCS\.(pdf|md)$/.exec(name.normalize('NFC'))?.[1] ?? null
}

/** A biên bản file: directly in `Tài liệu/Biên bản/` with a biên bản name. Other files there are ordinary documents. */
export function isBienBanFile(rel: string): boolean {
  const r = rel.normalize('NFC')
  return r.startsWith(BB_DIR + '/') && !r.slice(BB_DIR.length + 1).includes('/') && bbMonth(r.slice(BB_DIR.length + 1)) !== null
}
