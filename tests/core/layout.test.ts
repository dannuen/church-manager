import { fits, moveTile, resizeTile, addTile, removeTile, DEFAULT_LAYOUT, type Layout } from '../../src/core/layout'

test('default layout: people, care-week, roster-week (1x2), money and bcs (1x1 each; plan 5 decision 16)', () => {
  expect(DEFAULT_LAYOUT.tiles).toEqual([
    { module: 'people', col: 0, row: 0, w: 1, h: 1 },
    { module: 'care-week', col: 1, row: 0, w: 1, h: 1 },
    { module: 'roster-week', col: 2, row: 0, w: 1, h: 2 },
    { module: 'money', col: 0, row: 1, w: 1, h: 1 },
    { module: 'bcs', col: 1, row: 1, w: 1, h: 1 }
  ])
})

test('resize cannot grow into a taken cell', () => {
  expect(resizeTile(DEFAULT_LAYOUT, 0, 2, 1)).toBeNull()
})

test('resize grows into an empty cell', () => {
  const l = removeTile(DEFAULT_LAYOUT, 1)
  const r = resizeTile(l, 0, 2, 1)
  expect(r).not.toBeNull()
  expect(r!.tiles[0]).toEqual({ module: 'people', col: 0, row: 0, w: 2, h: 1 })
  expect(l.tiles[0].w).toBe(1) // pure: input unchanged
})

test('move off the grid gives null', () => {
  expect(moveTile(DEFAULT_LAYOUT, 2, 1, 0)).toBeNull()
})

test('move into an empty cell works, into a taken cell does not', () => {
  const l = removeTile(removeTile(DEFAULT_LAYOUT, 4), 3) // free row 1, cols 0-1
  const r = moveTile(l, 1, 0, 1)
  expect(r!.tiles[1]).toEqual({ module: 'care-week', col: 1, row: 1, w: 1, h: 1 })
  expect(moveTile(DEFAULT_LAYOUT, 1, 0, 1)).toBeNull()
  expect(moveTile(DEFAULT_LAYOUT, 0, 1, 0)).toBeNull()
  expect(DEFAULT_LAYOUT.tiles[1].row).toBe(0)
})

test('add puts a 1x1 tile in the first empty cell, and gives null on a full grid', () => {
  expect(addTile(DEFAULT_LAYOUT, 'people')).toBeNull() // default fills all 6 cells
  const one = addTile(removeTile(DEFAULT_LAYOUT, 3), 'money')
  expect(one!.tiles[4]).toEqual({ module: 'money', col: 0, row: 1, w: 1, h: 1 })
  const first = addTile(removeTile(DEFAULT_LAYOUT, 0), 'care-week')
  expect(first!.tiles[4]).toEqual({ module: 'care-week', col: 0, row: 0, w: 1, h: 1 })
})

test('fits rejects w 3 at col 1, rows past the grid, and overlaps except the ignored tile', () => {
  const empty: Layout = { tiles: [] }
  expect(fits(empty, { module: 'x', col: 1, row: 0, w: 3, h: 1 })).toBe(false)
  expect(fits(empty, { module: 'x', col: 0, row: 1, w: 1, h: 2 })).toBe(false)
  expect(fits(empty, { module: 'x', col: 0, row: 0, w: 3, h: 2 })).toBe(true)
  const t = { module: 'people', col: 0, row: 0, w: 1, h: 1 } as const
  expect(fits(DEFAULT_LAYOUT, t)).toBe(false)
  expect(fits(DEFAULT_LAYOUT, t, 0)).toBe(true)
})

test('remove drops only that tile', () => {
  expect(removeTile(DEFAULT_LAYOUT, 2).tiles.map(t => t.module)).toEqual(['people', 'care-week', 'money', 'bcs'])
  expect(DEFAULT_LAYOUT.tiles).toHaveLength(5)
})
