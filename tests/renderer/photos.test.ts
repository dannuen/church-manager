// Plan 9 Task D: the pure parts of the Ảnh & Video pages (src/renderer/photos.ts) and the two new sentences.
import { describe, it, expect } from 'vitest'
import { shotTime, findAlbum, pickYear, Previews } from '../../src/renderer/photos'
import { groupAlbums } from '../../src/core/albums'
import { encodeError, plainError, PHOTO_SCAN, PHOTO_SCAN_FIRST } from '../../src/shared/errors'

const p = (rel: string, date: string, kind = 'image') => ({ rel, name: rel.split('/').at(-1)!, album: rel.includes('/') ? rel.split('/')[0]! : '', date, kind })

describe('shotTime', () => {
  it('reads D/M/YYYY HH:mm, no leading zero on day and month', () => {
    expect(shotTime('2025-12-24T19:30:00')).toBe('24/12/2025 19:30')
    expect(shotTime('2026-03-08T07:05:59')).toBe('8/3/2026 07:05')
  })
})

describe('findAlbum and pickYear', () => {
  const albums = groupAlbums([p('Giáng Sinh 2025/a.jpg', '2025-12-24T19:30:00'), p('x.jpg', '2026-01-01T08:00:00'), p('Trại hè 2024/b.jpg', '2024-07-01T08:00:00')])
  it('finds the album by key', () => {
    expect(findAlbum(albums, 'f:Giáng Sinh 2025')).toMatchObject({ album: { title: 'Giáng Sinh 2025' } })
  })
  it('an album gone sends to the year it was in, or the newest year when that is gone too', () => {
    expect(findAlbum(albums, 'd:2024-03-02')).toEqual({ year: 2024 })
    expect(findAlbum(albums, 'd:2019-03-02')).toEqual({ year: 2026 })
    expect(findAlbum(albums, 'f:Không còn')).toEqual({ year: 2026 }) // a folder key says no year
    expect(findAlbum([], 'f:x')).toEqual({ year: null })
  })
  it('the year shown: the arg when it has albums, else the newest', () => {
    expect(pickYear([2026, 2025, 2024], '2024')).toBe(2024)
    expect(pickYear([2026, 2025, 2024], '2019')).toBe(2026)
    expect(pickYear([2026, 2025], undefined)).toBe(2026)
    expect(pickYear([], '2025')).toBe(null)
  })
})

describe('Previews', () => {
  const later = () => { let done!: (v: string | null) => void; const pr = new Promise<string | null>(r => (done = r)); return { pr, done } }
  it('asks at most `limit` at once, each key once, newest request first', async () => {
    const calls: string[] = [], waits: Record<string, ReturnType<typeof later>> = {}
    const got: Record<string, string | null> = {}
    const q = new Previews(2, rel => { calls.push(rel); return (waits[rel] = later()).pr }, (k, u) => { got[k] = u })
    for (const k of ['a', 'b', 'c', 'd']) q.want(k, k)
    q.want('a', 'a') // asked already: not again
    await Promise.resolve()
    expect(calls).toEqual(['d', 'c']) // the last asked are the ones on screen now
    waits['d']!.done('url-d'); await Promise.resolve(); await Promise.resolve()
    expect(got['d']).toBe('url-d')
    expect(calls).toEqual(['d', 'c', 'b'])
    q.drop('a') // scrolled away before its turn
    waits['c']!.done(null); waits['b']!.done('url-b')
    await new Promise(r => setTimeout(r, 0))
    expect(calls).toEqual(['d', 'c', 'b'])
    expect(got).toEqual({ d: 'url-d', c: null, b: 'url-b' })
    q.want('b', 'b') // answered: never again
    expect(calls).toHaveLength(3)
  })
  it('a tile dropped before its turn is not asked, and is asked when it comes back on screen', async () => {
    const calls: string[] = [], waits: Record<string, ReturnType<typeof later>> = {}
    const got: Record<string, string | null> = {}
    const q = new Previews(1, rel => { calls.push(rel); return (waits[rel] = later()).pr }, (k, u) => { got[k] = u })
    q.want('a', 'a'); q.want('b', 'b')
    await Promise.resolve()
    expect(calls).toEqual(['b'])
    q.drop('a') // scrolled away while waiting
    q.drop('b') // already asked: its answer still comes
    waits['b']!.done('url-b'); await new Promise(r => setTimeout(r, 0))
    expect(calls).toEqual(['b'])
    expect(got).toEqual({ b: 'url-b' })
    q.want('a', 'a') // back on screen
    await new Promise(r => setTimeout(r, 0))
    expect(calls).toEqual(['b', 'a'])
  })
  it('a failed request counts as no preview', async () => {
    const got: Record<string, string | null> = {}
    const q = new Previews(4, () => Promise.reject(new Error('x')), (k, u) => { got[k] = u })
    q.want('a', 'a')
    await new Promise(r => setTimeout(r, 0))
    expect(got).toEqual({ a: null })
  })
  it('a key forgotten (Quét lại) is asked again; one not forgotten is not', async () => {
    const calls: string[] = []
    const q = new Previews(4, rel => { calls.push(rel); return Promise.resolve(null) }, () => {})
    q.want('a', 'a'); q.want('b', 'b')
    await new Promise(r => setTimeout(r, 0))
    q.forget('a')
    q.want('a', 'a'); q.want('b', 'b')
    await new Promise(r => setTimeout(r, 0))
    expect(calls.sort()).toEqual(['a', 'a', 'b'])
  })
})

describe('new sentences', () => {
  it('photo_unreadable passes main as a code and reads Không mở được', () => {
    expect(plainError(encodeError(new Error('photo_unreadable'))).text).toBe('Không mở được')
  })
  it('a failed first scan has no last list to speak of; a later one says the last list stays', () => {
    // Both are shown word for word by tests/e2e/photos.spec.ts ("scan fails"); here: they differ only by that sentence.
    expect(PHOTO_SCAN.text.replace(' Danh sách ảnh đang hiện là lần quét trước.', '')).toBe(PHOTO_SCAN_FIRST.text)
    expect(PHOTO_SCAN_FIRST.text).not.toMatch(/lần quét trước/)
    expect([PHOTO_SCAN.retry, PHOTO_SCAN_FIRST.retry]).toEqual([true, true])
  })
})
