// The .heic decoder (docs/plans/plan-9.md decision 12): a worker_threads worker, so a decode never blocks main. Reads the
// file, decodes its primary picture with libheif (which applies the rotation and mirror stored in the file), shrinks it
// so the longer side is at most `max`, and posts BGRA pixels back (the order nativeImage.createFromBitmap wants).
// Nothing is written anywhere. Imports only node built-ins and libheif-js, so plain Node can run this file in tests.
import { parentPort, workerData } from 'node:worker_threads'
import { readFile } from 'node:fs/promises'
import libheif from 'libheif-js/wasm-bundle.js'

export type HeicJob = { id: number; abs: string; max: number }
export type HeicAnswer = { id: number; width: number; height: number; pixels: Uint8Array } | { id: number; error: string }

/** RGBA, `w` × `h`, to BGRA with the longer side at most `max` (a box filter: each output pixel is the mean of its source
 *  block). Pure, so it is tested on its own. */
export function shrinkToBgra(rgba: Uint8Array | Uint8ClampedArray, w: number, h: number, max: number): { width: number; height: number; pixels: Uint8Array } {
  const s = Math.min(1, max / Math.max(w, h))
  const ow = Math.max(1, Math.round(w * s)), oh = Math.max(1, Math.round(h * s))
  const out = new Uint8Array(ow * oh * 4)
  for (let y = 0; y < oh; y++) {
    const y0 = Math.floor(y * h / oh), y1 = Math.max(y0 + 1, Math.floor((y + 1) * h / oh))
    for (let x = 0; x < ow; x++) {
      const x0 = Math.floor(x * w / ow), x1 = Math.max(x0 + 1, Math.floor((x + 1) * w / ow))
      let r = 0, g = 0, b = 0, a = 0
      for (let yy = y0; yy < y1; yy++) {
        let i = (yy * w + x0) * 4
        for (let xx = x0; xx < x1; xx++, i += 4) { r += rgba[i]!; g += rgba[i + 1]!; b += rgba[i + 2]!; a += rgba[i + 3]! }
      }
      const n = (x1 - x0) * (y1 - y0), o = (y * ow + x) * 4
      out[o] = Math.round(b / n); out[o + 1] = Math.round(g / n); out[o + 2] = Math.round(r / n); out[o + 3] = Math.round(a / n)
    }
  }
  return { width: ow, height: oh, pixels: out }
}

/** The most pixels a picture may claim (a 48 MP iPhone photo is about half): a file claiming more is refused before its
 *  memory is asked for, as each of up to 4 workers would need w × h × 4 bytes (review T-390 finding 3). */
export const MAX_PIXELS = 100_000_000
export function checkSize(w: number, h: number): void {
  if (!(w > 0 && h > 0 && w * h <= MAX_PIXELS)) throw new Error('too large')
}

async function decode(abs: string, max: number): Promise<{ width: number; height: number; pixels: Uint8Array }> {
  const images = new libheif.HeifDecoder().decode(await readFile(abs))
  try {
    const img = images.find(i => i.is_primary()) ?? images[0]
    if (!img) throw new Error('no picture')
    const w = img.get_width(), h = img.get_height()
    checkSize(w, h)
    const rgba = await new Promise<Uint8ClampedArray>((ok, fail) =>
      img.display({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }, d => d ? ok(d.data) : fail(new Error('decode failed'))))
    return shrinkToBgra(rgba, w, h, max)
  } finally {
    for (const i of images) i.free()
  }
}

// Only when started by the pool (vitest also runs test files in worker threads).
if (parentPort && workerData?.heic === true) {
  const port = parentPort
  port.on('message', async ({ id, abs, max }: HeicJob) => {
    try {
      const r = await decode(abs, max)
      port.postMessage({ id, ...r } satisfies HeicAnswer, [r.pixels.buffer as ArrayBuffer])
    } catch (e) {
      port.postMessage({ id, error: String((e as Error)?.message ?? e) } satisfies HeicAnswer)
    }
  })
}
