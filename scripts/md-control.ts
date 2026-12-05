// T-223: fails on hidden control characters (C0 except tab, CR, LF; DEL; C1 U+0080 to U+009F) in tracked .md files.
// A stray U+0082 once corrupted a path in QUICKSTART.md. Run: npx tsx scripts/md-control.ts (part of npm run check).
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const BAD = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g
const SKIP = ['evidence/', 'cook/', 'cook-archive/']

/** Every bad character in text as `line:col U+XXXX` (1-based). */
export function controlChars(text: string): string[] {
  const out: string[] = []
  text.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(BAD)) out.push(`${i + 1}:${m.index + 1} U+${m[0].charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`)
  })
  return out
}

/** Tracked .md paths the check reads (repo-relative, forward slashes). */
export function mdFiles(cwd = process.cwd()): string[] {
  return execFileSync('git', ['ls-files', '-z', '--', '*.md'], { cwd, encoding: 'utf8' })
    .split('\0').filter((f) => f && !SKIP.some((s) => f.startsWith(s)))
}

if (/md-control\.ts$/.test(process.argv[1] ?? '')) {
  const bad = mdFiles().flatMap((f) => controlChars(readFileSync(f, 'utf8')).map((hit) => `${f}:${hit}`))
  if (bad.length) { console.error(`Control characters in .md files:\n${bad.join('\n')}`); process.exit(1) }
  console.log('md-control: no control characters in tracked .md files')
}
