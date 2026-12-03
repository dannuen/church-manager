export default async ({ win, rail, wait, shot, D }) => {
  await rail('Người'); await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  const b = win.locator('.people-table').getByRole('button', { name: D, exact: true }); await b.evaluate(e => e.scrollIntoView({ block: 'center' })); await wait()
  await b.click(); await win.waitForTimeout(1500)
  const line = win.locator('.person-deacon')
  console.log('after opening from mid-table: deacon line top px =', (await line.boundingBox())?.y, '| window height =', await win.evaluate(() => innerHeight))
  await shot('24-person-opens-scrolled-down')
}
