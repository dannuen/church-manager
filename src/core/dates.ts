// Partial dates, age and Vietnamese school grade. Pure core: no Node or Electron imports.

export type PartialDate = { y: number; m?: number; d?: number } | 'unknown'

export type Grade =
  | { kind: 'mamnon' }
  | { kind: 'grade'; n: number }
  | { kind: 'done' }
  | { kind: 'stopped'; n: number }
  | { kind: 'text'; text: string }

export type GradeOverride = { shift: number } | { stopped: number } | { text: string }

const BAD = 'Ngày không hợp lệ. Hãy ghi theo dạng năm (1985), năm-tháng (1985-05), năm-tháng-ngày (1985-05-12) hoặc dấu ? nếu không biết.'

export function parsePartialDate(s: string | null | undefined): PartialDate | { error: string } {
  const t = (s ?? '').trim()
  if (t === '' || t === '?') return 'unknown'
  let y: number, m: number | undefined, d: number | undefined
  let r: RegExpMatchArray | null
  if ((r = t.match(/^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/))) {
    y = +r[1]; m = r[2] ? +r[2] : undefined; d = r[3] ? +r[3] : undefined
  } else if ((r = t.match(/^(?:(\d{1,2})\/)?(\d{1,2})\/(\d{4})$/))) {
    y = +r[3]; m = +r[2]; d = r[1] ? +r[1] : undefined
  } else return { error: BAD }
  if (m !== undefined && (m < 1 || m > 12)) return { error: BAD }
  // Day 0 of the next month is the last day of this month.
  if (d !== undefined && (d < 1 || d > new Date(y, m!, 0).getDate())) return { error: BAD }
  return d !== undefined ? { y, m, d } : m !== undefined ? { y, m } : { y }
}

/** A date the timeline sorts correctly: YYYY, YYYY-MM or YYYY-MM-DD, and a real day: no month 13, no 45 February (T-83 finding 9). Empty and `?` are not. */
export function realDate(s: string): boolean {
  const d = parsePartialDate(s)
  return /^\d{4}(-\d{2}(-\d{2})?)?$/.test(s) && typeof d === 'object' && !('error' in d)
}

const pad = (n: number) => String(n).padStart(2, '0')

export function formatPartialDate(p: PartialDate): string {
  if (p === 'unknown') return '?'
  return [String(p.y), p.m && pad(p.m), p.m && p.d && pad(p.d)].filter(Boolean).join('-')
}

export function ageOn(birth: PartialDate, today: Date): number | null {
  if (birth === 'unknown') return null
  const years = today.getFullYear() - birth.y
  if (birth.m === undefined) return years
  const m = today.getMonth() + 1
  const beforeBirthday = m < birth.m || (m === birth.m && today.getDate() < (birth.d ?? 1))
  return beforeBirthday ? years - 1 : years
}

export function schoolGrade(birthYear: number, today: Date, override?: GradeOverride): Grade | null {
  if (ageOn({ y: birthYear }, today)! >= 18) return null
  if (override && 'text' in override) return { kind: 'text', text: override.text }
  if (override && 'stopped' in override) return { kind: 'stopped', n: override.stopped }
  const start = today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1
  const n = start - birthYear - 5 + (override && 'shift' in override ? override.shift : 0)
  if (n < 1) return { kind: 'mamnon' }
  if (n > 12) return { kind: 'done' }
  return { kind: 'grade', n }
}

export function gradeLabel(g: Grade): string {
  switch (g.kind) {
    case 'mamnon': return 'Mầm non'
    case 'grade': return `Lớp ${g.n}`
    case 'done': return 'Đã xong lớp 12'
    case 'stopped': return `Nghỉ học (lớp ${g.n})`
    case 'text': return g.text
  }
}
