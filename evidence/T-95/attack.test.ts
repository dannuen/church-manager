// T-95 Reviewer (second run): the findings as tests. Each test states what a SAFE app does; a failing test is the proof.
// Fake data only, temp folders outside OneDrive. Run:
//   npx vitest run --config evidence/T-95/vitest.config.ts evidence/T-95/attack.test.ts --silent=false --reporter=verbose
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { boxText, boxValue, type BoxKind } from '../../src/core/people'
import { parseNote, serializeNote, writeGuard } from '../../src/core/note'
import { makeFakeChurch } from '../../scripts/fake-church'

const save = (raw: string, f: (d: any, b: string) => [any, string]) => {
  const n = parseNote(raw); if (n.error) throw new Error('BROKEN FIXTURE')
  const [d, b] = f(n.data, n.body)
  try { return serializeNote(n, d, b) } catch (e: any) { return `REFUSED: ${e.message}` }
}
const clean = (s: string) => s.normalize('NFC').split('\n').map(l => l.trim()).join('\n').trim()
function formSave(raw: string, k: string, kind: BoxKind, edit: (box: string) => string): string {
  const n = parseNote(raw), box = boxText(n.data[k], kind), typed = clean(edit(box))
  const out: Record<string, unknown> = { ...n.data }
  if (typed !== clean(box)) out[k] = boxValue(n.data[k], kind, typed)
  try { return serializeNote(n, out, n.body) } catch (e: any) { return `REFUSED: ${e.message}` }
}
const set = (k: string, v: unknown) => (d: any, b: string): [any, string] => [{ ...d, [k]: v }, b]
const drop = (k: string) => (d: any, b: string): [any, string] => { const { [k]: _, ...r } = d; return [r, b] }

describe('F: false refusal of an ordinary save (the file is good YAML, the page shows no warning)', () => {
  // Each: the pastor changes Tên gọi only. Safe: saved, and only that line changes.
  const files: [string, string][] = [
    ['F1 a Templater slot left empty as "ngay_sinh: " (colon + one space)', '---\nho_ten: A\nten_goi: An\nngay_sinh: \n---\nThân.\n'],
    ['F2 a line that ends with two spaces', '---\nho_ten: A\nten_goi: An\ndia_chi: 12 Lê Lợi  \n---\nThân.\n'],
    ['F3 a tags list not indented under its key (PyYAML, Pandoc, many plugins)', '---\nho_ten: A\nten_goi: An\ntags:\n- nguoi\n- tin-huu\n---\nThân.\n'],
    ['F4 tags: [a,b] with no space after the comma', '---\nho_ten: A\nten_goi: An\ntags: [nguoi,tin-huu]\n---\nThân.\n'],
    ['F5 a folded text (>)', '---\nho_ten: A\nten_goi: An\nghi_chu: >\n  Anh An đến nhóm từ năm 2015,\n  hiện ở quận 1.\n---\nThân.\n'],
    ['F6 a long value an editor wrapped onto a second line', '---\nho_ten: A\nten_goi: An\nghi_chu: Anh An đến nhóm từ năm 2015, hiện ở quận 1, làm thợ mộc, có ba con\n  và đang học lớp giáo lý tối thứ Tư.\n---\nThân.\n'],
  ]
  for (const [name, raw] of files) {
    test(`${name}: change Tên gọi`, () => expect(save(raw, set('ten_goi', 'Hai'))).toBe(raw.replace('ten_goi: An', 'ten_goi: Hai')))
    test(`${name}: change ONLY the body (the top part is not touched at all)`, () => expect(save(raw, (d, b) => [d, b + 'Thêm.\n'])).toBe(raw + 'Thêm.\n'))
  }
  test('F7 clear Tên gọi when a comment of the list above sits before it', () => {
    const raw = '---\nho_ten: A\ncon:\n  - "[[B]]"\n  # con nuôi: [[C]]\nten_goi: An\n---\n'
    expect(save(raw, drop('ten_goi'))).toBe(raw.replace('ten_goi: An\n', ''))
  })
})

describe('D: damage to bytes the pastor did not touch, saved with no refusal', () => {
  test('D1 clear a field: the comment line above it is NOT deleted', () => {
    const raw = '---\nho_ten: A\n\n# --- liên lạc ---\ndia_chi: 12 Lê Lợi\nten_goi: An\n---\n'
    expect(save(raw, drop('dia_chi'))).toContain('# --- liên lạc ---')
  })
  test('D2 clear the first field: the header comment is NOT deleted', () => {
    const raw = '---\n# HỒ SƠ - đừng xoá dòng này\nten_goi: An\nho_ten: A\n---\n'
    expect(save(raw, drop('ten_goi'))).toContain('# HỒ SƠ')
  })
  test('D3 a CRLF file with one LF line: the untouched LF line keeps its ending', () => {
    const raw = '---\r\nho_ten: A\r\nten_goi: An\ndia_chi: 12 Lê Lợi\r\n---\r\nThân.\r\n'
    expect(save(raw, set('ho_ten', 'B'))).toBe(raw.replace('ho_ten: A', 'ho_ten: B'))
  })
  test('D4 first line LF, the rest CRLF: untouched lines keep CRLF', () => {
    const raw = '---\nho_ten: A\r\nten_goi: An\r\ndia_chi: 12 Lê Lợi\r\n---\r\nThân.\r\n'
    expect(save(raw, set('ten_goi', 'Hai'))).toBe(raw.replace('ten_goi: An', 'ten_goi: Hai'))
  })
  test('D5 first line CRLF, the rest LF: untouched lines keep LF', () => {
    const raw = '---\r\nho_ten: A\nten_goi: An\ndia_chi: 12 Lê Lợi\n---\nThân.\n'
    expect(save(raw, set('ten_goi', 'Hai'))).toBe(raw.replace('ten_goi: An', 'ten_goi: Hai'))
  })
  test('D6 add a phone to a list not indented under its key: the old phone lines are unchanged', () => {
    const raw = '---\nho_ten: A\ndien_thoai:\n- nhan: Nhà\n  so: "0901234567"\n---\n'
    const out = formSave(raw, 'dien_thoai', 'phones', b => b + '\nMới: 0999 888 777')
    expect(out).toContain('\n- nhan: Nhà\n  so: "0901234567"\n')
  })
  test('D7 change one phone: another phone of the same list keeps its own text (lined-up values, a far comment)', () => {
    const raw = '---\nho_ten: A\ndien_thoai:\n  - nhan:   Nhà\n    so:     "0901 111 111"      # bàn\n  - nhan: Di động\n    so: "0902 222 222"\n---\n'
    const out = formSave(raw, 'dien_thoai', 'phones', b => b.replace('Di động', 'Zalo'))
    expect(out).toBe(raw.replace('nhan: Di động', 'nhan: Zalo'))
  })
  test('D8 replace a phone line by a new one: the deleted phone\'s comments do not land on the new phone', () => {
    const raw = '---\nho_ten: A\ndien_thoai:\n  - nhan: Di động # số cũ, đừng gọi\n    so: "0901 111 111" # của mẹ\n    ghi: mẹ\n  - nhan: Nhà\n    so: "0282 222 222"\n---\n'
    const out = formSave(raw, 'dien_thoai', 'phones', b => 'Cô Tư: 0933 333 333\n' + b.split('\n')[1])
    expect(out).not.toContain('ghi: mẹ') // the hidden key is gone, as the brief asks
    expect(out).not.toContain('# số cũ, đừng gọi')
    expect(out).not.toContain('# của mẹ')
  })
  test('D11 through the form: empty the Điện thoại box; the comment line above the key is NOT deleted', () => {
    const raw = '---\nho_ten: A\n# --- liên lạc (đừng xoá) ---\ndien_thoai:\n  - nhan: Nhà\n    so: "0901234567"\ndia_chi: 12 Lê Lợi\n---\n'
    const out = formSave(raw, 'dien_thoai', 'phones', () => '')
    console.log('D11 after:\n' + out)
    expect(out).toContain('# --- liên lạc (đừng xoá) ---')
  })
  test('D9 three blank lines between two keys stay three', () => {
    const raw = '---\nho_ten: A\n\n\n\nten_goi: An\ndia_chi: x\n---\n'
    expect(save(raw, set('dia_chi', 'y'))).toBe(raw.replace('dia_chi: x', 'dia_chi: y'))
  })
  test('D10 spaces after the opening --- stay', () => {
    const raw = '---  \nho_ten: A\nten_goi: An\n---\nThân.\n'
    expect(save(raw, set('ten_goi', 'Hai'))).toBe(raw.replace('ten_goi: An', 'ten_goi: Hai'))
  })
})

describe('G: the guard itself, given a hand-damaged text (true = "write it")', () => {
  const g = (oldRaw: string, f: (d: any) => any, text: string) => { const o = parseNote(oldRaw); return writeGuard(o, f(o.data), o.body, text) }
  test('G1 an untouched ITEM inside a changed list lost its comment and its quotes: must be refused', () => {
    const old = '---\nho_ten: A\nds:\n  - a: "x" # quan trọng\n  - doi: cũ\n---\n'
    expect(g(old, d => ({ ...d, ds: [{ a: 'x' }, { doi: 'mới' }] }), '---\nho_ten: A\nds:\n  - a: x\n  - doi: mới\n---\n')).toBe(false)
  })
  test('G2 a comment line between an untouched key and a changed key was deleted: must be refused', () => {
    const old = '---\na: 1\n# quan trọng\nb: 2\n---\n'
    expect(g(old, d => ({ ...d, b: 3 }), '---\na: 1\nb: 3\n---\n')).toBe(false)
  })
  test('G3 every untouched line of a CRLF file with one LF line had its ending changed: must be refused', () => {
    const old = '---\nho_ten: A\r\nten_goi: An\r\n---\r\n'
    expect(g(old, d => ({ ...d, ten_goi: 'Hai' }), '---\nho_ten: A\nten_goi: Hai\n---\n')).toBe(false)
  })
  test('G4 blank lines between untouched keys were removed: must be refused', () => {
    const old = '---\na: 1\n\n\nb: 2\nc: 3\n---\n'
    expect(g(old, d => ({ ...d, c: 4 }), '---\na: 1\nb: 2\nc: 4\n---\n')).toBe(false)
  })
  test('G5 control: an untouched top-level key lost its quotes: refused', () => {
    const old = '---\na: "1"\nb: 2\n---\n'
    expect(g(old, d => ({ ...d, b: 3 }), '---\na: \'1\'\nb: 3\n---\n')).toBe(false)
  })
})

describe('S: the 1,000-person fake church, as made, as CRLF, as NFD: ordinary saves are never refused and change only their own lines', () => {
  test('S1 sweep', async () => {
    const top = await mkdtemp(join(tmpdir(), 'cm-t95-'))
    const bad: string[] = []
    let files = 0, saves = 0, refused = 0
    try {
      const dir = join(await makeFakeChurch(top, { people: 1000 }), 'Vault')
      const all: string[] = []
      const walk = async (d: string) => { for (const e of await readdir(d, { withFileTypes: true })) { if (e.name === '_log' || e.name === '_app') continue; const p = join(d, e.name); if (e.isDirectory()) await walk(p); else if (p.endsWith('.md')) all.push(p) } }
      await walk(dir)
      for (const p of all) {
        const made = await readFile(p, 'utf8')
        for (const [vn, raw] of [['LF', made], ['CRLF', made.replace(/\r?\n/g, '\r\n')], ['NFD', made.normalize('NFD')], ['CRLF+NFD', made.normalize('NFD').replace(/\r?\n/g, '\r\n')]] as const) {
          const n = parseNote(raw); if (n.error) { bad.push(`${vn} ${p}: reads as broken`); continue }
          files++
          const eol = vn.startsWith('CRLF') ? '\r\n' : '\n'
          const front = raw.slice(0, raw.length - n.body.length)
          const check = (name: string, d: any, b: string, ok: (out: string) => boolean) => {
            saves++
            let out: string
            try { out = serializeNote(n, d, b) } catch { refused++; if (bad.length < 20) bad.push(`${vn} ${name} REFUSED ${p}`); return }
            if (!ok(out) && bad.length < 20) bad.push(`${vn} ${name} WRONG BYTES ${p}\n${JSON.stringify(raw)}\n${JSON.stringify(out)}`)
          }
          const hasFront = front.length > 0
          // add a key: exactly one new line before the closing ---
          if (hasFront) check('add a key', { ...n.data, t95_moi: 'x' }, n.body, out => out === front.slice(0, front.length - `---${eol}`.length) + `t95_moi: x${eol}---${eol}` + n.body)
          // change the body only
          check('body only', n.data, n.body + 'Thêm.' + eol, out => out === raw + 'Thêm.' + eol)
          // change one text field: same number of lines, exactly one differs
          const k = Object.keys(n.data).find(k => typeof n.data[k] === 'string')
          if (k) check('change a text field', { ...n.data, [k]: 'T95 đổi' }, n.body, out => { const a = raw.split(eol), b = out.split(eol); return a.length === b.length && a.filter((l, i) => l !== b[i]).length === 1 })
          // rename a status everywhere it is used: same number of lines, every changed line holds the new name
          const js = JSON.stringify(n.data)
          if (js.includes('"Tín hữu"')) check('rename a status', JSON.parse(js.replaceAll('"Tín hữu"', '"Tín hữu chính thức"')), n.body, out => { const a = raw.split(eol), b = out.split(eol); return a.length === b.length && a.every((l, i) => l === b[i] || b[i].includes('Tín hữu chính thức')) })
          // delete the last key: only lines are removed, none is added or changed
          const last = Object.keys(n.data).at(-1)
          if (last && Object.keys(n.data).length > 1) check('delete the last key', Object.fromEntries(Object.entries(n.data).filter(([x]) => x !== last)), n.body, out => { const a = raw.split(eol), b = out.split(eol); let i = 0; for (const l of a) if (l === b[i]) i++; return i === b.length && b.length < a.length })
        }
      }
    } finally { await rm(top, { recursive: true, force: true }) }
    console.log(`S1 file variants=${files} saves=${saves} refused=${refused} problems=${bad.length}\n${bad.join('\n')}`)
    expect(bad).toEqual([])
  }, 300_000)
})
