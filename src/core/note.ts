import { parseDocument, Document, YAMLMap, isMap, isSeq, isScalar, isAlias, isNode, visit } from 'yaml'
import type { Tags, Pair } from 'yaml'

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
  if (Object.is(a, b)) return true // `.nan` reads as NaN, and NaN === NaN is false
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
  if (!Object.keys(data).length && !prev?.has) return bom + body
  const print = (d: Document) => `${bom}---${eol}${d.toString({ lineWidth: 0, flowCollectionPadding: false }).replace(/\r?\n/g, eol)}---${eol}${body}`
  const load = () => (prev?.has ? parseDocument(prev.yaml, { customTags: keepNumbers }) : new Document({}))
  // Edit the old document in place so untouched keys keep their text, comments and order. Null if the write guard refuses the text.
  const edit = (doc: Document) => {
    if (!isMap(doc.contents)) doc.contents = doc.createNode({}) as any
    // An anchor whose only alias was replaced by a copy stays: its line is untouched, so it keeps its text (T-94 guard (a)).
    setKeys(doc, doc.contents as YAMLMap, old?.data ?? {}, data, !!old)
    const text = print(doc)
    return writeGuard(old, data, body, text) ? text : null
  }
  try { const text = edit(load()); if (text !== null) return text } catch { /* tried again below */ }
  // An anchor (`&x`) shared with another key can make an in-place edit wrong or unprintable (editing the anchored value
  // also changes its alias; a deleted anchor leaves its alias dangling). Then edit again with every alias (`*x`) replaced
  // by a copy of its value's own nodes, so every untouched value still keeps its text, quotes, leading 0s, comments and
  // key order. What this still cannot keep: the sharing itself (each alias is written out as a copy and every `&x` goes)
  // and comments inside an aliased value, which the copy repeats. Anything that still does not read back is refused, never printed from values.
  try {
    const doc = load()
    visit(doc, { Alias(_, a) { const c = (a.resolve(doc) as any).clone(); c.anchor = undefined; c.comment = a.comment; c.commentBefore = a.commentBefore; return c } })
    visit(doc, { Node(_, n) { if ('anchor' in n) n.anchor = undefined } }) // no alias is left to use them
    const text = edit(doc)
    if (text !== null) return text
  } catch { /* refused below */ }
  throw new Error('note_has_error')
}

const isPlain = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
// What YAML keeps: no undefined keys, an undefined list item is null. Numbers stay as they are (JSON makes NaN null).
const plain = (x: unknown): unknown => Array.isArray(x) ? x.map(v => (v === undefined ? null : plain(v)))
  : isPlain(x) ? Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined).map(([k, v]) => [k, plain(v)])) : x

// The name a key has in the read data: `~:` and `null:` read as '', `True:` as 'true', `? [a, b]` as '[ a, b ]'.
const nameOf = (doc: Document, p: Pair) => { const m = new YAMLMap(); m.items = [p]; return Object.keys((m.toJS(doc) as object) ?? {})[0] ?? '' }

// The pair of a key, found by the key's own text: `2023:`, `true:` and `1.5:` read as a number or yes/no, so a lookup by
// the text '2023' misses them and a set adds a second key (T-91 must-fix 1). Only when no key has that text, the one key
// whose read name is it (`True:` for 'true', `~:` for '', T-93 must-fix 1). Two keys that both fit cannot be told apart: refuse.
function pairOf(doc: Document, map: YAMLMap, k: string): Pair | undefined {
  const text = (x: unknown) => (isScalar(x) ? (typeof x.value === 'string' ? x.value : x.source ?? String(x.value)) : undefined)
  let hits = map.items.filter(p => text(p.key) === k)
  if (!hits.length) hits = map.items.filter(p => nameOf(doc, p as Pair) === k)
  if (hits.length > 1) throw new Error('two keys read as one: ' + k)
  return hits[0]
}

// Delete, change or add each key of a map in place; a changed value keeps its own text where it can (patch).
function setKeys(doc: Document, map: YAMLMap, was: Record<string, unknown>, data: Record<string, unknown>, edit = true) {
  for (const k of Object.keys(was)) if (!(k in data)) { const p = pairOf(doc, map, k); if (p) map.items.splice(map.items.indexOf(p as any), 1) }
  for (const [k, v] of Object.entries(data)) {
    if (edit && k in was && same(was[k], v)) continue
    const p = pairOf(doc, map, k)
    const value = edit && k in was && p?.value != null ? patch(doc, p.value, was[k], v) : doc.createNode(v)
    if (p) p.value = value as any
    else map.items.push(doc.createPair(k, value) as any)
  }
}

// Change the old node in place, so every part that did not change keeps its own text: a number's leading 0, quotes,
// comments, keys the app does not know (T-86 findings 1, 2). Old items that were not kept as they were are paired, in order,
// with the new items that are not old ones, so a phone whose label alone changed keeps its number's text.
function patch(doc: Document, node: unknown, was: unknown, v: unknown): unknown {
  if (same(was, v)) return node
  // An alias (`- *p`, `dien_thoai: *p`) is edited as a copy of what it points at, so the copy keeps that text (a phone's 0).
  if (isAlias(node)) {
    const c = (node.resolve(doc) as any).clone()
    c.anchor = undefined; c.comment = node.comment; c.commentBefore = node.commentBefore
    node = c
  }
  // Text that stays text keeps its node, so its quotes stay (`so: "0901 111 111"`).
  if (isScalar(node) && typeof was === 'string' && typeof v === 'string') { node.value = v; return node }
  if (isMap(node) && isPlain(was) && isPlain(v)) { setKeys(doc, node as YAMLMap, was, v); return node }
  // A list, or one value that becomes the first item of a list (`dien_thoai: 0901234567`).
  const nodes: unknown[] | null = isSeq(node) ? node.items : isScalar(node) || isMap(node) ? [node] : null
  const olds = isSeq(node) ? was : [was]
  if (!nodes || !Array.isArray(v) || !Array.isArray(olds) || nodes.length !== olds.length) return doc.createNode(v)
  const used = new Set<number>()
  const pick = v.map(x => { const j = olds.findIndex((o, i) => !used.has(i) && same(o, x)); if (j >= 0) used.add(j); return j })
  const rest = olds.map((_, i) => i).filter(i => !used.has(i))
  let kept = false
  // A changed item is paired with the left-over old item that shares the most equal values with it, not the first one
  // left (T-93 must-fix 2: a deleted phone's text and comment went onto the kept phone). An item that shares no value
  // with any old item takes the first one left, as before.
  const score = (o: unknown, x: unknown) => (isPlain(o) && isPlain(x) ? Object.keys(x).filter(k => k in o && same(o[k], x[k])).length : 0)
  const items = v.map((x, n) => {
    if (pick[n] >= 0) { kept = true; return nodes[pick[n]] }
    const at = rest.reduce((b, i, j) => (score(olds[i], x) > score(olds[rest[b]], x) ? j : b), 0)
    if (!rest.length) return doc.createNode(x)
    const [i] = rest.splice(at, 1)
    kept = true
    return patch(doc, nodes[i], olds[i], x)
  })
  // With no old node kept the list is printed afresh, as before (an empty `[]` becomes a block list).
  if (!kept) return doc.createNode(v)
  const seq = isSeq(node) ? node : doc.createNode([]) as any
  seq.items = items
  return seq
}

// The lines of each top-level key, in the file's own text: from the line after the previous value ends (so comment
// lines before a key are its own) to the line its value ends on. Blank lines and `\r` are left out: a reprint may
// merge blank lines, and line endings are checked on their own.
function keyLines(yaml: string): { name: string; text: string }[] {
  const doc = parseDocument(yaml)
  if (!isMap(doc.contents)) return []
  const lines = yaml.split('\n'), lineAt = (o: number) => yaml.slice(0, o).split('\n').length - 1
  const range = (x: unknown) => (isNode(x) && x.range ? x.range : null)
  const items = doc.contents.items as Pair[]
  let from = 0
  return items.map((p, i) => {
    const start = (range(p.key) ?? range(p.value) ?? [0])[0], end = range(p.value)?.[1] ?? range(p.key)?.[1] ?? start
    const to = i + 1 < items.length ? lineAt(Math.max(end - 1, start)) + 1 : lines.length
    const text = lines.slice(from, to).map(l => l.replace(/\r$/, '')).filter(l => l.trim()).join('\n')
    from = to
    return { name: nameOf(doc, p), text }
  })
}

/**
 * The write guard (T-94): the last check on a note's new text before it is written. False means "do not write".
 * (a) every key whose value did not change keeps its own lines byte for byte (quotes, leading 0s, comments, anchors,
 * aliases); (b) the keys and their order are exactly the old ones minus the deleted ones, then the new ones, with no
 * stray or doubled key; (c) the text reads back as exactly the saved data; (d) the body is the one asked for, and the
 * BOM and the line ending (LF or CRLF) of the top part are the old file's.
 */
export function writeGuard(old: Note | null, data: Record<string, unknown>, body: string, text: string): boolean {
  const want = plain(data) as Record<string, unknown>, back = parseNote(text)
  if (back.error || back.body !== body || !same(back.data, want)) return false
  const now = split(text), was = old ? split(old.raw) : null
  if (now.bom !== (was?.bom ?? '')) return false
  const front = text.slice(0, text.length - now.body.length)
  if ((old?.eol ?? '\n') === '\n' ? front.includes('\r') : /(^|[^\r])\n/.test(front)) return false
  const a = was?.has ? keyLines(was.yaml) : [], b = now.has ? keyLines(now.yaml) : []
  const names = [...a.map(x => x.name).filter(k => k in want), ...Object.keys(want).filter(k => !a.some(x => x.name === k))]
  if (JSON.stringify(b.map(x => x.name)) !== JSON.stringify(names)) return false
  const lines = (l: typeof a, k: string) => JSON.stringify(l.filter(x => x.name === k).map(x => x.text))
  return a.every(x => !(x.name in want) || !same(old!.data[x.name], want[x.name]) || lines(a, x.name) === lines(b, x.name))
}
