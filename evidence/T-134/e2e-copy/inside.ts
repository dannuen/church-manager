// The people tile's number: Inside people (status group `trong`), read from disk with the app's own rules.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseNote } from '../../../src/core/note'
import { parsePerson, isInside } from '../../../src/core/people'
import { readStatusLists } from '../../../src/core/lists'

export async function insideCount(vault: string): Promise<number> {
  const dir = join(vault, 'Người'), lists = readStatusLists(undefined)
  let n = 0
  for (const f of await readdir(dir)) {
    if (!f.endsWith('.md')) continue
    const note = parseNote(await readFile(join(dir, f), 'utf8'))
    if (isInside(parsePerson({ rel: `Người/${f}`, name: f.slice(0, -3), data: note.data, body: note.body, error: note.error, mtimeMs: 0 }, lists))) n++
  }
  return n
}
