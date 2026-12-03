// read-only: sha256 + size + mtime of every file under the photo folder and the outside folder
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
const T = 'C:/Users/danng/AppData/Local/Temp/t129'
const walk = (d, o = []) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); e.isDirectory() ? walk(p, o) : o.push(p) } return o }
for (const p of [...walk(`${T}/church/Hội Thánh Ân Điển/Ảnh & Video`), ...walk(`${T}/outside`)])
  console.log(`${createHash('sha256').update(readFileSync(p)).digest('hex')}  ${statSync(p).size}  ${statSync(p).mtimeMs}  ${p.replace(T, '')}`)
