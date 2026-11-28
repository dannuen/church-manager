// A note as the screens see it, and small readers for its frontmatter. Pure core (CONSTITUTION rule 11).
import { nfc, extractLinks } from './links'

export type NoteRec = { rel: string; name: string; data: Record<string, unknown>; body: string; error?: string; mtimeMs: number }

/** Text at `key`, trimmed; '' when missing. A number (YAML reads `1985` as one) becomes its text. */
export function str(d: Record<string, unknown>, key: string): string {
  const v = d[key]
  return typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : ''
}

/** The list at `key`; [] when missing or not a list. */
export function arr<T>(d: Record<string, unknown>, key: string): T[] {
  const v = d[key]
  return Array.isArray(v) ? (v as T[]) : []
}

/** `"[[A|b]]"` → `A` (NFC); null when the value is not a link string. */
export function linkName(v: unknown): string | null {
  if (typeof v !== 'string') return null
  return extractLinks(v.trim())[0] ?? null
}

export const linkTo = (name: string): string => `[[${nfc(name)}]]`
