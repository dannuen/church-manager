// T-163 throwaway walkthrough (fake church only). args: project, root(temp)
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
const [proj, root] = process.argv.slice(2)
const { _electron } = createRequire(join(proj, 'package.json'))('@playwright/test')
const hub = join(root, 'Hub'), ud = join(root, 'userData'); mkdirSync(ud, { recursive: true })
const c = JSON.parse(readFileSync(join(hub, '_app', 'churches.json'), 'utf8'))[0]
writeFileSync(join(ud, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: c.id }))
const V = join(c.dir, 'Vault'), shots = join(proj, 'evidence/T-163/shots')
const names = f => [...readFileSync(join(V, 'Ban Chấp sự', f), 'utf8').matchAll(/\[\[(.+?)\]\]/g)].map(m => m[1].normalize('NFC'))
const cur = names('Nhiệm kỳ 2025-2027.md')
const former = [...new Set([...names('Nhiệm kỳ 2021-2023.md'), ...names('Nhiệm kỳ 2023-2025.md')])].filter(n => !cur.includes(n))
console.log('current', cur.length, cur.join('; ')); console.log('former', former.length, former.join('; '))
const fam = readdirSync(join(V, 'Gia đình')).map(f => ({ f: f.slice(0, -3).normalize('NFC'), t: readFileSync(join(V, 'Gia đình', f), 'utf8').normalize('NFC') }))
  .filter(x => cur.some(n => x.t.includes(`[[${n}]]`)) && x.t.includes('[[Chi phái') && !/^ket_thuc|^den:/m.test(x.t))
const F = fam[0], D = cur.find(n => F.t.includes(`[[${n}]]`)), CP = F.t.match(/\[\[(Chi phái [^\]]+)\]\]/)[1]
console.log('deacon', D, '| family', F.f, '|', CP)
const app = await _electron.launch({ args: [join(proj, 'out/main/index.js'), `--user-data-dir=${ud}`] })
const win = await app.firstWindow(); const errs = []
win.on('console', m => ['error', 'warning'].includes(m.type()) && errs.push(m.text())); win.on('pageerror', e => errs.push('PAGEERROR ' + e.message))
win.on('request', r => /^https?:/.test(r.url()) && errs.push('NET ' + r.url()))
const size = async w => app.evaluate(({ BrowserWindow }, w) => { const b = BrowserWindow.getAllWindows()[0]; b.unmaximize(); b.setContentSize(w, 1000) }, w)
await size(1600); await win.locator('.grid').waitFor()
const rail = n => win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: n, exact: true }).click()
const wait = () => win.waitForTimeout(500)
const shot = n => win.screenshot({ path: join(shots, n + '.png') })
async function scan(label) {
  await wait()
  const r = await win.evaluate(({ cur, former }) => {
    const marked = [], un = {}, bad = []
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n; (n = w.nextNode());) {
      const el = n.parentElement, t = n.textContent.normalize('NFC')
      if (!el.getClientRects().length || el.closest('option')) continue
      for (const name of cur) if (t.includes(name)) {
        if (el.closest('.person-name.deacon')) marked.push(name)
        else { const k = `${el.tagName}.${el.className}<${el.parentElement.tagName}.${el.parentElement.className}`; (un[k] ||= []).push(t.trim().slice(0, 80)) }
      }
    }
    for (const e of document.querySelectorAll('.person-name.deacon')) if (!cur.includes(e.textContent.trim().normalize('NFC'))) bad.push(e.textContent)
    return { marked: marked.length, un, bad }
  }, { cur, former })
  console.log(`[${label}] marked=${r.marked} wronglyMarked=${r.bad.length}`, Object.entries(r.un).map(([k, v]) => `\n    UNMARKED ${v.length}x ${k} e.g. "${v[0]}"`).join(''))
}
const buttons = async () => console.log('   buttons:', (await win.locator('main button, .page button').allInnerTexts()).slice(0, 40).join(' | ').replace(/\n/g, ' '))
const styles = (loc) => loc.evaluate(e => { const s = getComputedStyle(e); let p = e, bg; while (p && ['rgba(0, 0, 0, 0)', 'transparent'].includes(bg = getComputedStyle(p).backgroundColor)) p = p.parentElement; return { color: s.color, bg, weight: s.fontWeight, deco: s.textDecorationLine, size: s.fontSize, title: e.title, cls: e.className } })
const ctx = { win, rail, wait, shot, scan, buttons, styles, cur, former, D, F: F.f, CP, size, errs, app, V }
const step = process.argv[4]
await (await import('./' + step)).default(ctx)
console.log('console/page errors/network:', errs.length ? errs.join('\n') : 'none')
await app.close()
