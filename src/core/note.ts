import { parseDocument, Document, YAMLMap, isMap, isSeq, isScalar, isAlias, isNode, visit } from 'yaml'
import type { Tags, Pair, Alias } from 'yaml'
import { MONEY_KEYS } from './money'

export type Note = { data: Record<string, unknown>; body: string; raw: string; eol: '\n' | '\r\n'; error?: string }

const BROKEN = 'Phần thông tin ở đầu tệp (giữa hai dòng ---) bị lỗi, nên ứng dụng không sửa tệp này. Hãy mở tệp trong Obsidian và sửa phần đó.'
// Optional BOM, `---` line, optional YAML, closing `---` line (trailing spaces allowed). Group 2 = YAML text.
const FRONT = /^(﻿?)---[ \t]*\r?\n(?:([\s\S]*?)(\r?\n))?---[ \t]*(?:\r?\n|$)/
// A file that opens with a `---` line but has no closing line is broken (decided in T-18).
const OPENS = /^﻿?---[ \t]*(?:\r?\n|$)/

function split(raw: string) {
  const bom = raw.startsWith('﻿') ? '﻿' : ''
  const m = FRONT.exec(raw)
  // sep: the line ending after the YAML's last line, so `yaml + sep` is whole lines; head: from the BOM to the end of the opening `---` line.
  if (m) return { bom, yaml: m[2] ?? '', sep: m[3] ?? '', head: m[0].slice(0, m[0].indexOf('\n') + 1), front: m[0], body: raw.slice(m[0].length), has: true, open: false }
  return { bom, yaml: '', sep: '', head: '', front: '', body: raw.slice(bom.length), has: false, open: OPENS.test(raw) }
}

// T-210 (plan 7 decision 2): a year file's `thang.<month>.thu|chi` number reads as its written text when YAML's value would
// say something else (`500.000` is 500 to YAML, `52400000.0` is 52400000), so money.ts reads it like a typed box or warns.
// T-246: one rule for every hand-typed money value: a top-level `thang` map's months (`thu`, `chi`, `dau_ky`, `cuoi_ky`)
// and a fund's top-level `khoan` list lines (`thu`, `chi`). Every other note and key reads as before.
function keepMoneyText(doc: Document) {
  // T-250/T-253 (PLAN Open question 13, the pastor's A): every alias that reaches a money value reads as its written text
  // (`*x`), so readMoney refuses it: a value, a whole month, a fund line, a whole `thang`/`khoan`, a merge key (`<<: *a`).
  // An alias that points nowhere is left, so the file stays broken as before. Only the read changes; the file keeps its bytes.
  const live = (v: unknown): v is Alias => isAlias(v) && v.resolve(doc) !== undefined
  const asText = (a: Alias) => doc.createNode('*' + a.source)
  // The money keys a merged node gives: its own, those of nested merge keys, those of each map in a list. `seen` stops a loop.
  const mergedMoney = (n: unknown, seen = new Set<unknown>()): string[] => {
    if (isAlias(n)) n = n.resolve(doc)
    if (!n || seen.has(n)) return []
    seen.add(n)
    if (isSeq(n)) return n.items.flatMap(i => mergedMoney(i, seen))
    if (!isMap(n)) return []
    return n.items.flatMap(q => !isScalar(q.key) ? [] : q.key.value === '<<' ? mergedMoney(q.value, seen)
      : MONEY_KEYS.has(q.key.value as string) ? [q.key.value as string] : [])
  }
  const top = (k: string) => (isMap(doc.contents) ? doc.contents.items.find(p => isScalar(p.key) && p.key.value === k) : undefined)
  const tp = top('thang'), kp = top('khoan')
  for (const p of [tp, kp]) if (p && live(p.value)) p.value = asText(p.value)
  const thang = tp?.value, khoan = kp?.value
  const entries: unknown[] = []
  if (isMap(thang)) for (const m of thang.items) if (live(m.value)) m.value = asText(m.value); else entries.push(m.value)
  if (isSeq(khoan)) khoan.items.forEach((e, i) => { if (live(e)) khoan.items[i] = asText(e); else entries.push(e) })
  for (const e of entries) if (isMap(e)) {
    for (const p of e.items) {
      const v = p.value
      if (!isScalar(p.key) || !MONEY_KEYS.has(p.key.value as string)) continue
      if (isScalar(v) && typeof v.value === 'number' && typeof v.source === 'string' && v.source !== String(v.value)) v.value = v.source
      else if (live(v)) p.value = asText(v)
    }
    // This YAML reads `<<` as a plain key, so a merged money value was dropped with no notice: each money key a merged map
    // holds and this line does not write becomes the alias text (the first alias in a `<<` list wins, as in a YAML merge).
    // T-256: also money reached through a merge key inside the merged map (`b: {<<: *a}`) or an alias to a list of maps.
    for (const p of [...e.items]) if (isScalar(p.key) && p.key.value === '<<')
      for (const a of isSeq(p.value) ? p.value.items : [p.value]) if (live(a))
        for (const k of mergedMoney(a)) if (!e.has(k)) e.set(k, asText(a))
  }
}

export function parseNote(raw: string): Note {
  const eol = /\r\n/.test(raw.slice(0, raw.indexOf('\n') + 1)) ? '\r\n' : '\n'
  const { yaml, body, open } = split(raw)
  const broken: Note = { data: {}, body, raw, eol, error: BROKEN }
  if (open) return broken
  let doc, js
  try {
    doc = parseDocument(yaml)
    keepMoneyText(doc)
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

// CONSTITUTION 12 (T-100): a body typed on the screen comes back with bare `\n`. Each line the save did not change keeps
// its own ending; a changed line takes the ending of the old line in its place (same number of changed lines); an added
// line takes the ending of the line before it, the first line the file's own one. Lines are matched as an unchanged start
// and end; a line ending in `\r\n` or none stays as given.
function bodyEnds(old: Note | null, body: string): string {
  if (!old || body === old.body || !old.raw.includes('\r\n')) return body
  const lines = (s: string) => s.match(/[^\n]*\n|[^\n]+$/g) ?? []
  const a = lines(old.body), b = lines(body), text = (l: string) => l.replace(/\r?\n$/, '')
  const end = (l: string | undefined) => (l?.endsWith('\r\n') ? '\r\n' : l?.endsWith('\n') ? '\n' : undefined)
  let p = 0, s = 0
  while (p < a.length && p < b.length && text(a[p]) === text(b[p])) p++
  while (s < a.length - p && s < b.length - p && text(a[a.length - 1 - s]) === text(b[b.length - 1 - s])) s++
  const same = a.length - p - s === b.length - p - s
  const was = (i: number) => (i < p ? a[i] : i >= b.length - s ? a[a.length - (b.length - i)] : same ? a[i] : undefined)
  let prev: string = old.eol
  return b.map((l, i) => {
    if (l.endsWith('\n') && !l.endsWith('\r\n')) l = l.slice(0, -1) + (end(was(i)) ?? prev)
    prev = end(l) ?? prev
    return l
  }).join('')
}

export function serializeNote(old: Note | null, data: Record<string, unknown>, body: string): string {
  if (old?.error) throw new Error(old.error)
  body = bodyEnds(old, body)
  if (old && body === old.body && same(data, old.data)) return old.raw
  const eol = old?.eol ?? '\n'
  const prev = old ? split(old.raw) : null
  const bom = prev?.bom ?? ''
  if (!Object.keys(data).length && !prev?.has) return bom + body
  // T-98: the data did not change, so the old top part stays byte for byte (an empty `---` `---`, only comments, JSON, `|+`).
  if (prev?.has && same(data, old!.data)) {
    const text = prev.front + (body && !prev.front.endsWith('\n') ? eol : '') + body
    if (writeGuard(old, data, body, text)) return text
  }
  const print = (y: string) => `${bom}---${eol}${y.replace(/\r?\n/g, eol)}---${eol}${body}`
  // T-96: the old file's own lines for everything the save did not change (untouched keys, untouched list items,
  // comment and blank lines, the `---` lines); the YAML library's text only for what changed. Null when it cannot.
  const keep = (y: string) => {
    if (!prev?.has) return null
    const kept = keepOld(prev.yaml + prev.sep, y, prev.sep || eol)
    if (kept === null) return null
    let close = prev.front.slice(prev.head.length + prev.yaml.length + prev.sep.length)
    if (body && !close.endsWith('\n')) close += eol
    return prev.head + kept + close + body
  }
  const load = () => (prev?.has ? parseDocument(prev.yaml, { customTags: keepNumbers }) : new Document({}))
  // Edit the old document in place so untouched keys keep their text, comments and order. Null if the write guard refuses the text.
  const edit = (doc: Document) => {
    if (!isMap(doc.contents)) doc.contents = doc.createNode({}) as any
    // An anchor whose only alias was replaced by a copy stays: its line is untouched, so it keeps its text (T-94 guard (a)).
    setKeys(doc, doc.contents as YAMLMap, old?.data ?? {}, data, !!old)
    const y = doc.toString({ lineWidth: 0, flowCollectionPadding: false })
    for (const text of [keep(y), print(y)]) if (text !== null && writeGuard(old, data, body, text)) return text
    return null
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
  // The note is fine; it just cannot be saved without changing parts the pastor did not touch (T-96 must-fix 2).
  throw new Error('note_unsafe')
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

// --- T-96: keep the old file's own lines for every part a save did not change ---

type Side = { doc: Document; lines: string[]; at: (o: number) => number }
// One item of a block map or list: its own lines are `line` up to `end`; the comment and blank lines before it
// (starting at `gap`) are kept apart, so they stay when the item is changed or deleted.
type Item = { name: string; pair: any; node: unknown; gap: number; line: number; end: number }

function side(yaml: string): Side | null {
  const doc = parseDocument(yaml)
  if (doc.errors.length || !isMap(doc.contents) || doc.contents.flow) return null
  const starts = [0]
  for (let i = 0; i < yaml.length; i++) if (yaml[i] === '\n') starts.push(i + 1)
  const at = (o: number) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= o) lo = m; else hi = m - 1 } return lo }
  return { doc, lines: yaml.split(/(?<=\n)/), at }
}

function itemsOf(s: Side, list: unknown[], pairs: boolean, from: number): Item[] | null {
  const r = (x: unknown) => (isNode(x) && x.range ? x.range : null)
  const out: Item[] = []
  for (const it of list as any[]) {
    const a = pairs ? r(it?.key) ?? r(it?.value) : r(it), b = pairs ? r(it?.value) ?? r(it?.key) : r(it)
    if (!a || !b) return null
    const line = s.at(a[0]), end = s.at(Math.max(b[1] - 1, a[0])) + 1
    if (line < from) return null // two items on one line: not a block layout
    out.push({ name: pairs ? nameOf(s.doc, it) : '', pair: it, node: pairs ? it.value : it, gap: from, line, end })
    from = end
  }
  return out
}

const valueOf = (s: Side, n: unknown) => (isNode(n) ? (n as any).toJS(s.doc) : n ?? null)
const endingOf = (l: string | undefined, d: string) => (l?.endsWith('\r\n') ? '\r\n' : l?.endsWith('\n') ? '\n' : d)
const indentOf = (l: string) => l.length - l.trimStart().length

// The library's lines for a changed or new item, moved to the old items' indent and given the old line ending.
function printed(lines: string[], shift: number, eol: string): string[] | null {
  const out: string[] = []
  for (const l of lines) {
    let c = l.replace(/\r?\n$/, '')
    if (c.trim() && shift > 0) c = ' '.repeat(shift) + c
    else if (c.trim() && shift < 0) { if (indentOf(c) < -shift) return null; c = c.slice(-shift) }
    out.push(c + eol)
  }
  return out
}

// A changed item: its old lines when its value is the same, else its changed parts only (a block map or list in both
// texts), else the library's lines.
function ownLines(o: Side, n: Side, x: Item, y: Item, shift: number): string[] | null {
  if (same(valueOf(o, x.node), valueOf(n, y.node))) return o.lines.slice(x.line, x.end)
  return inner(o, n, x, y) ?? printed(n.lines.slice(y.line, y.end), shift, endingOf(o.lines[x.line], '\n'))
}

function inner(o: Side, n: Side, x: Item, y: Item): string[] | null {
  const ov = x.node as any, nv = y.node as any
  const kind = isMap(ov) && isMap(nv) ? 'map' : isSeq(ov) && isSeq(nv) ? 'seq' : null
  if (!kind || ov.flow || nv.flow || !ov.items.length || !nv.items.length || !isNode(x.pair.key) || !isNode(y.pair.key)) return null
  // Only a value that starts on the line after a one-line key.
  if (o.at(x.pair.key.range![1]) !== x.line || n.at(y.pair.key.range![1]) !== y.line) return null
  const oi = itemsOf(o, ov.items, kind === 'map', x.line + 1), ni = itemsOf(n, nv.items, kind === 'map', y.line + 1)
  if (!oi || !ni || oi[oi.length - 1].end > x.end || ni[ni.length - 1].end > y.end) return null
  const shift = indentOf(o.lines[oi[0].line]) - indentOf(n.lines[ni[0].line]), eol = endingOf(o.lines[x.line], '\n')
  const mid = kind === 'map' ? mapLines(o, n, oi, ni, shift, eol) : seqLines(o, n, oi, ni, shift, eol)
  return mid && [o.lines[x.line], ...mid, ...o.lines.slice(oi[oi.length - 1].end, x.end)]
}

// Keys keep their order (the old ones minus the deleted ones, then the new ones); each old gap stays in its place.
function mapLines(o: Side, n: Side, oi: Item[], ni: Item[], shift: number, eol: string): string[] | null {
  const fresh = ni.filter(y => !oi.some(x => x.name === y.name))
  const order = [...oi.filter(x => ni.some(y => y.name === x.name)), ...fresh].map(x => x.name)
  if (JSON.stringify(ni.map(y => y.name)) !== JSON.stringify(order)) return null
  const out: string[] = []
  for (const x of oi) {
    out.push(...o.lines.slice(x.gap, x.line))
    const y = ni.find(y => y.name === x.name)
    if (!y) continue
    const l = ownLines(o, n, x, y, shift)
    if (!l) return null
    out.push(...l)
  }
  for (const y of fresh) { const l = printed(n.lines.slice(y.line, y.end), shift, eol); if (!l) return null; out.push(...l) }
  return out
}

// A list: an item equal to an old one keeps that item's lines; other items are the library's. Gaps stay by place.
function seqLines(o: Side, n: Side, oi: Item[], ni: Item[], shift: number, eol: string): string[] | null {
  const used = new Set<number>(), out: string[] = []
  for (let k = 0; k < Math.max(oi.length, ni.length); k++) {
    if (k < oi.length) out.push(...o.lines.slice(oi[k].gap, oi[k].line))
    if (k >= ni.length) continue
    const y = ni[k], v = valueOf(n, y.node)
    const j = oi.findIndex((x, i) => !used.has(i) && same(valueOf(o, x.node), v))
    if (j >= 0) { used.add(j); out.push(...o.lines.slice(oi[j].line, oi[j].end)); continue }
    const l = printed(n.lines.slice(y.line, y.end), shift, eol)
    if (!l) return null
    out.push(...l)
  }
  return out
}

/** The new YAML built from the old one's own lines wherever nothing changed (whole lines in, whole lines out); null when it cannot. */
function keepOld(oldYaml: string, newYaml: string, eol: string): string | null {
  try {
    const o = side(oldYaml), n = side(newYaml)
    if (!o || !n) return null
    const oi = itemsOf(o, (o.doc.contents as YAMLMap).items as unknown[], true, 0), ni = itemsOf(n, (n.doc.contents as YAMLMap).items as unknown[], true, 0)
    if (!oi || !ni || !oi.length) return null
    const mid = mapLines(o, n, oi, ni, 0, eol)
    return mid && [...mid, ...o.lines.slice(oi[oi.length - 1].end)].join('')
  } catch { return null }
}

// The guard's view of a top part (`yaml + sep`, whole lines): each top-level key's own lines, and every other line
// (comments, blank lines) in order. A flow `{...}` top part has no own lines per key, so each key gets the whole text.
function keyLines(yaml: string): { keys: { name: string; text: string }[]; gaps: string } {
  const s = side(yaml), items = s && itemsOf(s, (s.doc.contents as YAMLMap).items as unknown[], true, 0)
  if (!s || !items) {
    const doc = parseDocument(yaml)
    return { keys: isMap(doc.contents) ? doc.contents.items.map(p => ({ name: nameOf(doc, p as Pair), text: yaml })) : [], gaps: '' }
  }
  const gaps = items.map(x => s.lines.slice(x.gap, x.line).join('')).join('') + s.lines.slice(items.length ? items[items.length - 1].end : 0).join('')
  return { keys: items.map(x => ({ name: x.name, text: s.lines.slice(x.line, x.end).join('') })), gaps }
}

/**
 * The write guard (T-94, made exact in T-96): the last check on a note's new text before it is written. False means "do not write".
 * (a) every key whose value did not change keeps its own lines byte for byte, line endings included (quotes, leading 0s,
 * comments, anchors, aliases), and every comment and blank line outside the keys stays, in order; (b) the keys and
 * their order are exactly the old ones minus the deleted ones, then the new ones, with no stray or doubled key; (c) the
 * text reads back as exactly the saved data; (d) the body is the one asked for, the BOM is the old file's, and the top
 * part keeps the old line ending (LF or CRLF; a file that mixes both may keep either).
 */
export function writeGuard(old: Note | null, data: Record<string, unknown>, body: string, text: string): boolean {
  const want = plain(data) as Record<string, unknown>, back = parseNote(text)
  if (back.error || back.body !== body || !same(back.data, want)) return false
  const now = split(text), was = old ? split(old.raw) : null
  if (now.bom !== (was?.bom ?? '')) return false
  const front = text.slice(0, text.length - now.body.length), oldFront = was?.front ?? ''
  const mixed = oldFront.includes('\r\n') && /(^|[^\r])\n/.test(oldFront)
  if (!mixed && ((old?.eol ?? '\n') === '\n' ? front.includes('\r') : /(^|[^\r])\n/.test(front))) return false
  const empty = { keys: [], gaps: '' }
  const a = was?.has ? keyLines(was.yaml + was.sep) : empty, b = now.has ? keyLines(now.yaml + now.sep) : empty
  const names = [...a.keys.map(x => x.name).filter(k => k in want), ...Object.keys(want).filter(k => !a.keys.some(x => x.name === k))]
  if (JSON.stringify(b.keys.map(x => x.name)) !== JSON.stringify(names)) return false
  if (was?.has && now.has && a.gaps !== b.gaps) return false
  const lines = (l: typeof a, k: string) => JSON.stringify(l.keys.filter(x => x.name === k).map(x => x.text))
  return a.keys.every(x => !(x.name in want) || !same(old!.data[x.name], want[x.name]) || lines(a, x.name) === lines(b, x.name))
}
