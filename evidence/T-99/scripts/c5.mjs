import { setup, launch, openPerson, PEOPLE, VAULT, PKG, HUB, EV } from './lib.mjs'
import { readFile, writeFile, readdir, mkdir, stat } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
const sh = c => execSync(c, { cwd: VAULT, encoding: 'utf8' })
const git = c => { try { return sh(`git -c user.name=t -c user.email=t@t ${c}`) } catch (e) { return '' } }
const id = await setup()
async function walk(dir, out = []) { for (const e of await readdir(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) await walk(p, out); else out.push(p) } return out }
async function grep(dir, needle) { const hits = []; for (const f of await walk(dir)) { const b = await readFile(f); if (b.includes(Buffer.from(needle)) || b.toString('latin1').includes(needle)) hits.push(f) } return hits }
// outside notes that link to Hương
const nfd = s => s.normalize('NFD')
await mkdir(join(VAULT, 'Thăm viếng'), { recursive: true })
await writeFile(join(VAULT, 'Thăm viếng', 'Ghi thăm Hương.md'), `---\nloai: Thăm nhà\nnguoi: "[[Phạm Kim Hương]]"\n---\nGặp [[Phạm Kim Hương]] và [[Phạm Kim Hương|chị Hương]] và [[Phạm Kim Hương#Ghi chú]] hôm nay. Không phải [[Phạm Kim Hương (2022)]].\n`)
await writeFile(join(PEOPLE, 'Liên Kết NFD.md'), nfd(`---\nho_ten: Liên Kết NFD\nnguoi_phu_trach: "[[Phạm Kim Hương]]"\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2020"\n---\nBạn của [[Phạm Kim Hương]].\n`))
await writeFile(join(PEOPLE, 'Hương Cũ NFD.md'), '---\nho_ten: Hương Cũ NFD\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2020"\n---\nLink NFD ' + nfd('[[Phạm Kim Hương]]') + ' ở thân bài.\n')
git('add -A'); git('commit -qm c5-baseline')
console.log('files linking to [[Phạm Kim Hương]] before (NFC):', (await grep(VAULT, '[[Phạm Kim Hương')).map(f => f.split(/[\/]/).slice(-2).join('/')))
const { app, win, errs } = await launch()
await openPerson(win, 'Phạm Kim Hương', 'pham kim huong')
const priv = 'BÍ-MẬT-99: Hương đang khó khăn về tài chính. Tiếng Việt ặ ữ ỳ. Đừng nói ai.'
await win.getByLabel('Ghi chú riêng').fill(priv)
await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click(); await win.waitForTimeout(800)
console.log('private msg:', await win.locator('.private-note').innerText().then(t => t.slice(0, 200)))
await win.screenshot({ path: `${EV}/20-private-note-saved.png`, fullPage: true })
const needles = ['BÍ-MẬT-99', 'khó khăn về tài chính', 'Đừng nói ai']
for (const n of needles) console.log(`search church package for "${n}":`, JSON.stringify((await grep(PKG, n))))
console.log('search church package (incl .git) for NFD form:', JSON.stringify(await grep(PKG, 'BÍ-MẠT-99')))
console.log('Hub tree:'); for (const f of await walk(HUB)) if (!f.includes('Hội Thánh Ân Điển')) console.log('  ', f.slice(HUB.length))
for (const n of needles) console.log(`search whole Hub for "${n}":`, JSON.stringify((await grep(HUB, n)).map(f => f.slice(HUB.length))))
const hubLogDir = join(HUB, '_log'); try { for (const f of await readdir(hubLogDir)) console.log('Hub log', f, '\n' + await readFile(join(hubLogDir, f), 'utf8')) } catch (e) { console.log('no Hub _log dir', e.code) }
console.log('church vault log tail:', sh('tail -n 2 _log/*.md').trim())
console.log('git status vault after private note:', JSON.stringify(sh('git status --short')))
// ---- rename with links
await win.getByRole('button', { name: 'Sửa', exact: true }).click()
await win.getByLabel('Họ tên', { exact: true }).fill('Phạm Kim Hương Lan')
await win.getByRole('button', { name: 'Lưu', exact: true }).click(); await win.waitForTimeout(2500)
console.log('after rename alerts:', JSON.stringify(await win.getByRole('alert').allInnerTexts()), '| heading', await win.locator('h2, h1').allInnerTexts().then(a => a.join(' / ')))
await win.screenshot({ path: `${EV}/21-after-rename.png`, fullPage: true })
console.log('git status --short after rename:\n' + sh('git status --short'))
console.log('old links remaining (NFC and NFD) :', JSON.stringify((await grep(VAULT, '[[Phạm Kim Hương]]')).concat(await grep(VAULT, nfd('[[Phạm Kim Hương]]'))).map(f => f.split(/[\/]/).slice(-2).join('/'))))
console.log('old |alias, #heading links:', JSON.stringify(await grep(VAULT, '[[Phạm Kim Hương|')), JSON.stringify(await grep(VAULT, '[[Phạm Kim Hương#')))
console.log('new links in', JSON.stringify((await grep(VAULT, 'Phạm Kim Hương Lan]]')).map(f => f.split(/[\/]/).slice(-2).join('/'))))
console.log(await readFile(join(VAULT, 'Thăm viếng', 'Ghi thăm Hương.md'), 'utf8'))
console.log(JSON.stringify((await readFile(join(PEOPLE, 'Hương Cũ NFD.md'), 'utf8')).split('\n').slice(-2)), 'isNFD?', (await readFile(join(PEOPLE, 'Hương Cũ NFD.md'), 'utf8')).includes(nfd('[[Phạm Kim Hương Lan]]')))
console.log(sh('git diff -U0 -- "Người/Liên Kết NFD.md"').split('\n').slice(4).join('\n'))
console.log('(2022) file still linked as before:', (await readFile(join(PEOPLE, 'Phạm Kim Hương (2022).md'), 'utf8')).includes('Phạm Kim Hương'), '| files:', (await readdir(PEOPLE)).filter(f => f.normalize('NFC').startsWith('Phạm Kim Hương')))
console.log('private dir:', await readdir(join(HUB, 'private', id, 'Người')))
console.log('log tail:', sh('tail -n 4 _log/*.md'))
console.log('errs', JSON.stringify(errs)); await app.close()
