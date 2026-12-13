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
