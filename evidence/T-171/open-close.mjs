// T-171 (from evidence/T-147/open-close.mjs; the build path is an argument) check 11: open and close the app on a git-committed fake church; the church must stay unchanged.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
const proj = process.argv[2], root = process.argv[3], main = process.argv[4]
const req = createRequire(join(proj, 'package.json'))
const { _electron } = req('@playwright/test')
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8' })
rmSync(root, { recursive: true, force: true })
const hub = join(root, 'Hub'), userData = join(root, 'userData')
mkdirSync(hub, { recursive: true }); mkdirSync(userData)
const out = execFileSync('npx', ['tsx', 'scripts/fake-church.ts', hub, '--people', '1000'], { cwd: proj, encoding: 'utf8', shell: true })
console.log('fake church:', out.trim())
const churches = JSON.parse(readFileSync(join(hub, '_app', 'churches.json'), 'utf8'))
const pkg = churches[0].dir
writeFileSync(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: churches[0].id }))
git(pkg, 'init', '-q'); git(pkg, 'add', '-A')
git(pkg, '-c', 'user.name=fake', '-c', 'user.email=fake@example.invalid', 'commit', '-qm', 'fake church')
console.log('committed:', git(pkg, 'log', '--oneline').trim(), '| files:', git(pkg, 'ls-files').split('\n').filter(Boolean).length)
console.log('status before:', JSON.stringify(git(pkg, 'status', '--porcelain')))
const app = await _electron.launch({ args: [main, `--user-data-dir=${userData}`] })
const win = await app.firstWindow()
await win.locator('.grid').waitFor()
const rail = win.getByRole('navigation', { name: 'Các mục' })
for (const name of ['Người', 'Gia đình', 'Chi phái', 'Ban ngành', 'Ban Chấp sự', 'Danh sách', 'Trang chủ']) {
  await rail.getByRole('button', { name }).click(); await win.waitForTimeout(800)
}
await win.locator('.people-table').waitFor({ state: 'detached' }).catch(() => {})
await app.close()
const after = git(pkg, 'status', '--porcelain', '--untracked-files=all')
console.log('status after:', JSON.stringify(after))
console.log(after === '' ? 'RESULT: clean, the church is unchanged' : 'RESULT: CHANGED')
process.exitCode = after === '' ? 0 : 1
