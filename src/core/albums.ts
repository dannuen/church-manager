// Albums for the Ảnh & Video page (docs/plans/plan-9.md decision 10). Pure: imports nothing.
// A top folder in Ảnh & Video is one album (nested folders belong to it); a loose photo goes to the album of its day.

export type AlbumPhoto = { rel: string; name: string; album: string; date: string; kind: string }
/** `first`/`last`: the oldest and newest `date`; `year`: the year of `first`; `cover`: the first image or .heic (a video only when there is nothing else). */
export type Album<P extends AlbumPhoto = AlbumPhoto> = { key: string; title: string; year: number; first: string; last: string; cover: P; photos: P[] }

const byDate = (a: AlbumPhoto, b: AlbumPhoto) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.name.localeCompare(b.name, 'vi'))

export function groupAlbums<P extends AlbumPhoto>(photos: readonly P[]): Album<P>[] {
  const groups = new Map<string, { title: string; photos: P[] }>()
  for (const p of photos) {
    const day = p.date.slice(0, 10)
    const [key, title] = p.album ? [`f:${p.album}`, p.album] : [`d:${day}`, `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}/${day.slice(0, 4)}`]
    let g = groups.get(key)
    if (!g) groups.set(key, (g = { title, photos: [] }))
    g.photos.push(p)
  }
  return [...groups].map(([key, g]) => {
    const ps = g.photos.sort(byDate)
    const first = ps[0]!.date, last = ps.at(-1)!.date
    return { key, title: g.title, year: Number(first.slice(0, 4)), first, last, cover: ps.find(p => p.kind !== 'video') ?? ps[0]!, photos: ps }
  })
}

/** The years that have albums, newest first. */
export const albumYears = (albums: readonly Album<AlbumPhoto>[]): number[] => [...new Set(albums.map(a => a.year))].sort((a, b) => b - a)

/** That year's albums, newest `last` first, ties by title. */
export const albumsOf = <P extends AlbumPhoto>(albums: readonly Album<P>[], year: number): Album<P>[] =>
  albums.filter(a => a.year === year).sort((a, b) => (a.last < b.last ? 1 : a.last > b.last ? -1 : a.title.localeCompare(b.title, 'vi')))

const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i
/** A new album's folder name (decision 16, the same rule on the page and in main): trimmed, NFC, runs of spaces made one;
 *  null when it is empty, over 120 letters, holds \ / : * ? " < > | or a control character, starts with a dot, ends with
 *  a dot or a space, or is a Windows reserved name (CON, NUL, COM1…, with or without an extension). */
export function albumName(s: unknown): string | null {
  if (typeof s !== 'string') return null
  const n = s.normalize('NFC').trim().replace(/ {2,}/g, ' ')
  if (!n || [...n].length > 120 || /[\\/:*?"<>|\u0000-\u001f\u007f]/.test(n) || n.startsWith('.') || /[. ]$/.test(n) || RESERVED.test(n)) return null
  return n
}
