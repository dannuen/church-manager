// Files the screens may show through church-file:// (docs/plans/plan-8.md decisions 1 and 3). Read only: nothing here writes.
import { realpath } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { Readable } from 'node:stream'
import { join, relative, isAbsolute, extname, sep } from 'node:path'

export type FileRoots = { vault: string; media: string | null; cache: string | null }

// Only types that cannot run code (no HTML, no SVG, no scripts).
const TYPES: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp'
}
const SKIP = new Set(['.obsidian', '.git', '.trash'])
const DOCS = 'Tài liệu'

/** True when `p` is `root` itself or inside it (by the text of the paths). */
export const within = (root: string, p: string): boolean => {
  const r = relative(root, p)
  return !r.startsWith('..') && !isAbsolute(r)
}

/** The file a church-file:// address names, or null when it is refused or missing. */
export async function resolveChurchFile(roots: FileRoots, url: string): Promise<string | null> {
  let u: URL
  try { u = new URL(url) } catch { return null }
  if (u.protocol !== 'church-file:') return null
  const parts: string[] = []
  for (const raw of u.pathname.split('/').slice(1)) {
    let p: string
    try { p = decodeURIComponent(raw) } catch { return null }
    if (!p || p === '.' || p === '..' || /[\\/:\x00-\x1f\x7f]/.test(p)) return null
    p = p.normalize('NFC')
    if (SKIP.has(p.toLowerCase())) return null // Windows folder names ignore letter case: .GIT is .git
    parts.push(p)
  }
  const name = parts.at(-1)
  if (!name || name.endsWith('.tmp') || !TYPES[extname(name).slice(1).toLowerCase()]) return null
  let root: string | null
  if (u.host === 'vault') {
    if (parts[0] !== DOCS || parts.length < 2) return null // only Tài liệu/ in this Goal
    root = join(roots.vault, DOCS); parts.shift()
  } else if (u.host === 'media') root = roots.media
  else if (u.host === 'cache') root = parts.length === 1 && /^[0-9a-f]{40}\.png$/.test(name) ? roots.cache : null
  else return null
  if (!root) return null
  const p = join(root, ...parts)
  if (!within(root, p) || p === root) return null
  try {
    // For Tài liệu/ the bound is Tài liệu under the REAL vault, so a Tài liệu that is itself a junction (to outside, or to
    // another vault folder) is refused, and so is a junction inside it to another vault folder (reviews T-294, T-297).
    const [realRoot, real] = await Promise.all([u.host === 'vault' ? realpath(roots.vault).then(v => join(v, DOCS)) : realpath(root), realpath(p)])
    if (!within(realRoot, real) || real === realRoot) return null // a junction or symlink pointing out is refused
    // The real path names hidden folders reached under another name: a short name (GIT~1) or a junction (review T-297).
    return relative(realRoot, real).split(sep).some(s => SKIP.has(s.toLowerCase())) ? null : p
  } catch { return null }
}

/** The church-file:// answer: GET only; a refused or missing file is 404 with an empty body. Never touches the network. */
export async function serveChurchFile(roots: FileRoots | null, req: Request): Promise<Response> {
  if (req.method !== 'GET') return new Response(null, { status: 405 })
  const file = roots && await resolveChurchFile(roots, req.url)
  if (!file) return new Response(null, { status: 404 })
  return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, {
    headers: { 'Content-Type': TYPES[extname(file).slice(1).toLowerCase()]!, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' }
  })
}
