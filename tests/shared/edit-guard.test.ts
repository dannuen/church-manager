// Outside-edit guard parity (plan 4 retro: T-132, T-136 and T-138 each fixed one more page).
// A page whose form keeps typed text from when it opened must send that opening copy's mtimeMs (`base`)
// and take a newer one only after a note_changed refusal (`changed(e)`); otherwise Lưu writes over an Obsidian edit.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = join(__dirname, '../../src/renderer')
// Pages that save without keeping text from an earlier copy, with the reason.
const EXEMPT: Record<string, string> = {
  'pages/ListsPage.svelte': 'each change is built from the copy on screen at Lưu; only the typed new name comes from the box',
  'components/CareFlag.svelte': 'plan 6 decision 7: the flag is built from the copy on screen at Lưu (its mtimeMs); only the typed reason comes from the box',
  'components/RosterLists.svelte': 'T-412: the gender answer is built from the person note on screen when Nam or Nữ is pressed (its mtimeMs); no typed text is kept, its bind:value fields are roster list names, not this note',
}

const svelteFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? svelteFiles(join(dir, e.name)) : e.name.endsWith('.svelte') ? [join(dir, e.name)] : [])

const pages = svelteFiles(root)
  .map(f => ({ rel: relative(root, f).replaceAll('\\', '/'), src: readFileSync(f, 'utf8') }))
  .filter(p => /\bsaveNote\(/.test(p.src) && /bind:value/.test(p.src))

test('the guarded pages are found', () => {
  expect(pages.map(p => p.rel)).toEqual(expect.arrayContaining(['pages/ChiPhaiPage.svelte', 'pages/FamilyPage.svelte', 'pages/PersonPage.svelte']))
})

test.each(pages.filter(p => !(p.rel in EXEMPT)).map(p => [p.rel, p.src]))('%s sends the opening copy and re-bases only on note_changed', (_rel, src) => {
  expect(src).toMatch(/saveNote\([^;]*\bbase\b/)
  expect(src).toMatch(/if \(changed\(e\)\) base = /)
})
