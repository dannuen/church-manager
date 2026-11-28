// Throwaway T-48 script. Fake church in temp, throwaway user-data, never real settings.
import { test, expect, _electron } from '@playwright/test'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { makeFakeChurch } from '../../scripts/fake-church'

const EV = resolve('evidence/T-48')
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex')
const log: string[] = []
const L = (s: string) => { log.push(s); console.log(s) }
const MK = '&lt;b&gt;đậm&amp;'

test('T-48', async () => {
  const root = await mkdtemp(join(tmpdir(), 'cm-t48-'))
  const hub = join(root, 'Hub'), userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  const pkg = await makeFakeChurch(hub, { people: 20, name: 'Thử Nghiệm' })
  const id = JSON.parse(await readFile(join(pkg, 'Vault', '_app', 'church.json'), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Thử Nghiệm', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: null }))
  const vault = join(pkg, 'Vault'), dir = join(vault, 'Người')
  const git = (c: string) => execSync('git ' + c, { cwd: vault }).toString()
  git('init -q'); git('config user.email t@t'); git('config user.name t'); git('add -A'); git('commit -q -m start')
  L('git status before: [' + git('status --porcelain') + ']')

  const app = await _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${userData}`] })
  const pid = app.process().pid
  const win = await app.firstWindow()
  const errs: string[] = []
  win.on('console', m => errs.push(m.type() + ': ' + m.text())); win.on('pageerror', e => errs.push('pageerror: ' + e.message))
  await win.getByRole('button', { name: 'Thử Nghiệm' }).click()
  const big = win.locator('.tile[data-module="people"] .big')
  await expect(big).toHaveText('20')
  const warn = win.locator('.tile[data-module="people"] details')
  await expect(warn).toHaveCount(0); L('N=0: no warning element, count 20 -> PASS')
  await win.screenshot({ path: join(EV, '01-no-warning.png') })

  const broken = Buffer.from('---\nho_ten: [Hỏng\nnote: x\n---\nthân bài\n', 'utf8')
  const latin = Buffer.concat([Buffer.from('---\nho_ten: Nguy'), Buffer.from([0xe9, 0xff, 0xfe]), Buffer.from('n\n---\n')])
  const crlf = Buffer.from('---\r\nho_ten: Trần CRLF\r\nsdt: "0900"\r\n---\r\nghi chú\r\n', 'utf8')
  const mk = Buffer.from('---\nho_ten: [x\n---\n', 'utf8')
  const files: Record<string, Buffer> = { 'Hỏng YAML.md': broken, 'Không UTF8.md': latin, 'Trần CRLF.md': crlf, [MK + '.md']: mk }
  const hashes: Record<string, string> = {}
  for (const [n, b] of Object.entries(files)) { await writeFile(join(dir, n), b); hashes[n] = sha(b) }
  await expect(big).toHaveText('24', { timeout: 4000 })
  await expect(warn).toHaveCount(1)
  const summ = warn.locator('summary')
  L('warning text: ' + JSON.stringify(await summ.innerText()))
  await expect(summ).toContainText('3 ghi chú đang bị lỗi, ứng dụng không ghi vào chúng')
  L('N=3 (broken yaml, not utf8, markup-name broken); CRLF valid not counted -> PASS')
  await win.screenshot({ path: join(EV, '02-warning-closed.png') })
  await summ.click()
  await expect(warn).toHaveAttribute('open', '')
  const list = await warn.innerText(); L('list (click): ' + JSON.stringify(list))
  expect(await warn.locator('b,i,img,script').count()).toBe(0)
  expect(list).toContain(MK)
  await win.screenshot({ path: join(EV, '03-list-open-click.png') })
  await summ.click(); await expect(warn).not.toHaveAttribute('open', '')
  await win.locator('body').click({ position: { x: 5, y: 5 } })
  let focused = false
  for (let i = 0; i < 30 && !focused; i++) { await win.keyboard.press('Tab'); focused = await summ.evaluate(e => e === document.activeElement) }
  L('Tab reached summary: ' + focused); expect(focused).toBe(true)
  await win.keyboard.press('Enter'); await expect(warn).toHaveAttribute('open', '')
  await win.screenshot({ path: join(EV, '04-list-open-keyboard.png') })
  await win.keyboard.press('Enter'); await expect(warn).not.toHaveAttribute('open', '')
  L('Tab+Enter opens and closes -> PASS')
  await win.waitForTimeout(800)

  await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].setSize(420, 800) })
  await win.waitForTimeout(400); await summ.click()
  await win.screenshot({ path: join(EV, '05-phone-width-open.png') })
  L('phone scrollWidth/innerWidth: ' + (await win.evaluate(() => [document.documentElement.scrollWidth, innerWidth])))
  await writeFile(join(EV, 'page-text.txt'), await win.locator('body').innerText())

  for (const n of Object.keys(files)) L(`open-app ${n}: identical=${sha(await readFile(join(dir, n))) === hashes[n]}`)

  const net = execSync('netstat -ano -p tcp').toString()
  let tree: string[] = [String(pid)]
  try { tree = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process | ? { $_.ParentProcessId -eq ${pid} -or $_.ProcessId -eq ${pid} }).ProcessId"`).toString().match(/\d+/g) ?? tree } catch (e) { L('process tree lookup denied/failed: ' + e) }
  const lines = net.split('\n').filter(l => tree.some(p => l.trim().endsWith(' ' + p)))
  L('tcp lines for electron pids ' + tree.join(',') + ': ' + JSON.stringify(lines)); await writeFile(join(EV, 'netstat.txt'), 'pids ' + tree.join(',') + '\nmatching lines:\n' + lines.join('\n') + '\n---- all tcp ----\n' + net)

  await app.close()
  for (const n of Object.keys(files)) L(`after-close ${n}: identical=${sha(await readFile(join(dir, n))) === hashes[n]}`)
  L('CRLF kept: ' + ((await readFile(join(dir, 'Trần CRLF.md'))).includes(Buffer.from('\r\n'))))
  const st = git('status --porcelain'); L('git status after close:\n' + st); await writeFile(join(EV, 'git-status-after.txt'), st)
  L('git diff tracked: [' + git('diff --stat') + ']')
  L('console/page errors: ' + JSON.stringify(errs)); await writeFile(join(EV, 'console.txt'), errs.join('\n'))

  const app2 = await _electron.launch({ args: [resolve('out/main/index.js'), `--user-data-dir=${userData}`] })
  const w2 = await app2.firstWindow()
  const big2 = w2.locator('.tile[data-module="people"] .big')
  await expect(big2).toHaveText('24')
  const s2 = w2.locator('.tile[data-module="people"] summary')
  await expect(s2).toContainText('3 ghi chú')
  L('after restart warning still 3 -> PASS')
  await writeFile(join(dir, 'Hỏng YAML.md'), '---\nho_ten: Đã Sửa\n---\n')
  await expect(s2).toContainText('2 ghi chú', { timeout: 4000 })
  await writeFile(join(dir, 'Không UTF8.md'), '---\nho_ten: Đã Sửa 2\n---\n')
  await writeFile(join(dir, MK + '.md'), '---\nho_ten: Đã Sửa 3\n---\n')
  await expect(w2.locator('.tile[data-module="people"] details')).toHaveCount(0, { timeout: 4000 })
  await expect(big2).toHaveText('24')
  L('all fixed: warning gone, count 24 -> PASS')
  await w2.screenshot({ path: join(EV, '06-fixed-no-warning.png') })
  await app2.close()
  await writeFile(join(EV, 'run-log.txt'), log.join('\n'))
  await rm(root, { recursive: true, force: true })
})
