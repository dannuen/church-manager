// Biên bản from photos (docs/plans/plan-8.md decision 12, GOAL check 8 without the page). Run `npm run build` first.
// The Windows photo dialog is replaced in main (as person.spec.ts does); the photos are JPEGs made here by Electron's own
// encoder, one with an EXIF Orientation 6 segment (tests/e2e/exif.ts). Fake church in a temp folder (CONSTITUTION 13);
// the app always ends with app.close() (CONSTITUTION 15).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { inflateSync } from 'node:zlib'
import { makeFakeChurch } from '../../scripts/fake-church'
import { withOrientation } from './exif'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const BB = join('Tài liệu', 'Biên bản')
let root: string, hub: string, vault: string, userData: string, outside: string, app: ElectronApplication | null = null

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData'); outside = join(root, 'ảnh điện thoại')
  for (const d of [join(hub, '_app'), userData, outside]) await mkdir(d, { recursive: true })
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.locator('.grid')).toBeVisible()
  return win
}

// A w × h JPEG from Electron's own encoder: the top fifth dark (so "which way is up" is in the picture), the rest light.
async function jpeg(w: number, h: number): Promise<Buffer> {
  const b64 = await app!.evaluate(({ nativeImage }, [w, h]) => {
    const px = Buffer.alloc(w * h * 4)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.set(y < h / 5 ? [40, 40, 40, 255] : [230, 220, 210, 255], (y * w + x) * 4)
    return nativeImage.createFromBitmap(px, { width: w, height: h }).toJPEG(90).toString('base64')
  }, [w, h])
  return Buffer.from(b64, 'base64')
}

// Replaces the photo dialog: each call answers with the next answer.
const answer = (answers: { canceled: boolean; filePaths: string[] }[]) => app!.evaluate(({ dialog }, a) => {
  const g = globalThis as any
  g.asked = []; g.answers = a
  dialog.showOpenDialog = (async (_w: unknown, o: unknown) => { g.asked.push(o); return g.answers.shift() }) as any
}, answers)

const call = (win: Page, name: string, ...args: unknown[]) =>
  win.evaluate(([n, a]) => (window as any).church[n as string](...(a as unknown[])).then(() => 'ok', (e: Error) => e.message), [name, args] as const)

// The pages of a PDF, each with its /MediaBox and, for every image it draws, the box it is DRAWN in on the page and the
// image's own pixel size. Chromium (Skia) prints plain objects, Flate content streams, and draws an image with `/Name Do`
// in its unit square after `cm`: the drawn box is the unit square through the matrix. Skia keeps a sideways photo's pixels
// as stored and turns it with the matrix (seen in T-291's probe), so the pixel size alone cannot show the turn.
function pdfPages(pdf: Buffer) {
  const text = pdf.toString('latin1')
  const objs = new Map<number, { dict: string; start: number }>()
  for (const m of text.matchAll(/(\d+) 0 obj\s*([\s\S]*?)(stream\r?\n|endobj)/g)) objs.set(Number(m[1]), { dict: m[2]!, start: m.index! + m[0].length })
  const stream = (n: number) => {
    const o = objs.get(n)!, raw = pdf.subarray(o.start, o.start + Number(/\/Length (\d+)/.exec(o.dict)![1]))
    return (/\/FlateDecode/.test(o.dict) ? inflateSync(raw) : raw).toString('latin1')
  }
  const kids = /\/Type \/Pages[\s\S]*?\/Kids \[([^\]]+)\]/.exec(text)![1]!.match(/\d+(?= 0 R)/g)!.map(Number)
  const pages = [...objs].filter(([, o]) => /\/Type\s*\/Page(?![s\w])/.test(o.dict))
  expect(pages.map(([n]) => n)).toEqual(expect.arrayContaining(kids))
  return kids.map(n => {
    const o = objs.get(n)!
    const box = /\/MediaBox\s*\[([^\]]+)\]/.exec(o.dict)![1]!.trim().split(/\s+/).map(Number)
    const xo = new Map([.../\/XObject\s*<<([^>]*)>>/.exec(o.dict)?.[1]?.matchAll(/\/(\w+)\s+(\d+) 0 R/g) ?? []].map(m => [m[1]!, Number(m[2])]))
    const drawn: { w: number; h: number; pxW: number; pxH: number }[] = []
    const mul = (a: number[], b: number[]) => [a[0]! * b[0]! + a[1]! * b[2]!, a[0]! * b[1]! + a[1]! * b[3]!, a[2]! * b[0]! + a[3]! * b[2]!,
      a[2]! * b[1]! + a[3]! * b[3]!, a[4]! * b[0]! + a[5]! * b[2]! + b[4]!, a[4]! * b[1]! + a[5]! * b[3]! + b[5]!]
    let ctm = [1, 0, 0, 1, 0, 0]
    const stack: number[][] = []
    for (const m of stream(Number(/\/Contents\s+(\d+) 0 R/.exec(o.dict)![1])).matchAll(/(?<![\w.])(q)\s|(?<![\w.])(Q)\s|((?:-?[\d.]+\s+){6})cm\s|\/(\w+)\s+Do\b/g)) {
      if (m[1]) stack.push(ctm)
      else if (m[2]) ctm = stack.pop() ?? [1, 0, 0, 1, 0, 0]
      else if (m[3]) ctm = mul(m[3].trim().split(/\s+/).map(Number), ctm)
      else {
        const img = objs.get(xo.get(m[4]!)!)
        if (!img || !/\/Subtype\s*\/Image/.test(img.dict)) continue
        drawn.push({ w: Math.abs(ctm[0]!) + Math.abs(ctm[2]!), h: Math.abs(ctm[1]!) + Math.abs(ctm[3]!),
          pxW: Number(/\/Width (\d+)/.exec(img.dict)![1]), pxH: Number(/\/Height (\d+)/.exec(img.dict)![1]) })
      }
    }
    return { box, drawn }
  })
}

const log = async () => (await Promise.all((await readdir(join(vault, '_log'))).map(f => readFile(join(vault, '_log', f), 'utf8')))).join('')
const A4 = (box: number[]) => box[0] === 0 && box[1] === 0 && Math.abs(box[2]! - 595) <= 1 && Math.abs(box[3]! - 842) <= 1

test('check 8: three photos make one 3-page A4 PDF, the sideways phone photo upright; the empty note; one log line; the same month again is refused', async () => {
  const win = await launch()
  const a = join(outside, 'trang 1.jpg'), b = join(outside, 'trang 2 chụp ngang.jpg'), c = join(outside, 'trang 3 ngang thật.jpg')
  await writeFile(a, await jpeg(300, 400))
  await writeFile(b, withOrientation(await jpeg(400, 300), 6)) // stored sideways, as a phone held upright stores it
  await writeFile(c, await jpeg(400, 300)) // the same pixels with no EXIF: the control, it must stay wide
  await answer([{ canceled: false, filePaths: [a, b, c] }, { canceled: true, filePaths: [] }])
  expect(await win.evaluate(() => (window as any).church.pickPhotos())).toEqual([a, b, c])
  const asked = await app!.evaluate(() => (globalThis as any).asked[0])
  expect(asked.properties).toEqual(['openFile', 'multiSelections'])
  expect(asked.filters[0].extensions).toEqual(['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'])
  expect(await win.evaluate(() => (window as any).church.pickPhotos())).toEqual([]) // Huỷ in the dialog
  // ▲▼ change the order on the page (Task 4); main joins them in the order it is given.
  expect(await call(win, 'makeBienBan', '2026-12', [a, b, c])).toBe('ok')

  const pdf = await readFile(join(vault, BB, '2026-12 Biên bản họp BCS.pdf'))
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
  const pages = pdfPages(pdf)
  expect(pages).toHaveLength(3)
  expect(pages.every(p => A4(p.box) && p.drawn.length === 1)).toBe(true)
  const [p1, p2, p3] = pages.map(p => p.drawn[0]!)
  expect(p1!.h).toBeGreaterThan(p1!.w)
  // The sideways photo: its pixels are wider than tall, yet it is drawn taller than wide (turned upright by its EXIF).
  expect(p2!.pxW).toBeGreaterThan(p2!.pxH)
  expect(p2!.h).toBeGreaterThan(p2!.w * 1.2)
  // The control with the same pixels and no EXIF is drawn wider than tall, so the check above can tell the two apart.
  expect(p3!.w).toBeGreaterThan(p3!.h * 1.2)

  expect(await readFile(join(vault, BB, '2026-12 Biên bản họp BCS.md'), 'utf8')).toBe('---\nthang: 2026-12\n---\n## Tóm tắt\n\n## Quyết định\n\n## Việc cần làm\n')
  expect(await call(win, 'makeBienBan', '2026-12', [a])).toMatch(/cm:exists$/)
  expect((await readFile(join(vault, BB, '2026-12 Biên bản họp BCS.pdf'))).equals(pdf)).toBe(true)
  expect((await log()).match(/· Thêm biên bản 2026-12\n/g)).toHaveLength(1)
  expect(await log()).not.toContain('Thêm ghi chú biên bản 2026-12')
  expect((await readdir(join(vault, BB))).filter(n => n.endsWith('.tmp'))).toEqual([])
})

test('check 8: only photos the dialog returned are read; a photo that cannot be drawn writes nothing; bad month, no photo', async () => {
  const win = await launch()
  const good = join(outside, 'tốt.jpg'), broken = join(outside, 'hỏng.jpg'), never = join(outside, 'không chọn.jpg')
  await writeFile(good, await jpeg(300, 400))
  await writeFile(broken, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]))
  await writeFile(never, await jpeg(300, 400))
  await answer([{ canceled: false, filePaths: [good, broken] }])
  await win.evaluate(() => (window as any).church.pickPhotos())
  const before = (await readdir(join(vault, BB))).sort(), logBefore = await log()
  expect(await call(win, 'makeBienBan', '2026-12', [good, never])).toMatch(/cm:bad_path$/)
  expect(await call(win, 'makeBienBan', '2026-12', [good, broken])).toMatch(/cm:bad_photo\|hỏng\.jpg$/)
  expect(await call(win, 'makeBienBan', '2026-13', [good])).toMatch(/cm:bad_month$/)
  expect(await call(win, 'makeBienBan', '2026-12', [])).toMatch(/cm:no_photo$/)
  expect((await readdir(join(vault, BB))).sort()).toEqual(before)
  expect(await log()).toBe(logBefore)
})
