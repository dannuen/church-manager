// Plan 9 decision 18 and GOAL check 9: the fake church's photos (shared fake church, read only; CONSTITUTION 13).
import { inject } from 'vitest'
import { join } from 'node:path'
import { scanMedia } from '../../src/main/photos'
import { groupAlbums, albumYears } from '../../src/core/albums'
import { FAKE_PHOTO_NO_EXIF, FAKE_PHOTO_BROKEN, FAKE_VIDEO, FAKE_PHOTO_LONG, FAKE_HEIC, FAKE_HEIC_BROKEN } from '../../scripts/fake-church'

test('four folder albums (Giáng Sinh 2025 with two photos), loose photos by day, the undated photo on its file day', async () => {
  const list = await scanMedia(join(inject('fakeChurch'), 'Ảnh & Video'), new Map())
  const albums = groupAlbums(list)
  const folders = albums.filter(a => a.key.startsWith('f:')).map(a => a.title).sort((a, b) => a.localeCompare(b, 'vi'))
  expect(folders).toEqual(['Giáng Sinh 2025', 'Lễ Phục Sinh 2026', 'Lịch sử', 'Trại hè 2024'])
  const by = (t: string) => albums.find(a => a.title === t)!
  expect(by('Giáng Sinh 2025').photos.map(p => [p.date, p.dated])).toEqual([['2025-12-24T19:30:00', 'exif'], ['2025-12-24T20:15:00', 'exif']])
  for (const t of ['Lễ Phục Sinh 2026', 'Trại hè 2024']) expect(by(t).photos.length).toBeGreaterThanOrEqual(5)
  expect(by('Trại hè 2024').photos.some(p => p.rel.startsWith('Trại hè 2024/Ngày 2/'))).toBe(true)
  // Loose photos: 6 on three days, the undated one on 8/3/2026, the broken one and the video by their file day.
  expect(by('16/11/2025').photos).toHaveLength(2)
  expect(by('1/1/2026').photos).toHaveLength(2)
  expect(by('22/2/2026').photos.map(p => p.name)).toContain(FAKE_PHOTO_LONG)
  expect(by('8/3/2026').photos.map(p => [p.name, p.dated])).toEqual([[FAKE_PHOTO_NO_EXIF, 'file']])
  const loose = Object.fromEntries(list.filter(p => !p.album).map(p => [p.name, p]))
  expect(loose[FAKE_PHOTO_BROKEN]).toMatchObject({ kind: 'image', dated: 'file' })
  expect(loose[FAKE_VIDEO]).toMatchObject({ kind: 'video', dated: 'file' })
  expect(FAKE_PHOTO_LONG.length).toBeGreaterThan(100)
  expect(albumYears(albums)).toEqual(expect.arrayContaining([2026, 2025, 2024]))
})

test('.heic (Task F): two iPhone photos in their 2019 day albums by their EXIF dates; a broken one listed by its file date', async () => {
  const list = await scanMedia(join(inject('fakeChurch'), 'Ảnh & Video'), new Map())
  const by = Object.fromEntries(list.map(p => [p.name, p]))
  expect(by[FAKE_HEIC[0]!]).toMatchObject({ kind: 'heic', album: '', date: '2019-08-21T10:57:23', dated: 'exif' })
  expect(by[FAKE_HEIC[1]!]).toMatchObject({ kind: 'heic', album: '', date: '2019-10-20T18:34:30', dated: 'exif' })
  expect(by[FAKE_HEIC_BROKEN]).toMatchObject({ kind: 'heic', dated: 'file' })
  const albums = groupAlbums(list)
  expect(albums.filter(a => a.year === 2019).map(a => a.title).sort()).toEqual(['20/10/2019', '21/8/2019'])
})
