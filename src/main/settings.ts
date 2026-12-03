import { readFile, writeFile, rename, mkdir, unlink, copyFile, constants } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { Layout } from '../core/layout'

export type Settings = { hubDir: string | null; lastChurch: string | null }
export type HubChurch = { id: string; name: string; dir: string; archived: boolean }

// Write to a temp file, then rename over the old one, so a crash never leaves half a file.
export async function writeJson(file: string, value: unknown): Promise<void> {
  await mkdir(dirname(file), { recursive: true })
  const tmp = `${file}.${randomUUID()}.tmp`
  await writeFile(tmp, JSON.stringify(value, null, 2) + '\n', 'utf8')
  try { await rename(tmp, file) } catch (e) { await unlink(tmp).catch(() => {}); throw e }
}

async function readJson(file: string): Promise<unknown> {
  try { return JSON.parse(await readFile(file, 'utf8')) } catch (e: any) { if (e.code === 'ENOENT') return undefined; throw e }
}

const strOrNull = (v: unknown) => (typeof v === 'string' ? v : null)

// The settings file is the app's own; a missing or broken one starts again from the defaults.
export async function loadSettings(file: string): Promise<Settings> {
  const s: any = await readJson(file).catch(() => undefined)
  return { hubDir: strOrNull(s?.hubDir), lastChurch: strOrNull(s?.lastChurch) }
}

export const saveSettings = (file: string, s: Settings): Promise<void> => writeJson(file, s)

const listFile = (hub: string) => join(hub, '_app', 'churches.json')

export async function hubChurches(hubDir: string): Promise<HubChurch[]> {
  const list = await readJson(listFile(hubDir))
  if (list === undefined) return []
  if (!Array.isArray(list)) throw new Error('bad_list') // never treat a file we do not understand as empty: the next save would wipe it
  return list
}

let hubQueue: Promise<unknown> = Promise.resolve()
// Hub file changes run one after another, so two at once never read the same old file.
function queued<T>(work: () => Promise<T>): Promise<T> {
  const run = hubQueue.then(work)
  hubQueue = run.catch(() => {})
  return run
}

// Adds the church, or replaces the entry with the same id. Also makes the empty private/ folder.
export function hubAddChurch(hubDir: string, entry: HubChurch): Promise<void> {
  return queued(async () => {
    await mkdir(join(hubDir, 'private'), { recursive: true })
    const list = (await hubChurches(hubDir)).filter(c => c.id !== entry.id)
    await writeJson(listFile(hubDir), [...list, entry])
  })
}

// The id comes from church.json, which can be edited outside the app: keep it from naming another path.
function hubFile(hubDir: string, folder: string, id: string): string {
  if (!/^[\w-]+$/.test(id)) throw new Error('bad_path')
  return join(hubDir, '_app', folder, `${id}.json`)
}
const layoutFile = (hubDir: string, id: string) => hubFile(hubDir, 'layouts', id)

export async function hubLayout(hubDir: string, id: string): Promise<Layout | null> {
  const l: any = await readJson(layoutFile(hubDir, id))
  return Array.isArray(l?.tiles) ? l : null
}

export async function hubSaveLayout(hubDir: string, id: string, layout: Layout): Promise<void> {
  await writeJson(layoutFile(hubDir, id), layout)
}

export type ChurchSettings = { values: Record<string, unknown>; movedTo: string | null }

const pad = (n: number) => String(n).padStart(2, '0')
const stamp = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`

// A per-church settings file that is not a JSON object is moved aside (never overwritten), byte for byte (plan 6 decision 6).
async function readChurchSettings(file: string, id: string): Promise<ChurchSettings> {
  let text: string
  try { text = await readFile(file, 'utf8') } catch (e: any) { if (e.code === 'ENOENT') return { values: {}, movedTo: null }; throw e }
  try {
    const v = JSON.parse(text.replace(/^\uFEFF/, '')) // a BOM some Windows editors add is not a broken file (T-187 finding 2)
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) return { values: v, movedTo: null }
  } catch { /* broken JSON: moved aside below */ }
  const base = `${id}.broken-${stamp(new Date())}`
  for (let k = 1; ; k++) {
    const name = k === 1 ? `${base}.json` : `${base} (${k}).json`
    try { await copyFile(file, join(dirname(file), name), constants.COPYFILE_EXCL) } catch (e: any) { if (e.code === 'EEXIST') continue; throw e }
    await unlink(file)
    return { values: {}, movedTo: name }
  }
}

/** `<Hub>/_app/settings/<id>.json`: missing gives `{}`; a broken file is moved aside and `movedTo` names the new file. */
export function hubChurchSettings(hubDir: string, id: string): Promise<ChurchSettings> {
  return queued(() => readChurchSettings(hubFile(hubDir, 'settings', id), id))
}

/** Merges `patch` over the top-level keys (unknown keys stay) and writes atomically. */
export function hubSaveChurchSettings(hubDir: string, id: string, patch: Record<string, unknown>): Promise<void> {
  return queued(async () => {
    const file = hubFile(hubDir, 'settings', id)
    await writeJson(file, { ...(await readChurchSettings(file, id)).values, ...patch })
  })
}
