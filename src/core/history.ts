// Lịch sử Hội Thánh: the versions in Lịch sử/ and the video rule (docs/plans/plan-9.md decision 2). Pure core (CONSTITUTION 11).
import { type NoteRec, str } from './records'
import { nfc, isWebLink } from './links'

export const HIST_DIR = 'Lịch sử'
export const histRel = (year: number): string => `${HIST_DIR}/Lịch sử - đến ${year}.md`

export type HistoryVersion = { rec: NoteRec; upTo: number | null; video: string }

const okYear = (n: number) => Number.isInteger(n) && n >= 1900 && n <= 2100

function upTo(rec: NoteRec): number | null {
  const v = rec.data?.['up_to']
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v) : NaN
  if (okYear(n)) return n
  const m = /đến (\d{4})/.exec(nfc(rec.name))
  return m && okYear(Number(m[1])) ? Number(m[1]) : null
}

/** The notes directly in Lịch sử/, newest `upTo` first, `null` last, ties by note name the Vietnamese way. */
export function versions(notes: NoteRec[]): HistoryVersion[] {
  return notes
    .filter(r => { const p = nfc(r.rel).split('/'); return p.length === 2 && p[0] === HIST_DIR })
    .map(rec => ({ rec, upTo: upTo(rec), video: str(rec.data ?? {}, 'video') }))
    .sort((a, b) => (a.upTo === b.upTo ? 0 : a.upTo === null ? 1 : b.upTo === null ? -1 : b.upTo - a.upTo) || a.rec.name.localeCompare(b.rec.name, 'vi'))
}

/** Viết bản mới: the body and the video of `latest` copied as they are, into `Lịch sử - đến <year>.md`. */
export function newVersion(latest: HistoryVersion | null, year: number): { rel: string; data: { up_to: number; video: string }; body: string } {
  return { rel: histRel(year), data: { up_to: year, video: latest?.video ?? '' }, body: latest?.rec.body ?? '' }
}

/** The year box of Viết bản mới / Viết bản đầu tiên (decision 3): 4 digits 1900–2100, and no version may have it already
 *  (by its `upTo`, or its file `Lịch sử - đến <year>.md` taken), so nothing is ever written over. */
export function pickYear(text: string, all: HistoryVersion[]): { year: number } | { error: 'year' } | { error: 'exists'; year: number } {
  const t = text.trim()
  const year = /^\d{4}$/.test(t) ? Number(t) : NaN
  if (!okYear(year)) return { error: 'year' }
  return all.some(v => v.upTo === year || nfc(v.rec.rel) === histRel(year)) ? { error: 'exists', year } : { year }
}

/** A path inside the media folder, `/` between parts, NFC; null when it is empty, leaves the folder or names a hidden part. */
export function mediaRel(p: string): string | null {
  const r = nfc(p.replace(/\\/g, '/'))
  const parts = r.split('/')
  return parts.every(s => !!s && !s.startsWith('.') && !/[\x00-\x1f\x7f:]/.test(s)) ? r : null
}

const VIDEO = /\.(mp4|webm|mov|m4v)$/i

export type VideoSource = { kind: 'none' } | { kind: 'file'; rel: string } | { kind: 'web'; url: string } | { kind: 'bad'; why: 'outside' | 'scheme' | 'type' }

/** What a `video:` value is (decision 2): a file in Ảnh & Video, a web link, nothing, or refused with its reason. */
export function videoSource(v: string): VideoSource {
  const t = v.trim()
  if (!t) return { kind: 'none' }
  // The same rule openWeb uses: a link with a user name or password would only fail later at the button.
  if (/^[a-z][a-z0-9+.-]*:/i.test(t)) return isWebLink(t) ? { kind: 'web', url: t } : { kind: 'bad', why: 'scheme' }
  const rel = mediaRel(t)
  if (!rel) return { kind: 'bad', why: 'outside' }
  return VIDEO.test(rel) ? { kind: 'file', rel } : { kind: 'bad', why: 'type' }
}
