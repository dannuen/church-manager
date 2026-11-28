// T-49 Reviewer test (not app code). Run from the project folder after `npm run build`:
//   npx playwright test -c evidence/T-49/pw.config.ts
// QUICKSTART.md, US1: after the fake church was opened, it says "To make a new church instead:
// 1. On the start screen pick a Hub folder first". This test follows that order. Fake data in os.tmpdir() only.
import { test, expect, _electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

test('after a church was opened once, the start screen (Tạo Hội Thánh mới) can be reached again', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cm-t49-'))
  const hub = join(root, 'Hub'), userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 5, name: 'Thử' })
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Thử', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: null }))
  const launch = () => _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${userData}`] })
  let app = await launch()
  try {
    let win = await app.firstWindow()
    await win.getByRole('button', { name: 'Thử', exact: true }).click()
    await expect(win.locator('.band')).toContainText('Hội Thánh Thử')
    await app.close()

    app = await launch() // second start: the last church opens straight away
    win = await app.firstWindow()
    await expect(win.locator('.band')).toContainText('Hội Thánh Thử')
    await win.getByRole('button', { name: 'Sửa bố cục' }).click()
    console.log('every button on the screen:', JSON.stringify(await win.getByRole('button').allTextContents()))
    // QUICKSTART step: "On the start screen ... click Tạo Hội Thánh mới". Some way to get there must exist.
    const ways = win.getByText(/Tạo Hội Thánh mới|Chọn thư mục Hub|Đổi Hội Thánh|Hội Thánh khác|Trang đầu|Màn hình đầu/)
    expect(await ways.count(), 'a button or link that leads to the start screen').toBeGreaterThan(0)
  } finally {
    await app.close().catch(() => {})
    await rm(root, { recursive: true, force: true }).catch(() => {})
  }
})
