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

/**
 * The dated entries at `key` (`truong`, `chi_phai`, `thanh_vien`). A list as it is. One map, or one link or text typed by
 * hand in Obsidian (`truong: "[[A]]"`), is a one-entry list (the text goes under `field`), so a save keeps it as an entry
 * instead of dropping it (T-130). [] only when missing, null or blank.
 */
export function entries(d: Record<string, unknown>, key: string, field: string): unknown[] {
  const v = d[key]
  if (Array.isArray(v)) return v
  if (v == null || (typeof v === 'string' && !v.trim())) return []
  return [typeof v === 'object' ? v : { [field]: v }]
}

/** `"[[A|b]]"` → `A` (NFC); null when the value is not a link string. */
export function linkName(v: unknown): string | null {
  if (typeof v !== 'string') return null
  return extractLinks(v.trim())[0] ?? null
}

export const linkTo = (name: string): string => `[[${nfc(name)}]]`
