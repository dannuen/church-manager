// throwaway: put fake photos in the fake church and a hash list
import { mkdirSync, writeFileSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
const T = 'C:/Users/danng/AppData/Local/Temp/t129'
const media = `${T}/church/Hội Thánh Ân Điển/Ảnh & Video`
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
mkdirSync(`${media}/Người`, { recursive: true }); mkdirSync(`${T}/outside`, { recursive: true })
const mk = (p, extra = '') => writeFileSync(p, Buffer.concat([png, Buffer.from(extra)]))
mk(`${media}/trong-thu-muc.png`, 'a'); mk(`${media}/Người/Nguyễn Văn An.jpg`, 'b'); mk(`${media}/Người/Trần Thị Bé.PNG`, 'e')
writeFileSync(`${media}/ghi chú.txt`, 'not a photo'); writeFileSync(`${media}/tai-lieu.pdf`, '%PDF-1.4 fake')
mk(`${media}/` + "Bé Ngô NFD.png".normalize("NFD"), "c")
mk(`${T}/outside/ngoài.png`, 'd')
function walk(d, o = []) { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); e.isDirectory() ? walk(p, o) : o.push(p) } return o }
const lines = [...walk(media), ...walk(`${T}/outside`)].map(p => `${createHash('sha256').update(readFileSync(p)).digest('hex')}  ${statSync(p).size}  ${p}`)
writeFileSync(process.argv[2] ?? `${T}/hashes.txt`, lines.join('\n') + '\n'); console.log(lines.join('\n'))
