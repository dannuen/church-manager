import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { VaultStore } from '../../src/main/vault'
import { writeNote, renameNote } from '../../src/main/writer'

const out: string[] = []
const say = (ok: boolean | null, s: string) => { const l = `${ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'} ${s}`; out.push(l); console.log(l) }
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex')
async function lock(abs: string): Promise<() => Promise<void>> {
  const ps = spawn('powershell.exe', ['-NoProfile', '-Command', "$f=[IO.File]::Open($env:CM_LOCK,'Open','Read','None'); 'locked'; [Console]::In.ReadLine() | Out-Null; $f.Close()"], { env: { ...process.env, CM_LOCK: abs }, stdio: ['pipe', 'pipe', 'inherit'] })
  await new Promise<void>((ok, bad) => { ps.stdout.on('data', d => { if (String(d).includes('locked')) ok() }); ps.on('exit', () => bad(new Error('lock failed'))) })
  return () => new Promise<void>(ok => { ps.on('exit', () => ok()); ps.stdin.write('\n'); ps.stdin.end() })
}
const err = async (p: Promise<any>) => p.then(() => 'no error', (e: any) => e.message + (e.notes ? ' ' + JSON.stringify(e.notes) : ''))

async function main() {
  const top = await mkdtemp(join(tmpdir(), 'cm-t24-'))
  const V = join(top, 'Vault')
  await mkdir(join(V, 'Người'), { recursive: true }); await mkdir(join(V, '_log'), { recursive: true })
  const files: Record<string, string> = {
    'Người/An.md': '---\r\ntên: An\r\nghi_chú: "x"\r\n---\r\nThân bài CRLF\r\n',
    'Người/Bình.md': '---\nbạn: "[[An]]"\n---\nGặp [[An]] và [[An|anh An]] hôm nay.\n',
    'Người/Chi.md': '---\ntên: Chi\n---\nKhông liên kết.\n',
    'Người/Hỏng.md': '---\ntên: [oops\n---\nGiữ nguyên [[An]]\n',
    'Người/Khoá.md': '---\ntên: Khoá\n---\nLink [[An]]\n',
    'Người/BinhNgoai.md': 'Ngoài [[An]]\n',
  }
  for (const [k, v] of Object.entries(files)) await writeFile(join(V, k), v)
  const st = new VaultStore(V); await st.load()
  const snap = async (rels: string[]) => Object.fromEntries(await Promise.all(rels.map(async r => [r, sha(await readFile(join(V, r)))])))
  try {
    const hBefore = await snap(['Người/Hỏng.md'])
    say(true, 'broken note loaded with error: ' + st.get('Người/Hỏng.md')?.note?.error)
    say(await err(writeNote(st, 'Người/Hỏng.md', { a: 1 }, 'x', 'l')) === 'note_has_error', 'broken note write refused note_has_error')
    say((await snap(['Người/Hỏng.md']))['Người/Hỏng.md'] === hBefore['Người/Hỏng.md'], 'broken note bytes identical')
    const others = ['Người/Bình.md', 'Người/Chi.md', 'Người/Hỏng.md', 'Người/Khoá.md', 'Người/BinhNgoai.md']
    const b0 = await snap(others)
    const an = st.get('Người/An.md')!.note!
    const r = await writeNote(st, 'Người/An.md', { ...an.data, ghi_chú: 'mới' }, an.body, 'Sửa An')
    say(r === 'written', 'writeNote returned ' + r)
    const anRaw = await readFile(join(V, 'Người/An.md'), 'utf8')
    say(anRaw.includes('mới') && !/[^\r]\n/.test(anRaw), 'An edited and CRLF kept: ' + JSON.stringify(anRaw))
    say(JSON.stringify(b0) === JSON.stringify(await snap(others)), 'unchanged files byte-for-byte')
    say(await writeNote(st, 'Người/An.md', { ...an.data, ghi_chú: 'mới' }, an.body, 'x') === 'unchanged', 'same content again -> unchanged')
    say(true, 'log: ' + JSON.stringify(await readFile(join(V, '_log', readdirSync(join(V, '_log'))[0]), 'utf8')))
    // outside edit
    await writeFile(join(V, 'Người/Chi.md'), '---\ntên: Chi\n---\nSửa ngoài.\n')
    const ch = await snap(['Người/Chi.md'])
    say(await err(writeNote(st, 'Người/Chi.md', { tên: 'Chi2' }, 'z', 'l')) === 'note_changed', 'outside edit -> note_changed')
    say((await snap(['Người/Chi.md']))['Người/Chi.md'] === ch['Người/Chi.md'], 'outside-edited file untouched')
    say(await writeNote(st, 'Người/Chi.md', { tên: 'Chi2' }, 'z', 'l') === 'written', 'retry after reread succeeds')
    // bad names
    for (const n of ['Người/a[b.md', 'Người/a#b.md', 'Người/a|b.md', 'Người/a^b.md', 'Người/.md', 'Người/a.txt', 'Người\\a.md', '../x.md', '.git/x.md', '_app/x.md', 'Người/./x.md', '.GIT./x.md']) {
      const e = await err(writeNote(st, n, {}, '', 'l'))
      say(['bad_name', 'bad_path'].includes(e), `bad name refused: ${n} -> ${e}`)
    }
    say(['bad_name', 'bad_path'].includes(await err(renameNote(st, 'Người/Chi.md', 'Người/x]y.md'))), 'rename to bad name refused')
    // rename
    const rr = await renameNote(st, 'Người/An.md', 'Người/Anh.md')
    say(true, 'rename changed: ' + JSON.stringify(rr))
  } catch (e) { say(false, 'probe crash ' + e) }
  try {
    const bin = await readFile(join(V, 'Người/Bình.md'), 'utf8')
    say(bin.includes('[[Anh]]') && bin.includes('[[Anh|anh An]]') && !bin.includes('[[An]]'), 'links rewritten: ' + JSON.stringify(bin))
    say(true, 'Hỏng.md after rename: ' + JSON.stringify(await readFile(join(V, 'Người/Hỏng.md'), 'utf8')))
    say(true, 'log after rename: ' + JSON.stringify(await readFile(join(V, '_log', readdirSync(join(V, '_log'))[0]), 'utf8')))
  } catch (e) { say(false, 'post-check crash ' + e) }
  await rm(top, { recursive: true, force: true })

  // locked linking note
  const top2 = await mkdtemp(join(tmpdir(), 'cm-t24b-')); const V2 = join(top2, 'Vault')
  await mkdir(join(V2, 'Người'), { recursive: true })
  await writeFile(join(V2, 'Người/An.md'), '---\ntên: An\n---\nx\n')
  await writeFile(join(V2, 'Người/Linker.md'), 'Xem [[An]]\n')
  const s2 = new VaultStore(V2); await s2.load()
  const unlock = await lock(join(V2, 'Người/Linker.md'))
  const e1 = await err(renameNote(s2, 'Người/An.md', 'Người/Anh.md'))
  say(e1.startsWith('note_locked') || e1.startsWith('links_not_fixed'), 'locked linking note -> ' + e1)
  say(true, 'An.md still at old name after refusal: ' + (await readFile(join(V2, 'Người/An.md'), 'utf8').then(() => 'yes', () => 'no (moved)')))
  await unlock()
  const e2 = await err(renameNote(s2, 'Người/An.md', 'Người/Anh.md'))
  say(true, 'after unlock, same rename -> ' + e2)
  const lk = await readFile(join(V2, 'Người/Linker.md'), 'utf8')
  say(lk.includes('[[Anh]]'), 'Linker fixed after unlock: ' + JSON.stringify(lk))
  // locked AFTER check not testable; second scenario: broken linking note
  await rm(top2, { recursive: true, force: true })
  const top3 = await mkdtemp(join(tmpdir(), 'cm-t24c-')); const V3 = join(top3, 'Vault')
  await mkdir(join(V3, 'Người'), { recursive: true })
  await writeFile(join(V3, 'Người/An.md'), 'x\n')
  await writeFile(join(V3, 'Người/Broken.md'), '---\n[bad\n---\nXem [[An]]\n')
  const s3 = new VaultStore(V3); await s3.load()
  const e3 = await err(renameNote(s3, 'Người/An.md', 'Người/Anh.md'))
  say(e3.startsWith('links_not_fixed'), 'broken linking note -> ' + e3)
  say(true, 'Broken.md bytes: ' + JSON.stringify(await readFile(join(V3, 'Người/Broken.md'), 'utf8')))
  say(true, 'log: ' + JSON.stringify(await readFile(join(V3, '_log', readdirSync(join(V3, '_log'))[0]), 'utf8')))
  await rm(top3, { recursive: true, force: true })
  await writeFile('F:/Church Manager App/evidence/T-24/probe-output.txt', out.join('\n'))
}
main().catch(e => { console.error('CRASH', e); process.exit(1) })
