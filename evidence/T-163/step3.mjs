export default async ({ win, rail, wait, shot, D, F, CP }) => {
  const still = async n => { await win.mouse.move(1, 500); await wait(); await win.mouse.move(0, 0); await shot(n) }
  const center = async l => { await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await wait() }
  await rail('Người'); await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  const t = win.locator('.people-table').getByRole('button', { name: D, exact: true }); await center(t); await still('20-people-marked-no-hover')
  await rail('Chi phái'); await win.locator('.chiphai-table').getByRole('button', { name: CP, exact: true }).click()
  await win.getByRole('button', { name: 'Theo người', exact: true }).click()
  await center(win.locator('.chiphai-people').getByRole('button', { name: D, exact: true })); await still('21-chiphai-person-view-marked')
  await rail('Người'); await win.locator('.people-table').getByRole('button', { name: D, exact: true }).first().click().catch(async () => {})
  await rail('Gia đình'); await win.locator('.page input[type=search], .page input').first().fill(F); await wait()
  const row = win.locator('tbody tr', { hasText: D }).first()
  console.log('families list row:', (await row.innerText()).replace(/\s+/g, ' '), '| marked elements in row:', await row.locator('.deacon').count()); await still('22-families-list-deacon-unmarked')
  await row.getByRole('button').first().click(); await wait(); await center(win.locator('.family-members').getByRole('button', { name: D, exact: true })); await still('23-family-members-no-hover')
}
