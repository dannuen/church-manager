// T-44: can a note name forge an error code or leak raw text? Run: npx tsx evidence/T-44/forge.mts
import assert from 'node:assert/strict'
import { encodeError, plainError } from '../../src/shared/errors'
import { validLayout } from '../../src/core/layout'

const fromMain = (e: unknown, method = 'church:x') => new Error(`Error invoking remote method '${method}': Error: ${encodeError(e).message}`)
const OTHER = plainError(new Error('zzz')).text

// 1. A note named like a code cannot change which sentence shows.
const forged = Object.assign(new Error('links_not_fixed'), { notes: ['Người/cm:exists.md', 'cm:not_a_package', 'a|cm:onedrive.md'] })
const r = plainError(fromMain(forged))
console.log('forged notes ->', r.text)
assert.match(r.text, /^Ghi chú đã được đổi tên\./)
assert.ok(!r.text.includes('onedrive'), 'a note with | is dropped')

// 2. Raw text with a code inside it is not taken as that code.
for (const raw of ['cm:onedrive', 'x cm:exists', 'ENOENT cm:not_a_package|a', 'exists\n', ' exists']) {
  const p = plainError(fromMain(new Error(raw)))
  assert.equal(p.text, OTHER, `raw message ${JSON.stringify(raw)} must show the any-other sentence`)
}
// 3. Non-string notes, and a hostile `notes` getter object, never throw or leak.
assert.equal(plainError(fromMain(Object.assign(new Error('note_locked'), { notes: [1, null, {}, ['x']] }))).text,
  'Chưa có gì thay đổi. Một chương trình khác đang mở một ghi chú trong Hội Thánh. Hãy đóng chương trình đó rồi thử lại.')
// 4. Newline in a note name: still one sentence for the right code.
const nl = plainError(fromMain(Object.assign(new Error('note_locked'), { notes: ['Người/A\nB.md'] })))
console.log('newline note ->', JSON.stringify(nl.text))
assert.match(nl.text, /^Chưa có gì thay đổi\./)

// 5. Layout from disk.
assert.equal(validLayout({ tiles: [{ module: 'people', col: 0, row: 0, w: 1, h: 1 }, { module: 'money', col: 0, row: 0, w: 1, h: 1 }] }), null)
assert.equal(validLayout({ tiles: [1, null, 'a'] }), null)
assert.equal(validLayout({ tiles: [{ module: 'people', col: '0', row: 0, w: 1, h: 1 }] }), null)
assert.equal(validLayout({ tiles: [{ module: 'people', col: 2, row: 1, w: 2, h: 1 }] }), null)
const extra = validLayout({ tiles: [{ module: 'people', col: 0, row: 0, w: 1, h: 1, __proto__: { x: 1 }, junk: 'j' }] })
assert.deepEqual(extra, { tiles: [{ module: 'people', col: 0, row: 0, w: 1, h: 1 }] })
const unknown = validLayout({ tiles: [{ module: 'no-such-module', col: 0, row: 0, w: 1, h: 1 }, { module: 'people', col: 1, row: 0, w: 1, h: 1 }, { module: 'people', col: 2, row: 0, w: 1, h: 1 }] })
console.log('unknown and repeated module ids accepted:', JSON.stringify(unknown))
console.log('ALL ASSERTS PASSED')
