// T-162 probe: the Ban Chấp sự tile is not on the dashboard, so PersonName's $derived is the first reader of
// useNotes('Ban Chấp sự'). Does the mark still show, with no page error? Fake data in a temp folder only.
import { test, expect, _electron } from '@playwright/test'
import { mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'
import { parseTerm, deaconSets } from '../../src/core/bcs'

test('mark shows when no tile loaded the term notes first', async () => {
  const root = join(tmpdir(), 'agent-team', 'T-162', String(Date.now()))
  const hub = join(root, 'Hub'), userData = join(root, 'userData')
  await mkdir(join(hub, '_app', 'layouts'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 200, name: 'Tam Dân' })
  const vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(hub, '_app', 'layouts', `${id}.json`), JSON.stringify({ tiles: [{ module: 'people', col: 0, row: 0, w: 1, h: 1 }] }))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  const terms = []
  for (const f of await readdir(join(vault, 'Ban Chấp sự'))) {
    if (!f.endsWith('.md')) continue
    const n = parseNote(await readFile(join(vault, 'Ban Chấp sự', f), 'utf8'))
    terms.push(parseTerm({ rel: `Ban Chấp sự/${f}`, name: f.slice(0, -3).normalize('NFC'), data: n.data, body: n.body, error: n.error, mtimeMs: 0 }))
  }
  const { current } = deaconSets(terms, new Date())
  expect(current.size).toBeGreaterThan(0)

  const app = await _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${userData}`] })
  try {
    const win = await app.firstWindow()
    const errors: string[] = []
    win.on('pageerror', e => errors.push(String(e)))
    win.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    await expect(win.locator('.grid')).toBeVisible()
    await expect(win.locator('.grid').getByText('Ban Chấp sự')).toHaveCount(0) // the tile is really absent
    await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
    const table = win.locator('.people-table')
    await expect(table.locator('tbody tr').first()).toBeVisible()
    await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
    await expect(table.locator('.person-name.deacon')).toHaveCount(current.size)
    expect(errors).toEqual([])
  } finally {
    await app.close().catch(() => {})
    await rm(root, { recursive: true, force: true })
  }
})
