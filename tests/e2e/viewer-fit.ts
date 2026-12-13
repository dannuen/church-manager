// The photo viewer kept inside the window (review T-372; CONSTITUTION 14, plan 9 decision 14): shared by photos.spec and
// fullscreen.spec. Fake photos of any shape are made from the fixture by Electron's own nativeImage (no package).
import type { ElectronApplication, Page } from './app'

/** The fixture JPEG stretched to w x h pixels. */
export async function sizedJpeg(app: ElectronApplication, jpeg: Buffer, w: number, h: number): Promise<Buffer> {
  const b64 = await app.evaluate(({ nativeImage }, [b, w, h]) =>
    nativeImage.createFromBuffer(Buffer.from(b, 'base64')).resize({ width: w, height: h }).toJPEG(80).toString('base64'), [jpeg.toString('base64'), w, h] as const)
  return Buffer.from(b64, 'base64')
}

/** The window's page set to w x h CSS pixels: the content at half size, zoomed out by half, so any screen can hold it. */
export async function setPageSize(app: ElectronApplication, win: Page, w: number, h: number): Promise<void> {
  await app.evaluate(({ BrowserWindow }, [w, h]) => {
    const bw = BrowserWindow.getAllWindows()[0]
    if (bw.isMaximized()) bw.unmaximize()
    bw.setContentSize(w / 2, h / 2)
    bw.webContents.setZoomFactor(0.5)
  }, [w, h] as const)
  await win.waitForFunction(([w, h]) => Math.abs(innerWidth - w) <= 1 && Math.abs(innerHeight - h) <= 1, [w, h] as const)
  await win.waitForTimeout(100)
}

/** What is wrong with the open viewer at this size; [] when the whole photo or video, the name, the counter and every
 *  button are inside the window, nothing scrolls, the picture is no larger than its own pixels and, when it is larger
 *  than the room it has, it fills that room's width or height. */
export async function viewerFit(win: Page): Promise<string[]> {
  await win.waitForFunction(() => {
    const m = document.querySelector('dialog.viewer img, dialog.viewer video') as HTMLImageElement | HTMLVideoElement | null
    return m instanceof HTMLImageElement ? m.complete && m.naturalWidth > 0 : m instanceof HTMLVideoElement ? m.videoWidth > 0 : false
  })
  return win.evaluate(() => {
    const d = document.querySelector('dialog.viewer') as HTMLDialogElement
    const W = innerWidth, H = innerHeight, out: string[] = []
    const at = `at ${W}x${H}`
    if (d.scrollHeight > d.clientHeight + 1) out.push(`${at}: the viewer scrolls down (${d.scrollHeight} > ${d.clientHeight})`)
    if (d.scrollWidth > d.clientWidth + 1) out.push(`${at}: the viewer scrolls sideways (${d.scrollWidth} > ${d.clientWidth})`)
    for (const e of d.querySelectorAll<HTMLElement>('img, video, .viewer-name, .viewer-date, button')) {
      const r = e.getBoundingClientRect()
      if (r.top < -1 || r.left < -1 || r.bottom > H + 1 || r.right > W + 1)
        out.push(`${at}: ${e.tagName}.${e.className || e.getAttribute('aria-label')} runs out of the window (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)})`)
    }
    const m = d.querySelector('img, video') as HTMLImageElement | HTMLVideoElement
    const nw = m instanceof HTMLImageElement ? m.naturalWidth : m.videoWidth, nh = m instanceof HTMLImageElement ? m.naturalHeight : m.videoHeight
    const r = m.getBoundingClientRect()
    if (r.width > nw + 1 || r.height > nh + 1) out.push(`${at}: ${nw}x${nh} shown blown up at ${Math.round(r.width)}x${Math.round(r.height)}`)
    const st = d.querySelector('.viewer-stage') as HTMLElement, s = getComputedStyle(st), sr = st.getBoundingClientRect()
    const roomW = sr.width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), roomH = sr.height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)
    if ((nw > roomW || nh > roomH) && r.width < roomW - 2 && r.height < roomH - 2)
      out.push(`${at}: ${nw}x${nh} shown at ${Math.round(r.width)}x${Math.round(r.height)}, smaller than its room ${Math.round(roomW)}x${Math.round(roomH)}`)
    return out
  })
}
