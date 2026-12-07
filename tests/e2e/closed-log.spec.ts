// GOAL Done check 10 (T-275): the program that started the app is gone, so nothing reads the app's log lines any more.
// A failed refresh must then not end in Electron's box "A JavaScript error occurred in the main process" (EPIPE).
// Run `npm run build` first. Fake data in a temp folder only (CONSTITUTION 13).
import { test, expect, _electron, type ElectronApplication } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rename, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { insideCount } from './inside'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
let root: string, userData: string, vault: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  const hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 5, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

const person = (name: string) => writeFile(join(vault, 'Người', `${name}.md`), `---\nho_ten: ${name}\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2020"\n---\n`)

test('nobody reads the log any more: a failed refresh raises no error, and the next file change still shows', async () => {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  const people = win.locator('.tile[data-module="people"] .big')
  const inside = await insideCount(vault)
  await expect(people).toHaveText(String(inside))

  // Electron's own listener opens the box. Take it away, so a failing run shows nothing on the screen, and keep the errors.
  await app.evaluate(() => {
    const g = globalThis as any
    g.uncaught = []; g.logged = []
    process.removeAllListeners('uncaughtException')
    process.on('uncaughtException', e => g.uncaught.push(String(e)))
    const real = console.error
    console.error = (...a) => { g.logged.push(String(a[0])); real(...a) }
    setTimeout(() => { throw new Error('probe') }, 0)
  })
  const uncaught = () => app!.evaluate(() => (globalThis as any).uncaught as string[])
  const logged = () => app!.evaluate(() => (globalThis as any).logged as string[])
  await expect.poll(uncaught).toEqual(['Error: probe']) // the trap works, and the app hides no other error

  app.process().stdout!.destroy()
  app.process().stderr!.destroy()

  // The vault folder is away for a moment (a sync tool, a USB disk): the refresh fails and writes log lines.
  await person('Đỗ Thị Một')
  await rename(vault, vault + ' away')
  await expect.poll(async () => (await logged()).filter(l => l === 'watch: refresh failed').length).toBeGreaterThan(2) // the first write after the reader is gone can still succeed
  await rename(vault + ' away', vault)
  await app.evaluate(async () => { for (let i = 0; i < 4; i++) { console.log('stdout'); await new Promise(f => setTimeout(f, 50)) } })

  await person('Đỗ Thị Hai')
  await expect(people).toHaveText(String(inside + 2))
  expect(await uncaught()).toEqual(['Error: probe'])
})
