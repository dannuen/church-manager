// Dashboard grid: 3 columns x 2 rows. Pure: every change returns a new layout, or null if not allowed.
export type Tile = { module: string; col: 0 | 1 | 2; row: 0 | 1; w: 1 | 2 | 3; h: 1 | 2 }
export type Layout = { tiles: Tile[] }

export const DEFAULT_LAYOUT: Layout = {
  tiles: [
    { module: 'people', col: 0, row: 0, w: 1, h: 1 },
    { module: 'care-week', col: 1, row: 0, w: 1, h: 1 },
    { module: 'roster-week', col: 2, row: 0, w: 1, h: 2 },
    { module: 'money', col: 0, row: 1, w: 1, h: 1 },
    { module: 'bcs', col: 1, row: 1, w: 1, h: 1 } // plan 5 decision 16: the grid was full, so money gave up a cell
  ]
}

const overlaps = (a: Tile, b: Tile) =>
  a.col < b.col + b.w && b.col < a.col + a.w && a.row < b.row + b.h && b.row < a.row + a.h

const whole = (n: unknown, min: number, max: number) => Number.isInteger(n) && (n as number) >= min && (n as number) <= max

export function fits(layout: Layout, t: Tile, ignore?: number): boolean {
  if (!whole(t.col, 0, 2) || !whole(t.row, 0, 1) || !whole(t.w, 1, 3) || !whole(t.h, 1, 2)) return false // also stops 0, NaN, 1.5
  if (t.col + t.w > 3 || t.row + t.h > 2) return false
  return layout.tiles.every((o, i) => i === ignore || !overlaps(o, t))
}

/** A clean copy of a layout read from a file, or null if any tile is bad, off the grid or on top of another. */
export function validLayout(x: unknown): Layout | null {
  const tiles = (x as any)?.tiles
  if (!Array.isArray(tiles)) return null
  const out: Layout = { tiles: [] }
  for (const t of tiles) {
    if (typeof t?.module !== 'string' || !t.module) return null
    const tile: Tile = { module: t.module, col: t.col, row: t.row, w: t.w, h: t.h }
    if (!fits(out, tile)) return null
    out.tiles.push(tile)
  }
  return out
}

function replace(l: Layout, i: number, t: Tile): Layout | null {
  if (!l.tiles[i] || !fits(l, t, i)) return null
  return { tiles: l.tiles.map((o, j) => (j === i ? t : o)) }
}

export function moveTile(l: Layout, i: number, dCol: -1 | 0 | 1, dRow: -1 | 0 | 1): Layout | null {
  const t = l.tiles[i]
  return t ? replace(l, i, { ...t, col: (t.col + dCol) as Tile['col'], row: (t.row + dRow) as Tile['row'] }) : null
}

export function resizeTile(l: Layout, i: number, w: Tile['w'], h: Tile['h']): Layout | null {
  const t = l.tiles[i]
  return t ? replace(l, i, { ...t, w, h }) : null
}

export function addTile(l: Layout, module: string): Layout | null {
  for (const row of [0, 1] as const)
    for (const col of [0, 1, 2] as const) {
      const t: Tile = { module, col, row, w: 1, h: 1 }
      if (fits(l, t)) return { tiles: [...l.tiles, t] }
    }
  return null
}

export function removeTile(l: Layout, i: number): Layout {
  return { tiles: l.tiles.filter((_, j) => j !== i) }
}
