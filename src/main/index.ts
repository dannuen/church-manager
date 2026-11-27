import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
import { isLocalUrl, isAppPage } from './local-url'
import { loadSettings, saveSettings, hubChurches, hubAddChurch, hubLayout, hubSaveLayout, type Settings, type HubChurch } from './settings'
import { openPackage, createPackage, type ChurchPackage } from './package'
import { VaultStore } from './vault'
import { watchVault } from './watch'
import { noteName } from '../core/links'
import { validLayout, DEFAULT_LAYOUT, type Layout } from '../core/layout'
import { encodeError } from '../shared/errors'

let win: BrowserWindow | null = null
let settings: Settings = { hubDir: null, lastChurch: null }
// The open church. Its church.json `media` path is not used anywhere (it can point outside the package).
let current: { pkg: ChurchPackage; store: VaultStore; stop: () => void } | null = null
let creating: Promise<HubChurch | null> | null = null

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

async function listChurches(): Promise<HubChurch[]> {
  try { return await hubChurches(needHub()) } catch (e: any) {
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

const handlers: Record<string, (...a: any[]) => Promise<unknown>> = {
  settings: async () => settings,
  pickHub: async () => {
    const dir = await pickFolder('Chọn thư mục Hub')
    if (dir) await setSettings({ hubDir: dir })
    return dir
  },
  listChurches,
  // One create at a time: a double click must not make two churches.
  createChurch: (name: string) => (creating ??= (async () => {
    const hub = needHub()
    const parent = await pickFolder('Chọn nơi đặt Hội Thánh mới')
    if (!parent) return null
    await listChurches() // a broken Hub list stops here, before any folder is made
    const pkg = await openPackage(await createPackage(parent, String(name)))
    const entry: HubChurch = { id: pkg.info.id, name: pkg.info.name, dir: pkg.dir, archived: false }
    await hubAddChurch(hub, entry)
    return entry
  })().finally(() => { creating = null })),
  openChurch: async (id: string) => {
    const entry = (await listChurches()).find(c => c.id === id)
    if (!entry) throw new Error('not_a_package')
    const pkg = await openPackage(entry.dir)
    const store = new VaultStore(pkg.vaultDir)
    await store.load()
    current?.stop()
    const stop = watchVault(store, diff => win?.webContents.send('church:vault-change', diff))
    current = { pkg, store, stop }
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
  count: async (folder: string) => {
    const notes = needChurch().store.list(String(folder)).filter(f => f.note)
    return { n: notes.length, broken: notes.filter(f => f.note!.error).map(f => noteName(f.rel)).sort((a, b) => a.localeCompare(b, 'vi')) }
  }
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
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  win.on('closed', () => { win = null })
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  const file = join(__dirname, '../renderer/index.html')
  const start = !app.isPackaged && devUrl && isLocalUrl(devUrl) ? devUrl : pathToFileURL(file).href
  // Any other page would get window.church (T-44 finding 1): stay on the app page, open no extra windows.
  win.webContents.on('will-navigate', e => { if (!isAppPage(e.url, start)) e.preventDefault() })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  if (start === devUrl) win.loadURL(devUrl)
  else win.loadFile(file)
}

app.whenReady().then(async () => {
  settings = await loadSettings(settingsFile())
  createWindow()
})
app.on('window-all-closed', () => { current?.stop(); app.quit() })
