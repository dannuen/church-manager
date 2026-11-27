import { validLayout, resizeTile, fits, DEFAULT_LAYOUT } from '../../src/core/layout'

// A layout file can be edited by hand or by Obsidian (T-20, T-40 findings).
test('a layout read from disk with bad tiles is refused', () => {
  expect(validLayout({ tiles: [1, null, 'a'] })).toBeNull()
  expect(validLayout(null)).toBeNull()
  expect(validLayout({})).toBeNull()
  expect(validLayout({ tiles: 'x' })).toBeNull()
  expect(validLayout({ tiles: [{ module: 'people', col: 0, row: 0, w: 0, h: 1 }] })).toBeNull()
  expect(validLayout({ tiles: [{ module: 'people', col: 0, row: 0, w: 1.5, h: 1 }] })).toBeNull()
  expect(validLayout({ tiles: [{ module: 'people', col: 2, row: 0, w: 2, h: 1 }] })).toBeNull() // off the grid
  expect(validLayout({ tiles: [{ module: '', col: 0, row: 0, w: 1, h: 1 }] })).toBeNull()
  // two tiles on the same cell
  expect(validLayout({ tiles: [{ module: 'people', col: 0, row: 0, w: 2, h: 1 }, { module: 'money', col: 1, row: 0, w: 1, h: 1 }] })).toBeNull()
})

test('a good layout comes back as a clean copy, extra fields dropped', () => {
  expect(validLayout(DEFAULT_LAYOUT)).toEqual(DEFAULT_LAYOUT)
  expect(validLayout({ tiles: [{ module: 'people', col: 1, row: 1, w: 2, h: 1, x: 9 }], y: 1 })).toEqual({ tiles: [{ module: 'people', col: 1, row: 1, w: 2, h: 1 }] })
  expect(validLayout({ tiles: [] })).toEqual({ tiles: [] })
})

test('resize refuses a size of 0 or NaN', () => {
  expect(resizeTile(DEFAULT_LAYOUT, 0, 0 as any, 1)).toBeNull()
  expect(resizeTile(DEFAULT_LAYOUT, 0, NaN as any, 1)).toBeNull()
  expect(fits({ tiles: [] }, { module: 'people', col: 0.5 as any, row: 0, w: 1, h: 1 })).toBe(false)
})
