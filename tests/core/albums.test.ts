// Plan 9 decision 10: albums from folders and from the day of loose photos.
import { groupAlbums, albumYears, albumsOf, albumName, type AlbumPhoto } from '../../src/core/albums'

const p = (rel: string, date: string, kind = 'image'): AlbumPhoto => {
  const parts = rel.split('/')
  return { rel, name: parts.at(-1)!, album: parts.length > 1 ? parts[0]! : '', date, kind }
}

test('a folder is one album; its photos run oldest first', () => {
  const a = groupAlbums([p('Giáng Sinh 2025/b.jpg', '2025-12-24T19:30:00'), p('Giáng Sinh 2025/a.jpg', '2025-12-24T19:00:00')])
  expect(a).toHaveLength(1)
  expect(a[0]).toMatchObject({ key: 'f:Giáng Sinh 2025', title: 'Giáng Sinh 2025', year: 2025, first: '2025-12-24T19:00:00', last: '2025-12-24T19:30:00' })
  expect(a[0]!.photos.map(x => x.name)).toEqual(['a.jpg', 'b.jpg'])
})

test('loose photos on two days make two day albums, titled D/M/YYYY', () => {
  const a = groupAlbums([p('x.jpg', '2025-12-24T08:00:00'), p('y.jpg', '2026-01-01T09:00:00'), p('z.jpg', '2026-01-01T07:00:00')])
  expect(a.map(x => [x.key, x.title, x.photos.length])).toEqual(expect.arrayContaining([
    ['d:2025-12-24', '24/12/2025', 1], ['d:2026-01-01', '1/1/2026', 2]
  ]))
  expect(a).toHaveLength(2)
})

test('a loose photo dated from its file goes to its file day; nested folders belong to their top folder', () => {
  const a = groupAlbums([p('không ngày.jpg', '2026-03-08T10:00:00'), p('Trại hè 2024/Ngày 2/c.jpg', '2024-07-02T10:00:00')].map((x, i) => i ? { ...x, album: 'Trại hè 2024' } : x))
  expect(a.map(x => x.title).sort()).toEqual(['8/3/2026', 'Trại hè 2024'])
})

test('years newest first; a year lists its albums newest first; the cover skips a video', () => {
  const a = groupAlbums([
    p('Cũ/a.jpg', '2024-05-01T00:00:00'), p('Mới/v.webm', '2026-02-01T00:00:00', 'video'), p('Mới/b.jpg', '2026-02-02T00:00:00'),
    p('Giữa/c.jpg', '2026-01-01T00:00:00'), p('Chỉ video/v.mp4', '2026-01-05T00:00:00', 'video')
  ])
  expect(albumYears(a)).toEqual([2026, 2024])
  expect(albumsOf(a, 2026).map(x => x.title)).toEqual(['Mới', 'Chỉ video', 'Giữa'])
  expect(a.find(x => x.title === 'Mới')!.cover.name).toBe('b.jpg')
  expect(a.find(x => x.title === 'Chỉ video')!.cover.name).toBe('v.mp4')
})

// Plan 9 decision 16: the album name rule, the same on the page and in main.
test('albumName: trims, NFC, one space; refuses what Windows or the pastor would trip on', () => {
  expect(albumName('  Lễ   Phục Sinh 2026 ')).toBe('Lễ Phục Sinh 2026')
  expect(albumName('Lễ Phục Sinh'.normalize('NFD'))).toBe('Lễ Phục Sinh'.normalize('NFC'))
  expect(albumName('a'.repeat(120))).toBe('a'.repeat(120))
  expect(albumName('Ảnh cũ.2024')).toBe('Ảnh cũ.2024')
  expect(albumName('CONCERT')).toBe('CONCERT')
  for (const bad of ['', '   ', 'a'.repeat(121), 'a/b', 'a\\b', 'c:d', 'a*', 'a?', 'a"b', 'a<b', 'a>b', 'a|b', 'tab\there', '.ẩn', 'x.', 'x. ',
    'CON', 'con', 'Nul.txt', 'COM1', 'lpt9', 'AUX', 'PRN.jpg', 1 as unknown as string, null as unknown as string])
    expect(albumName(bad), JSON.stringify(bad)).toBeNull()
})
