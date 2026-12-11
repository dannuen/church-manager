// church-file:// (docs/plans/plan-8.md decisions 1 to 5, GOAL checks 6 and 7). Run `npm run build` first.
// Fake data in a temp folder only (CONSTITUTION 13); the app always ends with app.close() (CONSTITUTION 15).
import { test, expect, _electron, type ElectronApplication, type Page } from './app'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { makeFakeChurch } from '../../scripts/fake-church'

const MAIN = process.env.CM_MAIN ?? resolve('out/main/index.js')
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
const PDF = '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n'
const MEDIA_OUTSIDE = 'Thư mục ảnh của Hội Thánh này (dòng media trong tệp Vault\\_app\\church.json) không ở chỗ được phép, nên ứng dụng không mở và không hiện tệp nào trong đó. Thư mục ảnh phải nằm trong thư mục Hội Thánh nhưng không nằm trong thư mục Vault, ví dụ thư mục Ảnh & Video. Hãy sửa dòng media cho đúng, rồi mở lại Hội Thánh. Không có gì bị thay đổi.'

let root: string, hub: string, pkg: string, userData: string, vault: string, app: ElectronApplication | null = null
const churchJson = () => join(vault, '_app', 'church.json')

test.beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'cm-e2e-'))
  hub = join(root, 'Hub'); userData = join(root, 'userData')
  await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  vault = join(pkg, 'Vault')
  const id = JSON.parse(await readFile(churchJson(), 'utf8')).id
  await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  await mkdir(join(vault, 'Tài liệu', 'Thư gửi'), { recursive: true })
  await writeFile(join(vault, 'Tài liệu', 'Thư gửi', 'Thư mời họp 2026.pdf'), PDF)
  await writeFile(join(vault, 'Tài liệu', 'Hình chụp.png'), PNG)
  await writeFile(join(vault, 'Tài liệu', 'trang.html'), '<script>1</script>')
  await mkdir(join(pkg, 'Ảnh & Video', 'Người'), { recursive: true })
  await writeFile(join(pkg, 'Ảnh & Video', 'Người', 'Lê Thị Mai.png'), PNG)
  await writeFile(join(vault, 'Người', 'Lê Thị Mai.md'), '---\nho_ten: Lê Thị Mai\nanh: Người/Lê Thị Mai.png\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\n')
  await writeFile(join(vault, 'Người', 'Phan Văn Bạn.md'), '---\nho_ten: Phan Văn Bạn\nanh: Người/Không có.png\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\n')
})
test.afterEach(async () => {
  await app?.close().catch(() => {}); app = null
  await rm(root, { recursive: true, force: true })
})

async function launch(): Promise<Page> {
  app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  const win = await app.firstWindow()
  await expect(win.getByRole('button', { name: 'Sửa bố cục' })).toBeVisible()
  return win
}
// What an address gives: the status and the type. Asked through the app's session (the page itself may not read
// another scheme's body: CORS), so the same church-file handler answers.
const get = (_win: Page, url: string) => app!.evaluate(async ({ session }, u) => {
  try { const r = await session.defaultSession.fetch(u); return `${r.status} ${r.headers.get('content-type') ?? ''}`.trim() } catch (e) { return `failed ${e}` }
}, url)
async function openPerson(win: Page, name: string) {
  await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  await win.locator('.people-table').getByRole('button', { name, exact: true }).click()
  await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
}

test('church-file serves PDFs and images under Tài liệu, refuses path tricks and other types, and the PDF shows in a frame', async () => {
  const win = await launch()
  expect(await get(win, 'church-file://vault/T%C3%A0i%20li%E1%BB%87u/Th%C6%B0%20g%E1%BB%ADi/Th%C6%B0%20m%E1%BB%9Di%20h%E1%BB%8Dp%202026.pdf')).toBe('200 application/pdf')
  expect(await get(win, 'church-file://vault/T%C3%A0i%20li%E1%BB%87u/H%C3%ACnh%20ch%E1%BB%A5p.png')).toBe('200 image/png')
  expect(await get(win, 'church-file://vault/T%C3%A0i%20li%E1%BB%87u/%2e%2e/_app/church.json')).toBe('404')
  expect(await get(win, 'church-file://vault/T%C3%A0i%20li%E1%BB%87u/..%5C_app%5Cx.png')).toBe('404')
  expect(await get(win, 'church-file://vault/T%C3%A0i%20li%E1%BB%87u/trang.html')).toBe('404')
  // The PDF in an iframe: Chromium's own viewer draws it (plan-8.md open question 1; no `plugins` needed).
  await win.evaluate(() => {
    const f = document.createElement('iframe')
    f.src = 'church-file://vault/T%C3%A0i%20li%E1%BB%87u/Th%C6%B0%20g%E1%BB%ADi/Th%C6%B0%20m%E1%BB%9Di%20h%E1%BB%8Dp%202026.pdf'
    f.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9'
    document.body.append(f)
  })
  await expect.poll(() => app!.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0].webContents.mainFrame.framesInSubtree.some(f => f.url.startsWith('chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai/')))).toBe(true)
  await win.waitForTimeout(1500)
  await win.screenshot({ path: 'evidence/T-273/pdf-in-frame.png' })
})

test('no page or frame reaches the network: an https image does not load, and a request past the page rule is cancelled', async () => {
  const win = await launch()
  await app!.evaluate(({ session }) => {
    (globalThis as any).netErrors = []
    session.defaultSession.webRequest.onErrorOccurred(d => { (globalThis as any).netErrors.push(`${d.url} ${d.error}`) })
  })
  // The page rule (img-src) stops it before any request: a failed load alone would prove nothing (the host does not
  // exist), so the test waits for the page rule's own report naming this address (review T-294 finding 5).
  const seen = await win.evaluate(() => new Promise<string>(done => {
    const url = 'https://example.invalid/net.png'
    let failed = false, violated = ''
    const end = () => { if (failed && violated) done(`failed, ${violated}`) }
    document.addEventListener('securitypolicyviolation', e => { if (e.blockedURI === url) { violated = e.effectiveDirective; end() } })
    const img = new Image()
    img.onload = () => done('loaded'); img.onerror = () => { failed = true; end() }
    img.src = url
    document.body.append(img)
    setTimeout(() => done(`timeout failed=${failed} violated=${violated}`), 5000)
  }))
  expect(seen).toBe('failed, img-src')
  expect(await app!.evaluate(() => (globalThis as any).netErrors as string[])).not.toContainEqual(expect.stringContaining('net.png')) // never sent
  // The guard under it: a request the page rule does not see is cancelled by main.
  expect(await get(win, 'https://example.invalid/guard.png')).toMatch(/^failed .*ERR_BLOCKED_BY_CLIENT/)
  await expect.poll(() => app!.evaluate(() => (globalThis as any).netErrors as string[])).toContain('https://example.invalid/guard.png net::ERR_BLOCKED_BY_CLIENT')
})

test('a frame may not go anywhere but church files and the PDF viewer: the frame guard stops it', async () => {
  const win = await launch()
  const PDF_URL = 'church-file://vault/T%C3%A0i%20li%E1%BB%87u/Th%C6%B0%20g%E1%BB%ADi/Th%C6%B0%20m%E1%BB%9Di%20h%E1%BB%8Dp%202026.pdf'
  // Listens after the app's own handler, so it sees whether the app refused the jump.
  await app!.evaluate(({ BrowserWindow }) => {
    const g = globalThis as any; g.navs = []
    BrowserWindow.getAllWindows()[0].webContents.on('will-frame-navigate', e => { if (!e.isMainFrame) g.navs.push(`${e.url} prevented=${e.defaultPrevented}`) })
  })
  await win.evaluate(u => {
    const f = document.createElement('iframe'); f.src = u
    f.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9'
    document.body.append(f)
  }, PDF_URL)
  const frames = () => app!.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.mainFrame.framesInSubtree.map(f => f.url))
  await expect.poll(async () => (await frames()).some(u => u.startsWith('chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai/'))).toBe(true)
  // The PDF viewer's own frame (a PDF link would do the same) tries to leave for another address.
  await app!.evaluate(({ BrowserWindow }) => {
    const f = BrowserWindow.getAllWindows()[0].webContents.mainFrame.framesInSubtree.find(f => f.url.startsWith('chrome-extension:'))!
    f.executeJavaScript('location.href = "https://example.invalid/frame"; 1').catch(() => {})
  })
  await expect.poll(() => app!.evaluate(() => (globalThis as any).navs as string[])).toContain('https://example.invalid/frame prevented=true')
  // The allowed ones were let through.
  const navs: string[] = await app!.evaluate(() => (globalThis as any).navs)
  expect(navs).toContain(`${PDF_URL} prevented=false`)
  expect(await frames()).not.toContain('https://example.invalid/frame')
})

test('the person page shows the anh photo, and the initials when the file is missing', async () => {
  const win = await launch()
  await expect(win.getByRole('alert')).toHaveCount(0)
  await openPerson(win, 'Lê Thị Mai')
  const img = win.locator('.person-head img.person-photo')
  await expect(img).toHaveAttribute('src', 'church-file://media/Ng%C6%B0%E1%BB%9Di/L%C3%AA%20Th%E1%BB%8B%20Mai.png')
  await expect.poll(() => img.evaluate(i => (i as HTMLImageElement).naturalWidth)).toBe(1)
  await expect(win.locator('.person-head .person-initials:not(img)')).toHaveCount(0)
  await openPerson(win, 'Phan Văn Bạn')
  await expect(win.locator('.person-head .person-initials:not(img)')).toHaveText('VB')
  await expect(win.locator('.person-head img')).toHaveCount(0)
})

test('a media folder outside the church folder: dashboard sentence, initials, Chọn ảnh… refused before any dialog, nothing served or written', async () => {
  const outside = join(root, 'Ảnh ngoài')
  await mkdir(join(outside, 'Người'), { recursive: true })
  await writeFile(join(outside, 'Người', 'Lê Thị Mai.png'), PNG)
  const info = JSON.parse(await readFile(churchJson(), 'utf8'))
  const json = JSON.stringify({ ...info, media: '../../Ảnh ngoài' })
  await writeFile(churchJson(), json)
  const win = await launch()
  await expect(win.getByRole('alert')).toHaveText(MEDIA_OUTSIDE)
  expect(await get(win, 'church-file://media/Ng%C6%B0%E1%BB%9Di/L%C3%AA%20Th%E1%BB%8B%20Mai.png')).toBe('404')
  await openPerson(win, 'Lê Thị Mai')
  await expect(win.locator('.person-head img')).toHaveCount(0)
  await expect(win.locator('.person-head .person-initials')).toHaveText('TM')
  await app!.evaluate(({ dialog }) => { (globalThis as any).asked = 0; dialog.showOpenDialog = (async () => { (globalThis as any).asked++; return { canceled: true, filePaths: [] } }) as any })
  await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  await win.getByRole('button', { name: 'Chọn ảnh…' }).click()
  await expect(win.getByRole('alert')).toHaveText(MEDIA_OUTSIDE)
  expect(await app!.evaluate(() => (globalThis as any).asked)).toBe(0)
  expect(await readFile(churchJson(), 'utf8')).toBe(json)
})
