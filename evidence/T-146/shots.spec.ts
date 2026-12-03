// T-146 evidence: the Ban Chấp sự forms on the fake church at 1280 and 1920 wide (T-155 finding 3), and a box check in code.
import { test, expect, _electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

test('forms', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cm-t146-'))
  const hub = join(root, 'Hub'), userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 300, name: 'Tam Dân' })
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  const app = await _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${userData}`] })
  try {
    const win = await app.firstWindow()
    await expect(win.locator('.grid')).toBeVisible()
    await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Ban Chấp sự' }).click()
    const page = win.locator('.page[data-page="bcs"]')
    for (const width of [1280, 1920]) {
      await app.evaluate(({ BrowserWindow }, w) => { const b = BrowserWindow.getAllWindows()[0]; b.unmaximize(); b.setContentSize(w, 1000) }, width)
      await win.waitForTimeout(300)
      await page.getByRole('button', { name: 'Nhiệm kỳ mới' }).click()
      const f = page.getByRole('form', { name: 'Nhiệm kỳ mới' })
      // Each caption sits above its box (no overlap); the checkbox sits left of its text on one line.
      for (const l of ['Từ tháng', 'Đến tháng']) {
        const lab = f.locator('label', { hasText: l }), cap = await lab.locator('span').boundingBox(), box = await lab.locator('input').boundingBox()
        expect(cap!.y + cap!.height).toBeLessThanOrEqual(box!.y + 0.5)
        console.log(width, l, 'caption bottom', Math.round(cap!.y + cap!.height), 'box top', Math.round(box!.y))
      }
      const chk = await f.getByRole('checkbox').boundingBox(), txt = await f.locator('label.check span').boundingBox()
      expect(Math.abs((chk!.y + chk!.height / 2) - (txt!.y + txt!.height / 2))).toBeLessThan(6)
      expect(chk!.x + chk!.width).toBeLessThanOrEqual(txt!.x)
      console.log(width, 'checkbox', JSON.stringify(chk), 'text', JSON.stringify(txt))
      await win.screenshot({ path: join(__dirname, 'shots', `new-term-${width}.png`) })
      await f.getByRole('button', { name: 'Huỷ' }).click()
      await page.getByRole('button', { name: 'Sửa ngày' }).click()
      await win.screenshot({ path: join(__dirname, 'shots', `sua-ngay-${width}.png`) })
      await page.getByRole('form', { name: 'Sửa ngày' }).getByRole('button', { name: 'Huỷ' }).click()
      await page.getByRole('button', { name: 'Thêm Chấp sự' }).click()
      await win.screenshot({ path: join(__dirname, 'shots', `them-chap-su-${width}.png`) })
      await page.getByRole('form', { name: 'Thêm Chấp sự' }).getByRole('button', { name: 'Huỷ' }).click()
      await page.locator('.bcs-members tbody tr').first().getByRole('button', { name: 'Bỏ khỏi nhiệm kỳ' }).click()
      await win.screenshot({ path: join(__dirname, 'shots', `bo-hoi-${width}.png`) })
      await page.getByRole('group', { name: 'Bỏ khỏi nhiệm kỳ' }).getByRole('button', { name: 'Huỷ' }).click()
      await win.screenshot({ path: join(__dirname, 'shots', `page-${width}.png`), fullPage: true })
    }
  } finally { await app.close(); await rm(root, { recursive: true, force: true }) }
})
