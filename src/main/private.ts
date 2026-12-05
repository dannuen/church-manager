// Private notes: plain text in <Hub>/private/<church id>/<rel>, never in the church package (PLAN "Private notes").
import { readFile, writeFile, rename, unlink, mkdir, appendFile, stat } from 'node:fs/promises'
import { dirname, join, basename } from 'node:path'
import { randomUUID } from 'node:crypto'
import { checkNotePath, checkName } from './writer'

const pad = (n: number) => String(n).padStart(2, '0')

/** Refuses `..`, absolute paths, the names the vault refuses, and a church id that is not plain letters, digits, `_` or `-`. */
export function privatePath(hubDir: string, churchId: string, rel: string): string {
  if (!/^[\w-]+$/.test(churchId)) throw new Error('bad_path')
  const p = checkNotePath(rel)
  checkName(p) // the same bad_name / bad_path as vault paths (T-70 finding 3)
  return join(hubDir, 'private', churchId, ...p.split('/'))
}

// The Hub log line names the note only, never its text.
async function hubLog(hubDir: string, text: string, now: Date): Promise<void> {
  const file = join(hubDir, '_log', `${now.getFullYear()}-${pad(now.getMonth() + 1)}.md`)
  await mkdir(dirname(file), { recursive: true })
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
  await appendFile(file, `- ${stamp} · ${text}\n`, 'utf8')
}

/** The private text for a note; '' when there is none. */
export async function readPrivate(hubDir: string, churchId: string, rel: string): Promise<string> {
  try { return await readFile(privatePath(hubDir, churchId, rel), 'utf8') } catch (e: any) { if (e.code === 'ENOENT') return ''; throw e }
}

/**
 * Atomic (temp file + rename). Empty text writes an empty file: nothing is deleted.
 * `before`: the text the screen read ('' for none); a file that differs was edited outside, so note_changed (T-77). Undefined: no check.
 */
export async function savePrivate(hubDir: string, churchId: string, rel: string, text: string, now = new Date(), before?: string): Promise<void> {
  const file = privatePath(hubDir, churchId, rel)
  if (before !== undefined && await readFile(file, 'utf8').catch((e: any) => { if (e.code === 'ENOENT') return ''; throw e }) !== before) throw new Error('note_changed')
  await mkdir(dirname(file), { recursive: true })
  const tmp = join(dirname(file), `.${basename(file)}.${randomUUID()}.tmp`)
  try {
    await writeFile(tmp, String(text), { encoding: 'utf8', flag: 'wx' })
    await rename(tmp, file)
  } catch (e) { await unlink(tmp).catch(() => {}); throw e }
  await hubLog(hubDir, `Sửa ghi chú riêng: ${checkNotePath(rel)}`, now)
}

/** After a note rename (docs/plans/plan-3.md decision 7): moves its private file when there is one and nothing is at the new place. */
export async function movePrivate(hubDir: string, churchId: string, oldRel: string, newRel: string, now = new Date()): Promise<boolean> {
  const from = privatePath(hubDir, churchId, oldRel), to = privatePath(hubDir, churchId, newRel)
  const there = (p: string) => stat(p).then(() => true, () => false)
  // shortcut: a file made at `to` between the check and the rename would be replaced; only the app writes here.
  if (!await there(from) || (from.toLowerCase() !== to.toLowerCase() && await there(to))) return false
  await mkdir(dirname(to), { recursive: true })
  await rename(from, to)
  await hubLog(hubDir, `Đổi tên ghi chú riêng: ${checkNotePath(oldRel)} → ${checkNotePath(newRel)}`, now)
  return true
}
