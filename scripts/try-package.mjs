// Opens a packaged app (not the code in out/) and makes a church the way a new user does. Fake data in a temp folder only.
// Usage: node scripts/try-package.mjs <path of the program file>
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron } from '@playwright/test'

const root = await mkdtemp(join(tmpdir(), 'cm-package-'))
const home = join(root, 'home')
const launch = () => _electron.launch({ executablePath: process.argv[2], args: [`--user-data-dir=${join(root, 'userData')}`], env: { ...process.env, CM_E2E_HOME: home } })
let app
try {
  app = await launch()
  assert.equal(await app.evaluate(({ app }) => app.isPackaged), true)
  let win = await app.firstWindow()
  await win.getByLabel('Tên Hội Thánh mới').fill('Thử Nghiệm')
  await win.keyboard.press('Enter')
  await win.locator('.band').getByText('Hội Thánh Thử Nghiệm').waitFor()
  await mkdir('test-results', { recursive: true })
  await win.screenshot({ path: `test-results/package-${process.platform}.png` })
  assert.ok((await readdir(join(home, 'Church Manager'))).map(f => f.normalize('NFC')).includes('Hội Thánh Thử Nghiệm'))
  // Cmd+Q / File > Exit, not the window's X: the app must end, and open the same church next time.
  const ended = new Promise(r => app.process().once('exit', r))
  await app.evaluate(({ app }) => { setTimeout(() => app.quit(), 100) })
  await Promise.race([ended, new Promise((_, no) => setTimeout(() => no(new Error('the app did not quit')), 15_000))])
  app = await launch()
  win = await app.firstWindow()
  await win.locator('.band').getByText('Hội Thánh Thử Nghiệm').waitFor()
  console.log(`packaged app works on ${process.platform} ${process.arch}`)
} finally {
  await app?.close().catch(() => {})
  await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 })
}
