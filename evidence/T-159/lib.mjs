// T-159 tester probe helpers (throwaway). Drives the built Electron app with a throwaway profile on a fake church in temp.
import { createRequire } from 'node:module'
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const require = createRequire('F:/Church Manager App/package.json')
const { _electron } = require('playwright')
export const T = join(tmpdir(), 'agent-team', 'T-159')
const EV = 'F:/Church Manager App/evidence/T-159'
const MAIN = join(T, 'out', 'main', 'index.js')

const pad = n => String(n).padStart(2, '0')
export const month = k => { const d = new Date(); const x = new Date(d.getFullYear(), d.getMonth() + k, 1); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}` }
export const sleep = ms => new Promise(r => setTimeout(r, ms))
export const note = (...a) => console.log(...a)
export const check = (ok, what, got) => console.log(`${ok ? 'OK  ' : 'FAIL'} ${what}${ok || got === undefined ? '' : ' :: ' + JSON.stringify(got)}`)

export async function church(name, people = 0) {
  const hub = join(T, name)
  execSync(`npx tsx scripts/fake-church.ts "${hub}" --people ${people}`, { cwd: 'F:/Church Manager App', stdio: 'ignore' })
  const [c] = JSON.parse(await readFile(join(hub, '_app', 'churches.json'), 'utf8'))
  const userData = join(T, name + '-profile')
  await mkdir(userData, { recursive: true })
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: c.id }))
  const vault = join(c.dir, 'Vault')
  const C = {
    vault, userData, errs: [], net: [],
    term: n => join(vault, 'Ban Chấp sự', n + '.md'),
    read: n => readFile(C.term(n), 'utf8'),
    write: (n, t) => writeFile(C.term(n), t),
    person: (n, extra = '') => writeFile(join(vault, 'Người', n + '.md'), `---\nho_ten: ${n}\nngay_sinh: "1970"\n${extra}---\n`),
    log: async () => { let s = ''; for (const f of await readdir(join(vault, '_log')).catch(() => [])) s += await readFile(join(vault, '_log', f), 'utf8'); return s },
    terms: () => readdir(join(vault, 'Ban Chấp sự')),
    async launch() {
      C.app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`], cwd: 'F:/Church Manager App' })
      const w = C.win = await C.app.firstWindow()
      w.setDefaultTimeout(8000)
      w.on('pageerror', e => C.errs.push(String(e)))
      w.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') C.errs.push(`${m.type()}: ${m.text()}`) })
      w.on('request', r => { if (!/^(file|data|devtools):/.test(r.url())) C.net.push(r.url()) })
      await w.locator('.grid').waitFor()
      return w
    },
    async size(width, height) { await C.app.evaluate(({ BrowserWindow }, s) => { const b = BrowserWindow.getAllWindows()[0]; b.unmaximize(); b.setContentSize(s[0], s[1]) }, [width, height]); await sleep(400) },
    rail: n => C.win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: n }),
    page: () => C.win.locator('.page[data-page="bcs"]'),
    row: n => C.page().locator('.bcs-members tbody tr').filter({ hasText: n }),
    form: n => C.page().getByRole('form', { name: n }),
    btn: n => C.page().getByRole('button', { name: n, exact: true }),
    ask: () => C.page().getByRole('group', { name: 'Bỏ khỏi nhiệm kỳ' }),
    title: () => C.page().locator('.bcs-title').textContent(),
    rows: async () => (await C.page().locator('.bcs-members tbody tr').allTextContents()).map(s => s.replace(/(Đổi vị trí|Bỏ khỏi nhiệm kỳ)/g, '').replace(/\s+/g, ' ').trim()),
    alerts: async () => (await C.win.locator('.page [role="alert"]').allTextContents()),
    focus: () => C.win.evaluate(() => { const e = document.activeElement; return `${e.tagName} ${e.getAttribute('aria-label') ?? ''} ${(e.textContent ?? '').trim().slice(0, 40)}` }),
    shot: n => C.win.screenshot({ path: `${EV}/shots/${n}.png` }),
    async bcs() { await C.rail('Ban Chấp sự').click(); await C.page().waitFor() },
    async close() {
      note(`console/page errors (${name}):`, JSON.stringify(C.errs)); note(`non-file requests (${name}):`, JSON.stringify(C.net))
      await C.app.close().catch(() => {})
    },
  }
  return C
}

export async function step(label, fn) {
  note(`\n## ${label}`)
  try { await fn() } catch (e) { note('STEP-ERROR', label, String(e.message ?? e).split('\n').slice(0, 6).join(' | ')) }
}
