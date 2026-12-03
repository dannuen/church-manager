import { parseDocument, Document, isMap, isSeq } from 'yaml'
import type { Tags } from 'yaml'

export type Note = { data: Record<string, unknown>; body: string; raw: string; eol: '\n' | '\r\n'; error?: string }

const BROKEN = 'Phần thông tin ở đầu tệp (giữa hai dòng ---) bị lỗi, nên ứng dụng không sửa tệp này. Hãy mở tệp trong Obsidian và sửa phần đó.'
// Optional BOM, `---` line, optional YAML, closing `---` line (trailing spaces allowed). Group 2 = YAML text.
const FRONT = /^(﻿?)---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)/
// A file that opens with a `---` line but has no closing line is broken (decided in T-18).
const OPENS = /^﻿?---[ \t]*(?:\r?\n|$)/

function split(raw: string) {
  const bom = raw.startsWith('﻿') ? '﻿' : ''
  const m = FRONT.exec(raw)
  if (m) return { bom, yaml: m[2] ?? '', body: raw.slice(m[0].length), has: true, open: false }
  return { bom, yaml: '', body: raw.slice(bom.length), has: false, open: OPENS.test(raw) }
}

export function parseNote(raw: string): Note {
  const eol = /\r\n/.test(raw.slice(0, raw.indexOf('\n') + 1)) ? '\r\n' : '\n'
  const { yaml, body, open } = split(raw)
  const broken: Note = { data: {}, body, raw, eol, error: BROKEN }
  if (open) return broken
  let doc, js
  try {
    doc = parseDocument(yaml)
    js = doc.toJS() // throws on an unknown alias such as `*quan trọng*`, or too many aliases
  } catch {
    return broken
  }
  if (doc.errors.length || (js != null && (typeof js !== 'object' || Array.isArray(js)))) return broken
  return { data: js ?? {}, body, raw, eol }
}

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const ka = Object.keys(a), kb = Object.keys(b)
  return ka.length === kb.length && ka.every(k => same((a as any)[k], (b as any)[k]))
}

// Print an untouched number as it was written (`0912345678`, 20 digits, `0x1F`), not from its value.
// Old text counts only if YAML itself reads it as a number: `Number('')` is 0 and `Number('0b11')` is 3, but YAML reads both as text.
const NUM = /^tag:yaml\.org,2002:(int|float)$/
const keepNumbers = (tags: Tags) => {
  const nums = tags.filter(t => typeof t === 'object' && NUM.test(t.tag)) as any[]
  const isNum = (s: string) => nums.some(t => t.test?.test(s))
  return tags.map(t => typeof t !== 'object' || !NUM.test(t.tag) || !t.stringify ? t : {
    ...t,
    stringify: (node: any, ...rest: any[]) =>
      typeof node.source === 'string' && isNum(node.source) && Number(node.source) === node.value ? node.source : (t.stringify as any)(node, ...rest),
  }) as Tags
}

export function serializeNote(old: Note | null, data: Record<string, unknown>, body: string): string {
  if (old?.error) throw new Error(old.error)
  if (old && body === old.body && same(data, old.data)) return old.raw
  const eol = old?.eol ?? '\n'
  const prev = old ? split(old.raw) : null
  const bom = prev?.bom ?? ''
  // Edit the old document in place so untouched keys keep their text, comments and order.
  const doc = prev?.has ? parseDocument(prev.yaml, { customTags: keepNumbers }) : new Document({})
  if (!isMap(doc.contents)) doc.contents = doc.createNode({}) as any
  for (const k of Object.keys(old?.data ?? {})) if (!(k in data)) doc.delete(k)
  for (const [k, v] of Object.entries(data)) {
    if (old && same(old.data[k], v)) continue
    const node = doc.get(k, true), was = old?.data[k]
    // A changed list keeps each untouched item's own node, so `so: 0901234567` keeps its leading 0 (T-83 finding 4).
    // With no item kept it is printed afresh, as before (an empty `[]` becomes a block list).
    const used = new Set<number>()
    const keep = isSeq(node) && Array.isArray(v) && Array.isArray(was) && node.items.length === was.length
      ? v.map(x => { const j = was.findIndex((o, i) => !used.has(i) && same(o, x)); if (j >= 0) used.add(j); return j })
      : null
    if (keep && used.size && isSeq(node)) node.items = keep.map((j, i) => (j < 0 ? doc.createNode((v as unknown[])[i]) : node.items[j])) as typeof node.items
    else doc.set(k, v)
  }
  if (!Object.keys(data).length && !prev?.has) return bom + body
  const yaml = doc.toString({ lineWidth: 0, flowCollectionPadding: false }).replace(/\r?\n/g, eol)
  return `${bom}---${eol}${yaml}---${eol}${body}`
}
