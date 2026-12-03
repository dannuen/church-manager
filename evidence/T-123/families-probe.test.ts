// T-123 Reviewer probe (not app code). Run: npx vitest run --config evidence/T-123/vitest.config.ts
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'
import { parseNote } from '../../src/core/note'
import { parseFamily, familiesOf } from '../../src/core/families'

const fam = (name: string, yaml: string) => {
  const n = parseNote(`---\nten: ${name}\ndia_chi: x\n${yaml}---\n`)
  return parseFamily({ rel: `Gia đình/${name}.md`, name, data: n.data, body: n.body, error: n.error, mtimeMs: 0 })
}
const P = 'Lê Thử Dấu'

test('left and rejoined: current only; ended: past; other shapes do not throw', () => {
  const rejoin = fam('R', `thanh_vien:\n  - nguoi: "[[${P}]]"\n    vai: Con\n    tu: "2001"\n    den: "2005"\n  - nguoi: "[[${P}]]"\n    vai: Chủ hộ\n    tu: "2010"\n`)
  const ended = fam('E', `thanh_vien:\n  - nguoi: "[[${P}]]"\n    vai: Con\n    tu: 1990\n    den: 2000\n`)
  const dateDen = fam('D', `thanh_vien:\n  - nguoi: "[[${P}]]"\n    vai: Con\n    den: 2015-06-01\n`)
  const emptyDen = fam('O', `thanh_vien:\n  - nguoi: "[[${P}]]"\n    vai: Con\n    den:\n`)
  const none = fam('N', '')
  const notList = fam('S', `thanh_vien: "[[${P}]]"\n`)
  const junk = fam('J', `thanh_vien:\n  - \n  - text\n  - nguoi:\n    vai: Con\n  - nguoi: "[[Người/${P}|bí danh]]"\n    vai: Cháu\n`)
  const nfd = fam('F', `thanh_vien:\n  - nguoi: "[[${P.normalize('NFD')}]]"\n    vai: Con\n`)
  const all = [rejoin, ended, dateDen, emptyDen, none, notList, junk, nfd]
  for (const person of [P, P.normalize('NFD')]) {
    const r = familiesOf(person, all)
    expect(r.current.map(f => f.name)).toEqual(['R', 'O', 'J', 'F'])
    expect(r.past.map(f => f.name)).toEqual(['E', 'D'])
  }
  expect(ended.past[0]).toMatchObject({ since: '1990', until: '2000' })
  expect(dateDen.past[0].until).toBe('2015-06-01')
})

test('time: families of one person on the 1,000-person fake church', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cm-t123-'))
  try {
    const pkg = await makeFakeChurch(root, { people: 1000, name: 'Tam Dân' })
    const dir = join(pkg, 'Vault', 'Gia đình')
    const recs = await Promise.all((await readdir(dir)).filter(f => f.endsWith('.md')).map(async f => {
      const n = parseNote(await readFile(join(dir, f), 'utf8'))
      return { rel: `Gia đình/${f}`, name: f.slice(0, -3), data: n.data, body: n.body, error: n.error, mtimeMs: 0 }
    }))
    const who = parseFamily(recs[Math.floor(recs.length / 2)]).members[0].person
    const times: number[] = []
    let got = 0
    for (let i = 0; i < 200; i++) {
      const t = performance.now()
      got = familiesOf(who, recs.filter(r => !r.error).map(parseFamily)).current.length // exactly what PersonPage's famOf does
      times.push(performance.now() - t)
    }
    times.sort((a, b) => a - b)
    console.log(`T123-TIME families=${recs.length} current=${got} median=${times[100].toFixed(3)}ms p95=${times[190].toFixed(3)}ms max=${times[199].toFixed(3)}ms`)
    expect(got).toBeGreaterThanOrEqual(1)
    expect(times[190]).toBeLessThan(50)
  } finally { await rm(root, { recursive: true, force: true }) }
})
