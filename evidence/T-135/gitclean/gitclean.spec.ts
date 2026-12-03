// T-135 (final pass), Done check 11: open the app on the git-committed fake vault (made and committed by plain
// shell commands, see ../gitclean-run.txt), look at every plan 4 page, close. No write is made here.
// Runs the temp build (CM_MAIN) with its own user-data folder (CM_USERDATA). Fake data in the system temp folder only.
import { test, expect, _electron } from '@playwright/test'

test('open the committed fake vault, look at the plan 4 pages, close', async () => {
  const app = await _electron.launch({ args: [process.env.CM_MAIN!, `--user-data-dir=${process.env.CM_USERDATA!}`] })
  try {
    const win = await app.firstWindow()
    const rail = win.getByRole('navigation', { name: 'Các mục' })
    await rail.getByRole('button', { name: 'Gia đình' }).click()
    await expect(win.locator('.families-count')).toHaveText(/^\d+ gia đình$/)
    console.log(`SCREEN families count: ${await win.locator('.families-count').textContent()}`)
    await win.locator('.families-table tbody tr button.family-name').first().click()
    await expect(win.locator('.family-members')).toBeVisible()
    await win.locator('.family-members tbody tr button.person-name').first().click()
    await expect(win.getByRole('region', { name: 'Gia đình', exact: true })).toBeVisible()
    await rail.getByRole('button', { name: 'Chi phái' }).click()
    await expect(win.locator('.chiphai-table tbody tr')).toHaveCount(8)
    console.log(`SCREEN chi phái rows: ${(await win.locator('.chiphai-table tbody tr').allTextContents()).map(s => s.replace(/\s+/g, ' ').trim()).join(' | ')}`)
    await win.locator('.chiphai-table button.chiphai-name').first().click()
    await win.getByRole('button', { name: 'Theo người' }).click()
    await expect(win.locator('.chiphai-people tbody tr').first()).toBeVisible()
    await rail.getByRole('button', { name: 'Người' }).click()
    await win.waitForTimeout(1500) // let the file watcher settle
  } finally { await app.close() }
})
