// Biên bản from photos (docs/plans/plan-8.md decision 12): the photos, one A4 page each, printed to one PDF by Chromium.
// No package: a hidden, sandboxed window with no script loads a temp HTML page of <img>s and printToPDF writes the PDF.
import { BrowserWindow } from 'electron'
import { mkdir, writeFile, link, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname, basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import { randomUUID } from 'node:crypto'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Writes `outAbs` (refused if it exists, also if it appears meanwhile). A photo that cannot be drawn: bad_photo, nothing written. */
export async function photosToPdf(photos: string[], outAbs: string): Promise<void> {
  const dir = join(tmpdir(), 'church-manager')
  await mkdir(dir, { recursive: true })
  const html = join(dir, `${randomUUID()}.html`)
  // image-orientation: from-image turns a sideways phone photo (EXIF Orientation) upright; object-fit keeps the whole page.
  await writeFile(html, `<!doctype html><html><head><meta charset="utf-8"><title>${esc(basename(outAbs, '.pdf'))}</title>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src file:; style-src 'unsafe-inline'">
<style>@page { size: A4; margin: 0 } html, body { margin: 0 }
img { display: block; width: 210mm; height: 297mm; object-fit: contain; image-orientation: from-image; break-after: page }
img:last-child { break-after: auto }</style></head>
<body>${photos.map(p => `<img src="${esc(pathToFileURL(p).href)}" alt="">`).join('')}</body></html>`)
  const win = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } })
  try {
    await win.loadFile(html) // resolves on did-finish-load, after the images have loaded or failed
    const widths: number[] = await win.webContents.executeJavaScript('[...document.images].map(i => i.naturalWidth)')
    const bad = widths.findIndex(w => !w)
    if (bad >= 0) throw Object.assign(new Error('bad_photo'), { notes: [basename(photos[bad]!)] })
    const pdf = await win.webContents.printToPDF({ pageSize: 'A4', printBackground: true, margins: { top: 0, bottom: 0, left: 0, right: 0 } })
    const tmp = join(dirname(outAbs), `.${randomUUID()}.tmp`) // the vault store never lists a .tmp file
    try {
      await writeFile(tmp, pdf, { flag: 'wx' })
      await link(tmp, outAbs) // fails with EEXIST if the target appeared meanwhile: never written over
    } catch (e: any) { throw e?.code === 'EEXIST' ? new Error('exists') : e } finally { await rm(tmp, { force: true }) }
  } finally {
    win.destroy()
    await rm(html, { force: true })
  }
}
