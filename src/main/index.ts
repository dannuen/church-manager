import { app, BrowserWindow, dialog, ipcMain, screen, protocol, session, shell, nativeImage } from 'electron'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
import { isLocalUrl, isAppPage, isWebLink } from './local-url'
import { loadSettings, saveSettings, hubChurches, hubAddChurch, hubLayout, hubSaveLayout, hubChurchSettings, hubSaveChurchSettings, type Settings, type HubChurch } from './settings'
import { openPackage, createPackage, mediaInside, type ChurchPackage } from './package'
import { serveChurchFile, docFiles, thumb, openDoc, copyIn, trashDocument, makeBienBan, trashBienBan } from './files'
import { photosToPdf } from './pdf'
import { VaultStore } from './vault'
import { watchVault } from './watch'
import { saveNote, createNote, writeMany, renameNote, listNotes, checkNotePath, flushLog, log } from './writer'
import { readPrivate, savePrivate, movePrivate } from './private'
import { pickPhoto } from './photo'
import { trashRoster } from './roster'
import { PhotoLibrary, HeicPool, photoThumb, photoView, windowsDriveType } from './photos'
import heicWorker from './heic-worker?modulePath'
import { noteName } from '../core/links'
import { validLayout, DEFAULT_LAYOUT, type Layout } from '../core/layout'
import { encodeError } from '../shared/errors'

// The program that started the app may be gone, so nobody reads its log lines: that is no reason for an error box (T-275).
for (const s of [process.stdout, process.stderr]) s.on('error', (e: NodeJS.ErrnoException) => { if (e.code !== 'EPIPE') throw e })

// End-to-end runs pin the display scale (playwright.config.ts sets it), so layout tests do not depend on this PC's
// Windows scaling. A spec that passes its own --force-device-scale-factor keeps it.
const pinScale = process.env['CM_E2E_SCALE']
if (pinScale && !app.commandLine.hasSwitch('force-device-scale-factor')) app.commandLine.appendSwitch('force-device-scale-factor', pinScale)

// End-to-end runs keep the window beyond the screen edge and never take the focus, so they do not get in the way of
// the person at this PC (playwright.config.ts sets it). Chromium stops drawing a window it thinks is covered: not here.
const offScreen = process.env['CM_E2E_OFFSCREEN'] === '1'
if (offScreen) app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion')

let win: BrowserWindow | null = null
let settings: Settings = { hubDir: null, lastChurch: null }
// The open church. `media` is its photo folder, or null when church.json `media` points outside the church folder
// (docs/plans/plan-8.md decision 3): then nothing there is shown or picked.
let current: { pkg: ChurchPackage; store: VaultStore; stop: () => void; media: string | null } | null = null
let creating: Promise<HubChurch | null> | null = null
// The open church's album (docs/plans/plan-9.md decision 9), made on the first photos call; dropped when the church changes.
let photoLib: PhotoLibrary | null = null
// The .heic decoders (plan 9 decision 12): started on the first .heic job, ended when the church closes.
let heicPool: HeicPool | null = null

// Where a first church goes without asking for any folder: the user's own folder, because Documents is often inside OneDrive.
// End-to-end runs set their own (CONSTITUTION 13).
const homeHub = () => join(process.env['CM_E2E_HOME'] ?? app.getPath('home'), 'Church Manager')
const settingsFile = () => join(app.getPath('userData'), 'settings.json')
const setSettings = async (s: Partial<Settings>) => { settings = { ...settings, ...s }; await saveSettings(settingsFile(), settings) }

function needHub(): string {
  if (!settings.hubDir) throw new Error('no_hub') // the screens only offer these actions after a Hub is picked
  return settings.hubDir
}
function needChurch() {
  if (!current) throw new Error('no_church')
  return current
}

async function listChurches(hub = needHub()): Promise<HubChurch[]> {
  try { return await hubChurches(hub) } catch (e: any) {
    if (e instanceof SyntaxError) throw new Error('bad_list') // broken JSON is a broken list too (PLAN error table)
    throw e
  }
}

async function pickFolder(title: string): Promise<string | null> {
  const r = await dialog.showOpenDialog(win!, { title, properties: ['openDirectory', 'createDirectory'] })
  return r.canceled || !r.filePaths[0] ? null : r.filePaths[0]
}

// Layout file from the vault (the church's own default); a missing or broken file gives DEFAULT_LAYOUT.
async function churchDefault(pkg: ChurchPackage): Promise<Layout> {
  try { return validLayout(JSON.parse(await readFile(join(pkg.vaultDir, '_app', 'layout.json'), 'utf8'))) ?? DEFAULT_LAYOUT } catch { return DEFAULT_LAYOUT }
}

const pickedPhotos = new Set<string>() // paths pickPhotos returned (decision 12)
const handlers: Record<string, (...a: any[]) => Promise<unknown>> = {
  settings: async () => ({ ...settings, homeHub: homeHub() }),
  pickHub: async () => {
    const dir = await pickFolder('Chọn thư mục Hub')
    if (dir) await setSettings({ hubDir: dir })
    return dir
  },
  listChurches: () => listChurches(),
  // One create at a time: a double click must not make two churches.
  createChurch: (name: string) => (creating ??= (async () => {
    const hub = settings.hubDir ?? homeHub()
    const parent = hub === homeHub() ? hub : await pickFolder('Chọn nơi đặt Hội Thánh mới')
    if (!parent) return null
    await listChurches(hub) // a broken Hub list stops here, before any folder is made
    const pkg = await openPackage(await createPackage(parent, String(name)))
    const entry: HubChurch = { id: pkg.info.id, name: pkg.info.name, dir: pkg.dir, archived: false }
    await hubAddChurch(hub, entry)
    if (!settings.hubDir) await setSettings({ hubDir: hub })
    return entry
  })().finally(() => { creating = null })),
  openChurch: async (id: string) => {
    const entry = (await listChurches()).find(c => c.id === id)
    if (!entry) throw new Error('not_a_package')
    const pkg = await openPackage(entry.dir)
    const media = await mediaInside(pkg) ? pkg.mediaDir : null
    const store = new VaultStore(pkg.vaultDir)
    await store.load()
    if (current) { current.stop(); await flushLog(current.store) }
    photoLib?.stop(); photoLib = null // its running scan stops at the next file and sends nothing
    heicPool?.close(); heicPool = null
    const stop = watchVault(store, diff => win?.webContents.send('church:vault-change', diff))
    current = { pkg, store, stop, media }
    await setSettings({ lastChurch: id })
    return { info: pkg.info }
  },
  layout: async () => {
    const { pkg } = needChurch()
    const mine = await hubLayout(needHub(), pkg.info.id).catch(() => null) // broken or bad id: use the church default
    return validLayout(mine) ?? churchDefault(pkg)
  },
  saveLayout: async (l: unknown) => {
    const layout = validLayout(l)
    if (!layout) throw new Error('bad_layout')
    await hubSaveLayout(needHub(), needChurch().pkg.info.id, layout)
  },
  resetLayout: async () => churchDefault(needChurch().pkg),
  churchSettings: async () => hubChurchSettings(needHub(), needChurch().pkg.info.id),
  saveChurchSettings: async (patch: unknown) => {
    if (typeof patch !== 'object' || patch === null || Array.isArray(patch)) throw new Error('bad_settings')
    await hubSaveChurchSettings(needHub(), needChurch().pkg.info.id, patch as Record<string, unknown>)
  },
  count: async (folder: string) => {
    const notes = needChurch().store.list(String(folder)).filter(f => f.note)
    return { n: notes.length, broken: notes.filter(f => f.note!.error).map(f => noteName(f.rel)).sort((a, b) => a.localeCompare(b, 'vi')) }
  },
  notes: async (folder: string) => listNotes(needChurch().store, String(folder)),
  saveNote: (rel: string, data: Record<string, unknown>, body: string, logText: string, mtimeMs: number | null) => saveNote(needChurch().store, rel, data, String(body), String(logText), mtimeMs),
  createNote: (rel: string, data: Record<string, unknown>, body: string, logText: string) => createNote(needChurch().store, rel, data, String(body), String(logText)),
  saveMany: async (items: { rel: string; data: Record<string, unknown>; body: string; mtimeMs: number | null }[], logText: string) => {
    if (!Array.isArray(items)) throw new Error('bad_path')
    // A missing mtimeMs counts as "the screen saw no file": refused when a file is there (T-77).
    return writeMany(needChurch().store, items.map(it => ({ rel: it?.rel, data: it?.data ?? {}, body: String(it?.body ?? ''), mtimeMs: typeof it?.mtimeMs === 'number' ? it.mtimeMs : null })), String(logText))
  },
  renameNote: async (oldRel: string, newRel: string) => {
    const { store, pkg } = needChurch()
    const hub = needHub()
    const from = checkNotePath(oldRel), to = checkNotePath(newRel)
    // The private note follows even when some links could not be fixed: the vault file has moved either way.
    const follow = () => movePrivate(hub, pkg.info.id, from, to).catch(e => console.error('movePrivate', e))
    try {
      const changed = await renameNote(store, from, to)
      await follow()
      return changed
    } catch (e: any) {
      if (e?.message === 'links_not_fixed') await follow()
      throw e
    }
  },
  backlinks: async (name: string) => needChurch().store.backlinks(String(name)),
  readPrivate: async (rel: string) => readPrivate(needHub(), needChurch().pkg.info.id, rel),
  savePrivate: async (rel: string, text: string, before: string) => savePrivate(needHub(), needChurch().pkg.info.id, rel, String(text), new Date(), String(before ?? '')),
  mediaDir: async () => needChurch().media,
  pickPhoto: async () => {
    const { media } = needChurch()
    if (!media) throw new Error('media_outside') // before any dialog opens
    return pickPhoto(media, o => dialog.showOpenDialog(win!, o))
  },
  // Tài liệu (docs/plans/plan-8.md decisions 6 to 9). `shell.openPath` and `shell.trashItem` are looked up at call time,
  // so the e2e tests can replace them and nothing opens and no Recycle Bin fills during tests.
  files: async (folder: string) => docFiles(needChurch().store, folder),
  thumb: (rel: string) => thumb(needChurch().store, rel, fileRoots()?.cache ?? null, async abs => {
    const img = await nativeImage.createThumbnailFromPath(abs, { width: 320, height: 420 })
    return img.isEmpty() ? null : img.toPNG()
  }),
  openFile: (rel: string) => openDoc(needChurch().store, rel, p => shell.openPath(p)),
  // Thêm tệp… (decision 8, T-303): only the paths the dialog returned, [] on cancel; the page passes them to copyIn, whose
  // rules hold for both ways in. Called as dialog.showOpenDialog so the e2e test can replace it.
  pickDocuments: async () => {
    needChurch()
    const r = await dialog.showOpenDialog(win!, { title: 'Thêm tệp vào Tài liệu', properties: ['openFile', 'multiSelections'] })
    return r.canceled ? [] : r.filePaths
  },
  copyIn: (paths: string[], group: string) => copyIn(needChurch().store, paths, group),
  trashDocument: (rel: string) => trashDocument(needChurch().store, rel, p => shell.trashItem(p)),
  // Thêm biên bản (decision 12): main remembers the photos the dialog returned; makeBienBan reads no other file.
  pickPhotos: async () => {
    needChurch()
    const r = await dialog.showOpenDialog(win!, { title: 'Chọn ảnh các trang biên bản', properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Ảnh', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp'] }] })
    if (r.canceled) return []
    for (const p of r.filePaths) pickedPhotos.add(p)
    return r.filePaths
  },
  makeBienBan: (month: string, photos: string[]) => makeBienBan(needChurch().store, month, photos, pickedPhotos, photosToPdf),
  // Xoá biên bản (decision 15): shell.trashItem looked up at call time, so the e2e test can replace it.
  trashBienBan: (month: string, confirm: string) => trashBienBan(needChurch().store, month, confirm, p => shell.trashItem(p)),
  // A web video link (plan 9 decision 5): the pastor's own browser; the app itself opens no connection. shell.openExternal
  // is looked up at call time, so the e2e test can replace it.
  openWeb: async (url: unknown) => {
    if (!isWebLink(url)) throw new Error('bad_link')
    await shell.openExternal(url)
  },
  // Ảnh & Video (plan 9 decisions 9 and 11): read only there; the list and the previews live in the Hub cache.
  photos: async () => photoLibrary().photos(),
  rescanPhotos: async () => photoLibrary().rescan(),
  photoThumb: async (rel: unknown) => photoThumb(needMedia(), rel, fileRoots()?.cache ?? null, async (abs, kind) => {
    if (kind === 'heic') return heicJpeg(abs, 320, 80)
    const img = await nativeImage.createThumbnailFromPath(abs, { width: 320, height: 320 })
    return img.isEmpty() ? null : img.toPNG()
  }),
  photoView: async (rel: unknown) => photoView(needMedia(), rel, fileRoots()?.cache ?? null, abs => heicJpeg(abs, 2560, 85)),
  // Xoá ảnh (plan 9 decision 15): shell.trashItem looked up at call time, so the e2e tests can replace it.
  trashPhotos: async (rels: unknown) => {
    const { store } = needChurch()
    return photoLibrary().trash(rels, { trash: p => shell.trashItem(p), log: lines => log(store, lines, new Date()), driveType: windowsDriveType })
  },
  // Lịch phục vụ (plan 10a "Main and bridge", T-413): shell.trashItem looked up at call time, so the e2e tests can replace it.
  trashRoster: async (rels: unknown, mode: unknown, logText: unknown) =>
    trashRoster(needChurch().store, rels, mode, logText, { trash: p => shell.trashItem(p), driveType: windowsDriveType, tmp: join(app.getPath('temp'), 'church-manager') }),
  // Xếp vào album (plan 9 decision 16): only inside Ảnh & Video, never over a file, one log line per moved file.
  movePhotos: async (rels: unknown, album: unknown) => {
    const { store } = needChurch()
    return photoLibrary().move(rels, album, { log: lines => log(store, lines, new Date()) })
  }
}

function needMedia(): string {
  const { media } = needChurch()
  if (!media) throw new Error('media_outside')
  return media
}

// A .heic decoded in a worker (never in main), then a JPEG of it by Electron; null when there is no picture. A decode
// error throws: photos.ts remembers it as broken, except HeicClosed (the church changed meanwhile; review T-390).
async function heicJpeg(abs: string, max: number, quality: number): Promise<Uint8Array | null> {
  const b = await (heicPool ??= new HeicPool(heicWorker)).decode(abs, max)
  const img = nativeImage.createFromBitmap(Buffer.from(b.pixels.buffer, b.pixels.byteOffset, b.pixels.byteLength), { width: b.width, height: b.height })
  return img.isEmpty() ? null : img.toJPEG(quality)
}

function photoLibrary(): PhotoLibrary {
  const media = needMedia()
  if (!photoLib) {
    const dir = hubCache(), lib: PhotoLibrary = new PhotoLibrary(media, dir && join(dir, 'photos.json'), e => {
      if (photoLib === lib) win?.webContents.send('church:photos', e)
    })
    photoLib = lib
  }
  return photoLib
}

for (const [name, fn] of Object.entries(handlers))
  ipcMain.handle(`church:${name}`, async (_e, ...args) => {
    try { return await fn(...args) } catch (e) {
      console.error(`church:${name}`, e) // the full error stays in the console; the screen gets only a code
      throw encodeError(e)
    }
  })

function createWindow(): void {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Church Manager',
    ...(offScreen && { show: false, x: -20_000, y: 0, focusable: false, skipTaskbar: true, frame: false, thickFrame: false, width: 1258, height: 718 }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  win.on('closed', () => { win = null })
  // The page holds typed text or a layout not yet saved (Frame.svelte `beforeunload`): ask before X, Alt+F4 or Ctrl+R drops it.
  win.webContents.on('will-prevent-unload', e => {
    const pick = dialog.showMessageBoxSync(win!, {
      type: 'question', title: 'Church Manager', message: 'Bỏ thay đổi chưa lưu?',
      detail: 'Bạn có thay đổi chưa lưu. Nếu rời đi bây giờ, thay đổi đó sẽ mất.',
      buttons: ['Ở lại', 'Bỏ và rời đi'], defaultId: 0, cancelId: 0, noLink: true
    })
    if (pick === 1) e.preventDefault() // prevents the page's "stay", so the window closes
  })
  if (offScreen) {
    // No frame: Windows measures it wrongly out there. 1258 × 718 is the page inside a framed 1280 × 800 window.
    // A real maximize would bring the window back onto the screen: take the same size where it is.
    const w = win, area = screen.getPrimaryDisplay().workAreaSize
    w.maximize = () => w.setContentSize(area.width, area.height - 52) // 52: title bar and menu
    w.showInactive()
  }
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  const file = join(__dirname, '../renderer/index.html')
  const start = !app.isPackaged && devUrl && isLocalUrl(devUrl) ? devUrl : pathToFileURL(file).href
  // Any other page would get window.church (T-44 finding 1): stay on the app page, open no extra windows.
  win.webContents.on('will-navigate', e => { if (!isAppPage(e.url, start)) e.preventDefault() })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  // A frame (a PDF, which can hold links) may only show church files; Chromium's own PDF viewer draws itself in a
  // frame of its built-in extension (seen in T-273's probe). The network is closed below either way.
  win.webContents.on('will-frame-navigate', e => {
    if (!e.isMainFrame && !e.url.startsWith('church-file:') && !e.url.startsWith(PDF_VIEWER)) e.preventDefault()
  })
  if (start === devUrl) win.loadURL(devUrl)
  else win.loadFile(file)
}

// Before ready (docs/plans/plan-8.md decision 1).
protocol.registerSchemesAsPrivileged([{ scheme: 'church-file', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }])
const PDF_VIEWER = 'chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai/'

// The roots church-file:// may serve from: Tài liệu/ in the vault, the media folder when inside, the Hub thumbnails.
function fileRoots() {
  if (!current) return null
  const dir = hubCache()
  return { vault: current.pkg.vaultDir, media: current.media, cache: dir && join(dir, 'thumbs') }
}

// The open church's folder in the Hub cache (<Hub>/cache/<church id>): thumbnails, previews and photos.json. Null without a Hub.
function hubCache(): string | null {
  const id = current?.pkg.info.id
  return settings.hubDir && id && /^[\w-]+$/.test(id) ? join(settings.hubDir, 'cache', id) : null
}

app.whenReady().then(async () => {
  protocol.handle('church-file', req => serveChurchFile(fileRoots(), req))
  // No page, frame or PDF opens a network connection (decision 4); only the dev reload server, when not packaged.
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (d, done) =>
    done({ cancel: !(!app.isPackaged && isLocalUrl(d.url.replace(/^ws/, 'http'))) }))
  settings = await loadSettings(settingsFile())
  // Lost settings must not look like lost churches: find the ones already in the usual place.
  if (!settings.hubDir && (await hubChurches(homeHub()).catch(() => [])).length) settings.hubDir = homeHub()
  createWindow()
})
app.on('window-all-closed', () => app.quit())
// Not in window-all-closed: Cmd+Q on a Mac (and File > Exit) quits without that event.
app.on('will-quit', e => {
  if (!current) return
  e.preventDefault()
  const { store, stop } = current
  current = null
  photoLib?.stop(); photoLib = null
  heicPool?.close(); heicPool = null
  stop()
  flushLog(store).finally(() => setImmediate(() => app.quit())) // a quit() called before this event is over is ignored
})
