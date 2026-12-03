// T-171 check 11, stricter than git status (git's autocrlf can hide a line-ending-only rewrite):
// SHA-256 and mtime of every file in the church (outside .git) before opening and after closing the app.
// Uses the church evidence/T-171/open-close.mjs made and committed. Args: project, root, built main.
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
const [proj, root, main] = process.argv.slice(2)
const { _electron } = createRequire(join(proj, 'package.json'))('@playwright/test')
const hub = join(root, 'Hub'), userData = join(root, 'userData')
const pkg = JSON.parse(readFileSync(join(hub, '_app', 'churches.json'), 'utf8'))[0].dir
function snap(dir, out = new Map()) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git') continue
    const p = join(dir, e.name)
    if (e.isDirectory()) snap(p, out)
    else out.set(p, createHash('sha256').update(readFileSync(p)).digest('hex') + '|' + statSync(p).mtimeMs)
  }
  return out
}
const before = snap(pkg), hubBefore = snap(hub)
const app = await _electron.launch({ args: [main, `--user-data-dir=${userData}`] })
const win = await app.firstWindow()
await win.locator('.grid').waitFor()
const rail = win.getByRole('navigation', { name: 'Các mục' })
for (const name of ['Người', 'Gia đình', 'Chi phái', 'Ban ngành', 'Ban Chấp sự', 'Danh sách', 'Trang chủ']) {
  await rail.getByRole('button', { name }).click(); await win.waitForTimeout(800)
}
await app.close()
const after = snap(pkg), hubAfter = snap(hub)
const diff = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter(k => a.get(k) !== b.get(k))
const d = diff(before, after), dh = diff(hubBefore, hubAfter).filter(k => !k.startsWith(pkg))
console.log('church files before:', before.size, 'after:', after.size)
console.log('church files changed, added or removed (content or mtime):', JSON.stringify(d))
console.log('Hub files outside the church changed:', JSON.stringify(dh))
console.log('git status:', JSON.stringify(execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: pkg, encoding: 'utf8' })))
console.log(d.length === 0 ? 'RESULT: every church file has the same bytes and the same mtime' : 'RESULT: CHANGED')
process.exitCode = d.length === 0 ? 0 : 1
