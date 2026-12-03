// T-93 first look (not the proof; t93.test.ts holds the findings as tests). Fake data in a temp folder.
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VaultStore } from '../../src/main/vault'
import { renameNote } from '../../src/main/writer'
import { parseNote } from '../../src/core/note'

const L = '"[[Lê Thị Mai]]"'
const K: Record<string, string> = {
  'K01 2023 flow': `2023: [${L}, "[[Trần B]]"] # c\n`,
  'K02 0123': `0123: ${L}\n`,
  'K03 1e3': `1e3: ${L}\n`,
  'K04 1.5': `1.5: ${L}\n`,
  'K05 yes+true': `yes: ${L}\ntrue: ${L}\n`,
  'K06 True': `True: ${L}\n`,
  'K06b TRUE+yes+no+false': `TRUE: ${L}\nyes: ${L}\nno: ${L}\nFalse: ${L}\n`,
  'K07 null': `null: ${L}\n`,
  'K08 ~': `~: ${L}\n`,
  'K08b Null NULL': `Null: ${L}\n`,
  'K09 empty key': `: ${L}\nx: 1\n`,
  'K09b ? explicit empty': `? \n: ${L}\n`,
  'K10 "1000" then 1e3': `"1000": ${L}\n1e3: ${L}\n`,
  'K11 1e3 then "1000"': `1e3: ${L}\n"1000": ${L}\n`,
  'K12 2023 then "2023"': `2023: ${L}\n"2023": ${L}\n`,
  'K12b "true" then True': `"true": ${L}\nTrue: ${L}\n`,
  'K12c True then "true"': `True: ${L}\n"true": ${L}\n`,
  'K12d 2023.0 then "2023"': `2023.0: ${L}\n"2023": ${L}\n`,
  'K12e "" then ~': `"": ${L}\n~: ${L}\n`,
  'K12f ~ then ""': `~: ${L}\n"": ${L}\n`,
  'K13 .inf': `.inf: ${L}\n-.inf: ${L}\n.nan: ${L}\n`,
  'K14 -0 0x10 0o17 big': `-0: ${L}\n0x10: ${L}\n0o17: ${L}\n12345678901234567890: ${L}\n1_000: ${L}\n+5: ${L}\n1.50: ${L}\n`,
  'K16 complex key': `? [a, b]\n: ${L}\nx: 1\n`,
  'K17 nested': `ban:\n  2023: ${L}\n  ~: ${L}\n  True: ${L}\n  1.50: ${L}\n`,
  'K19 1 and 1.0': `1: ${L}\n1.0: ${L}\n`,
  'K20 alias value': `a: &x ${L}\nb: *x\nc: &l [${L}, 007]\nd: *l\n`,
  'K20b merge': `goc: &g\n  nguoi: ${L}\n  ma: 007\nban:\n  <<: *g\n  them: 01\n`,
  'K20c alias map': `goc: &g\n  nguoi: ${L}\n  so: 0901234567\nban: *g\nds:\n  - *g\n  - *g\n`,
  'K21 identical': `ds: [${L}, ${L}]\nds2:\n  - ${L}\n  - ${L}\n  - 007\n`,
  'K23 explicit key': `? 2023\n: ${L}\n2024 : ${L}\n!!str 2025: ${L}\n&k 2026: ${L}\n`,
  'K24 link in key': `"[[Lê Thị Mai]]": 1\n`,
  'K25 comment link': `x: 1 # [[Lê Thị Mai]]\ny: ${L}\n`,
  'K26 quoted number keys': `"2023": ${L}\n'2024': ${L}\n`,
  'K27 key date/time': `2023-01-01: ${L}\n12:30: ${L}\n`,
  'K28 number key in flow map': `ban: {2023: ${L}, true: ${L}, ~: ${L}}\n`,
  'K29 list of maps with number keys': `ds:\n  - 2023: ${L}\n    007: x\n  - 2023: ${L}\n`,
}
const logOf = (dir: string) => readFile(join(dir, '_log', `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}.md`), 'utf8').catch(() => '')
for (const [en, eol] of [['LF', '\n'], ['CRLF', '\r\n']] as const) for (const [name, y] of Object.entries(K)) test(`${en} ${name}`, async () => {
  const raw = `---\nho_ten: Lê Thị B # tên\n${y}dien_thoai: 0901234567\n---\nThân bài.\n`.replace(/\n/g, eol)
  const top = await mkdtemp(join(tmpdir(), 'cm-t93-')), dir = join(top, 'Vault')
  try {
    await mkdir(join(dir, 'Người'), { recursive: true })
    await writeFile(join(dir, 'Người/Lê Thị B.md'), raw)
    await writeFile(join(dir, 'Người/Lê Thị Mai.md'), '---\nho_ten: Lê Thị Mai\n---\n')
    const store = new VaultStore(dir); await store.load()
    const n = parseNote(raw)
    let err: any = null
    await renameNote(store, 'Người/Lê Thị Mai.md', 'Người/Lê Thị Mai Anh.md').catch(e => { err = e })
    const after = await readFile(join(dir, 'Người/Lê Thị B.md'), 'utf8')
    const want = raw.replaceAll('[[Lê Thị Mai]]', '[[Lê Thị Mai Anh]]')
    const verdict = after === want ? 'OK in place' : err ? (after === raw ? 'REFUSED, file untouched, said so' : 'ERROR but file changed') : after.includes('[[Lê Thị Mai]]') ? 'FALSE FIXED (dead link left, no warning)' : 'CHANGED OTHER BYTES'
    console.log(`[${en} ${name}] ${verdict}  fixture:${n.error ? 'BROKEN' : 'reads ' + JSON.stringify(Object.keys(n.data))} err:${err?.message ?? '-'} ${JSON.stringify(err?.notes ?? '')}\n${after === want ? '' : 'after:\n' + after.replace(/\r/g, '<CR>') + 'log:\n' + await logOf(dir)}`)
  } finally { await rm(top, { recursive: true, force: true }) }
})
