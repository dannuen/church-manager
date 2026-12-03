# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: t95.spec.ts >> W3 Lists: rename Tín hữu while ONE person file has a line that ends with spaces: the rename works, or the page names the file
- Location: evidence\T-95\t95.spec.ts:65:1

# Error details

```
Error: the page must say WHICH note stops the rename (there are hundreds)

expect(received).toContain(expected) // indexOf

Expected substring: "Võ Thị Neo"
Received string:    "Ghi chú này đang bị lỗi nên ứng dụng không ghi vào để khỏi làm mất chữ. Hãy mở và sửa nó trong Obsidian, rồi thử lại. Thử lại"
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - navigation "Các mục" [ref=e4]:
    - button "Trang chủ" [ref=e5] [cursor=pointer]:
      - generic [aria-hidden] [ref=e8]: Trang chủ
    - button "Người" [ref=e9] [cursor=pointer]:
      - generic [aria-hidden] [ref=e12]: Người
    - button "Thăm tuần này" [ref=e13] [cursor=pointer]:
      - generic [aria-hidden] [ref=e16]: Thăm tuần này
    - button "Tuần này" [ref=e17] [cursor=pointer]:
      - generic [aria-hidden] [ref=e20]: Tuần này
    - button "Tài chính" [ref=e21] [cursor=pointer]:
      - generic [aria-hidden] [ref=e24]: Tài chính
    - button "Danh sách" [ref=e25] [cursor=pointer]:
      - generic [aria-hidden] [ref=e28]: Danh sách
  - banner [ref=e29]:
    - generic [ref=e30]:
      - heading "Hội Thánh Tam Dân" [level=1] [ref=e31]
      - paragraph [ref=e32]: Chủ Nhật, 29 tháng 11, 2026
    - button "Đổi Hội Thánh" [ref=e33] [cursor=pointer]
  - main [ref=e36]:
    - generic [ref=e37]:
      - generic [ref=e38]:
        - button "Quay lại" [ref=e39] [cursor=pointer]
        - heading "Danh sách" [level=2] [ref=e40]
      - paragraph [ref=e41]: Tên bị ẩn vẫn đúng trên hồ sơ cũ, nhưng không còn hiện để chọn. Đổi tên sẽ sửa luôn mọi hồ sơ đang dùng tên cũ.
      - alert [ref=e42]:
        - text: Ghi chú này đang bị lỗi nên ứng dụng không ghi vào để khỏi làm mất chữ. Hãy mở và sửa nó trong Obsidian, rồi thử lại.
        - button "Thử lại" [ref=e43] [cursor=pointer]
      - generic [ref=e44]:
        - heading "Trạng thái" [level=3] [ref=e45]
        - heading "Ngoài" [level=4] [ref=e46]
        - list [ref=e47]:
          - listitem [ref=e48]:
            - generic [ref=e49]: Liên hệ
            - generic [ref=e50]:
              - button "Lên Liên hệ" [disabled] [ref=e51]: Lên
              - button "Xuống Liên hệ" [ref=e52] [cursor=pointer]: Xuống
              - button "Đổi tên Liên hệ" [ref=e53] [cursor=pointer]: Đổi tên
              - button "Ẩn Liên hệ" [ref=e54] [cursor=pointer]: Ẩn
          - listitem [ref=e55]:
            - generic [ref=e56]: Thân hữu
            - generic [ref=e57]:
              - button "Lên Thân hữu" [ref=e58] [cursor=pointer]: Lên
              - button "Xuống Thân hữu" [disabled] [ref=e59]: Xuống
              - button "Đổi tên Thân hữu" [ref=e60] [cursor=pointer]: Đổi tên
              - button "Ẩn Thân hữu" [ref=e61] [cursor=pointer]: Ẩn
        - generic [ref=e62]:
          - textbox "Thêm trạng thái vào nhóm Ngoài" [ref=e63]:
            - /placeholder: Tên mới
          - button "Thêm" [ref=e64] [cursor=pointer]
        - heading "Đang đến" [level=4] [ref=e65]
        - list [ref=e66]:
          - listitem [ref=e67]:
            - generic [ref=e68]: Khách
            - generic [ref=e69]:
              - button "Lên Khách" [disabled] [ref=e70]: Lên
              - button "Xuống Khách" [disabled] [ref=e71]: Xuống
              - button "Đổi tên Khách" [ref=e72] [cursor=pointer]: Đổi tên
              - button "Ẩn Khách" [disabled] [ref=e73]: Ẩn
        - generic [ref=e74]:
          - textbox "Thêm trạng thái vào nhóm Đang đến" [ref=e75]:
            - /placeholder: Tên mới
          - button "Thêm" [ref=e76] [cursor=pointer]
        - heading "Trong" [level=4] [ref=e77]
        - list [ref=e78]:
          - listitem [ref=e79]:
            - generic [ref=e80]: Tân tín hữu
            - generic [ref=e81]:
              - button "Lên Tân tín hữu" [disabled] [ref=e82]: Lên
              - button "Xuống Tân tín hữu" [ref=e83] [cursor=pointer]: Xuống
              - button "Đổi tên Tân tín hữu" [ref=e84] [cursor=pointer]: Đổi tên
              - button "Ẩn Tân tín hữu" [ref=e85] [cursor=pointer]: Ẩn
          - listitem [ref=e86]:
            - generic [ref=e87]:
              - textbox "Tên mới cho Tín hữu" [active] [ref=e88]: Tín hữu chính thức
              - button "Lưu" [ref=e89] [cursor=pointer]
              - button "Huỷ" [ref=e90] [cursor=pointer]
        - generic [ref=e91]:
          - textbox "Thêm trạng thái vào nhóm Trong" [ref=e92]:
            - /placeholder: Tên mới
          - button "Thêm" [ref=e93] [cursor=pointer]
        - heading "Đã kết thúc" [level=4] [ref=e94]
        - list [ref=e95]:
          - listitem [ref=e96]:
            - generic [ref=e97]: Nghỉ nhóm
            - generic [ref=e98]:
              - button "Lên Nghỉ nhóm" [disabled] [ref=e99]: Lên
              - button "Xuống Nghỉ nhóm" [ref=e100] [cursor=pointer]: Xuống
              - button "Đổi tên Nghỉ nhóm" [ref=e101] [cursor=pointer]: Đổi tên
              - button "Ẩn Nghỉ nhóm" [ref=e102] [cursor=pointer]: Ẩn
          - listitem [ref=e103]:
            - generic [ref=e104]: Chuyển Hội Thánh
            - generic [ref=e105]:
              - button "Lên Chuyển Hội Thánh" [ref=e106] [cursor=pointer]: Lên
              - button "Xuống Chuyển Hội Thánh" [ref=e107] [cursor=pointer]: Xuống
              - button "Đổi tên Chuyển Hội Thánh" [ref=e108] [cursor=pointer]: Đổi tên
              - button "Ẩn Chuyển Hội Thánh" [ref=e109] [cursor=pointer]: Ẩn
          - listitem [ref=e110]:
            - generic [ref=e111]: Dứt phép thông công
            - generic [ref=e112]:
              - button "Lên Dứt phép thông công" [ref=e113] [cursor=pointer]: Lên
              - button "Xuống Dứt phép thông công" [ref=e114] [cursor=pointer]: Xuống
              - button "Đổi tên Dứt phép thông công" [ref=e115] [cursor=pointer]: Đổi tên
              - button "Ẩn Dứt phép thông công" [ref=e116] [cursor=pointer]: Ẩn
          - listitem [ref=e117]:
            - generic [ref=e118]: Về với Chúa
            - generic [ref=e119]:
              - button "Lên Về với Chúa" [ref=e120] [cursor=pointer]: Lên
              - button "Xuống Về với Chúa" [disabled] [ref=e121]: Xuống
              - button "Đổi tên Về với Chúa" [ref=e122] [cursor=pointer]: Đổi tên
              - button "Ẩn Về với Chúa" [ref=e123] [cursor=pointer]: Ẩn
        - generic [ref=e124]:
          - textbox "Thêm trạng thái vào nhóm Đã kết thúc" [ref=e125]:
            - /placeholder: Tên mới
          - button "Thêm" [ref=e126] [cursor=pointer]
      - generic [ref=e127]:
        - heading "Chức vụ" [level=3] [ref=e128]
        - list [ref=e129]:
          - listitem [ref=e130]:
            - generic [ref=e131]: Mục sư
            - generic [ref=e132]:
              - button "Đổi tên Mục sư" [ref=e133] [cursor=pointer]: Đổi tên
              - button "Ẩn Mục sư" [ref=e134] [cursor=pointer]: Ẩn
          - listitem [ref=e135]:
            - generic [ref=e136]: Truyền đạo
            - generic [ref=e137]:
              - button "Đổi tên Truyền đạo" [ref=e138] [cursor=pointer]: Đổi tên
              - button "Ẩn Truyền đạo" [ref=e139] [cursor=pointer]: Ẩn
          - listitem [ref=e140]:
            - generic [ref=e141]: Trưởng lão
            - generic [ref=e142]:
              - button "Đổi tên Trưởng lão" [ref=e143] [cursor=pointer]: Đổi tên
              - button "Ẩn Trưởng lão" [ref=e144] [cursor=pointer]: Ẩn
        - generic [ref=e145]:
          - textbox "Thêm chức vụ" [ref=e146]:
            - /placeholder: Tên mới
          - button "Thêm" [ref=e147] [cursor=pointer]
      - generic [ref=e148]:
        - heading "Vai trò gia đình" [level=3] [ref=e149]
        - list [ref=e150]:
          - listitem [ref=e151]:
            - generic [ref=e152]: Chủ hộ
            - generic [ref=e153]:
              - button "Đổi tên Chủ hộ" [ref=e154] [cursor=pointer]: Đổi tên
              - button "Ẩn Chủ hộ" [ref=e155] [cursor=pointer]: Ẩn
          - listitem [ref=e156]:
            - generic [ref=e157]: Vợ
            - generic [ref=e158]:
              - button "Đổi tên Vợ" [ref=e159] [cursor=pointer]: Đổi tên
              - button "Ẩn Vợ" [ref=e160] [cursor=pointer]: Ẩn
          - listitem [ref=e161]:
            - generic [ref=e162]: Chồng
            - generic [ref=e163]:
              - button "Đổi tên Chồng" [ref=e164] [cursor=pointer]: Đổi tên
              - button "Ẩn Chồng" [ref=e165] [cursor=pointer]: Ẩn
          - listitem [ref=e166]:
            - generic [ref=e167]: Con
            - generic [ref=e168]:
              - button "Đổi tên Con" [ref=e169] [cursor=pointer]: Đổi tên
              - button "Ẩn Con" [ref=e170] [cursor=pointer]: Ẩn
          - listitem [ref=e171]:
            - generic [ref=e172]: Cha
            - generic [ref=e173]:
              - button "Đổi tên Cha" [ref=e174] [cursor=pointer]: Đổi tên
              - button "Ẩn Cha" [ref=e175] [cursor=pointer]: Ẩn
          - listitem [ref=e176]:
            - generic [ref=e177]: Mẹ
            - generic [ref=e178]:
              - button "Đổi tên Mẹ" [ref=e179] [cursor=pointer]: Đổi tên
              - button "Ẩn Mẹ" [ref=e180] [cursor=pointer]: Ẩn
          - listitem [ref=e181]:
            - generic [ref=e182]: Ông
            - generic [ref=e183]:
              - button "Đổi tên Ông" [ref=e184] [cursor=pointer]: Đổi tên
              - button "Ẩn Ông" [ref=e185] [cursor=pointer]: Ẩn
          - listitem [ref=e186]:
            - generic [ref=e187]: Bà
            - generic [ref=e188]:
              - button "Đổi tên Bà" [ref=e189] [cursor=pointer]: Đổi tên
              - button "Ẩn Bà" [ref=e190] [cursor=pointer]: Ẩn
          - listitem [ref=e191]:
            - generic [ref=e192]: Cháu
            - generic [ref=e193]:
              - button "Đổi tên Cháu" [ref=e194] [cursor=pointer]: Đổi tên
              - button "Ẩn Cháu" [ref=e195] [cursor=pointer]: Ẩn
          - listitem [ref=e196]:
            - generic [ref=e197]: Khác
            - generic [ref=e198]:
              - button "Đổi tên Khác" [ref=e199] [cursor=pointer]: Đổi tên
              - button "Ẩn Khác" [ref=e200] [cursor=pointer]: Ẩn
        - generic [ref=e201]:
          - textbox "Thêm vai trò gia đình" [ref=e202]:
            - /placeholder: Tên mới
          - button "Thêm" [ref=e203] [cursor=pointer]
      - generic [ref=e204]:
        - heading "Loại thăm" [level=3] [ref=e205]
        - list [ref=e206]:
          - listitem [ref=e207]:
            - generic [ref=e208]: Tại nhà
            - generic [ref=e209]:
              - button "Đổi tên Tại nhà" [ref=e210] [cursor=pointer]: Đổi tên
              - button "Ẩn Tại nhà" [ref=e211] [cursor=pointer]: Ẩn
          - listitem [ref=e212]:
            - generic [ref=e213]: Bệnh viện
            - generic [ref=e214]:
              - button "Đổi tên Bệnh viện" [ref=e215] [cursor=pointer]: Đổi tên
              - button "Ẩn Bệnh viện" [ref=e216] [cursor=pointer]: Ẩn
          - listitem [ref=e217]:
            - generic [ref=e218]: Điện thoại
            - generic [ref=e219]:
              - button "Đổi tên Điện thoại" [ref=e220] [cursor=pointer]: Đổi tên
              - button "Ẩn Điện thoại" [ref=e221] [cursor=pointer]: Ẩn
          - listitem [ref=e222]:
            - generic [ref=e223]: Tin nhắn
            - generic [ref=e224]:
              - button "Đổi tên Tin nhắn" [ref=e225] [cursor=pointer]: Đổi tên
              - button "Ẩn Tin nhắn" [ref=e226] [cursor=pointer]: Ẩn
          - listitem [ref=e227]:
            - generic [ref=e228]: Khác
            - generic [ref=e229]:
              - button "Đổi tên Khác" [ref=e230] [cursor=pointer]: Đổi tên
              - button "Ẩn Khác" [ref=e231] [cursor=pointer]: Ẩn
        - generic [ref=e232]:
          - textbox "Thêm loại thăm" [ref=e233]:
            - /placeholder: Tên mới
          - button "Thêm" [ref=e234] [cursor=pointer]
```

# Test source

```ts
  1   | // T-95 Reviewer probes in the real window for 82da517 (T-94). Fake data in a temp folder only (CONSTITUTION 13).
  2   | // Run (after `npm run build`): npx playwright test --config evidence/T-95/playwright.config.ts
  3   | // Each test states what a SAFE app does. A failing test is the proof of a finding.
  4   | import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
  5   | import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises'
  6   | import { tmpdir } from 'node:os'
  7   | import { join, resolve } from 'node:path'
  8   | import { makeFakeChurch } from '../../scripts/fake-church'
  9   | 
  10  | const MAIN = resolve('out/main/index.js')
  11  | let root: string, hub: string, pkg: string, userData: string, vault: string, id: string, app: ElectronApplication | null = null
  12  | const file = (name: string) => join(vault, 'Người', name)
  13  | const raw = (name: string) => readFile(file(name), 'utf8')
  14  | const logText = () => { const d = new Date(); return readFile(join(vault, '_log', `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}.md`), 'utf8').catch(() => '') }
  15  | 
  16  | test.beforeEach(async () => {
  17  |   root = await mkdtemp(join(tmpdir(), 'cm-t95-'))
  18  |   hub = join(root, 'Hub'); userData = join(root, 'userData')
  19  |   await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  20  |   pkg = await makeFakeChurch(hub, { people: 20, name: 'Tam Dân' })
  21  |   vault = join(pkg, 'Vault')
  22  |   id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  23  |   await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  24  |   await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  25  | })
  26  | test.afterEach(async () => { await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })
  27  | 
  28  | async function launch(): Promise<Page> {
  29  |   app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  30  |   return app.firstWindow()
  31  | }
  32  | async function openPerson(win: Page, name: string, search: string) {
  33  |   await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  34  |   await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  35  |   await win.getByRole('searchbox', { name: 'Tìm người' }).fill(search)
  36  |   await win.locator('.people-table').getByRole('button', { name, exact: true }).click()
  37  |   await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
  38  | }
  39  | const alertText = async (win: Page) => (await win.getByRole('alert').count()) ? (await win.getByRole('alert').first().innerText()).replace(/\s+/g, ' ') : '(no alert)'
  40  | 
  41  | // W1, W2: an ordinary hand-typed person file; the pastor changes only Tên gọi.
  42  | const HAND: [name: string, yaml: string][] = [
  43  |   ['W1 an empty slot typed as "ngay_sinh: " (colon, one space), as a template leaves it', 'ho_ten: Võ Thị Neo\nten_goi: Neo\nngay_sinh: \ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n'],
  44  |   ['W2 a tags list not indented under its key', 'ho_ten: Võ Thị Neo\nten_goi: Neo\ntags:\n- nguoi\n- tin-huu\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n'],
  45  |   ['W2b one line that ends with two spaces', 'ho_ten: Võ Thị Neo\nten_goi: Neo\ndia_chi: 12 Lê Lợi  \ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n'],
  46  | ]
  47  | for (const [name, yaml] of HAND) test(`${name}: changing Tên gọi is saved, and only that line changes`, async () => {
  48  |   const before = `---\n${yaml}---\nThân bài.\n`
  49  |   await writeFile(file('Võ Thị Neo.md'), before)
  50  |   const win = await launch()
  51  |   await openPerson(win, 'Võ Thị Neo', 'vo thi neo')
  52  |   await expect(win.locator('.alert')).toHaveCount(0) // the page shows no warning: the file is a good file
  53  |   await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  54  |   await win.getByLabel('Tên gọi').fill('Bé Neo')
  55  |   await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  56  |   await win.waitForTimeout(1500)
  57  |   const said = await alertText(win), after = await raw('Võ Thị Neo.md')
  58  |   const kept = (await win.getByLabel('Tên gọi').count()) ? await win.getByLabel('Tên gọi').inputValue() : '(form closed)'
  59  |   console.log(`[${name}]\n  the page said: ${said}\n  typed text still in the box: ${kept}\n  file unchanged: ${after === before}\n  log has the person: ${(await logText()).includes('Võ Thị Neo')}`)
  60  |   expect.soft(said, 'an ordinary save must not be refused').toBe('(no alert)')
  61  |   expect.soft(after).toBe(before.replace('ten_goi: Neo', 'ten_goi: Bé Neo'))
  62  | })
  63  | 
  64  | // W3: a list rename is one batch. One person file among them is hand-typed (a line ends with spaces).
  65  | test('W3 Lists: rename Tín hữu while ONE person file has a line that ends with spaces: the rename works, or the page names the file', async () => {
  66  |   const before = '---\nho_ten: Võ Thị Neo\ndia_chi: 12 Lê Lợi  \ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\n'
  67  |   await writeFile(file('Võ Thị Neo.md'), before)
  68  |   const people = join(vault, 'Người'), snap = new Map<string, string>()
  69  |   for (const f of await readdir(people)) snap.set(f, await readFile(join(people, f), 'utf8'))
  70  |   const win = await launch()
  71  |   await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Danh sách' }).click()
  72  |   await win.getByRole('button', { name: 'Đổi tên Tín hữu', exact: true }).click()
  73  |   const box = win.getByRole('textbox', { name: 'Tên mới cho Tín hữu' })
  74  |   await box.fill('Tín hữu chính thức')
  75  |   await box.press('Enter')
  76  |   await win.waitForTimeout(3000)
  77  |   const said = await alertText(win)
  78  |   let changed = 0
  79  |   for (const [f, t] of snap) if (await readFile(join(people, f), 'utf8') !== t) changed++
  80  |   const typed = (await box.count()) ? await box.inputValue() : '(box closed)'
  81  |   console.log(`[W3]\n  the page said: ${said}\n  typed name still in the box: ${typed}\n  person files changed: ${changed} of ${snap.size}\n  list file changed: ${!(await readFile(join(vault, 'Danh sách', 'Trạng thái.md'), 'utf8')).includes('- Tín hữu\n')}\n  log: ${JSON.stringify(await logText())}`)
  82  |   if (said !== '(no alert)') {
  83  |     expect(changed, 'a refused batch writes nothing').toBe(0)
  84  |     expect(typed, 'the typed name is kept').toBe('Tín hữu chính thức')
> 85  |     expect.soft(said, 'the page must say WHICH note stops the rename (there are hundreds)').toContain('Võ Thị Neo')
      |                                                                                             ^ Error: the page must say WHICH note stops the rename (there are hundreds)
  86  |   }
  87  | })
  88  | 
  89  | // W4: delete a phone line and type a new one. The new phone must not get the deleted phone's comment.
  90  | test('W4 delete a phone line and type a new one: the deleted phone\'s comment does not land on the new phone', async () => {
  91  |   const before = '---\nho_ten: Võ Thị Neo\ndien_thoai:\n  - nhan: Di động # số cũ, đừng gọi\n    so: "0901 111 111" # của mẹ\n    ghi: mẹ\n  - nhan: Nhà\n    so: "0282 222 222"\n---\n'
  92  |   await writeFile(file('Võ Thị Neo.md'), before)
  93  |   const win = await launch()
  94  |   await openPerson(win, 'Võ Thị Neo', 'vo thi neo')
  95  |   await win.getByRole('button', { name: 'Sửa', exact: true }).click()
  96  |   await expect(win.getByLabel('Điện thoại')).toHaveValue('Di động: 0901 111 111\nNhà: 0282 222 222')
  97  |   await win.getByLabel('Điện thoại').fill('Cô Tư: 0933 333 333\nNhà: 0282 222 222')
  98  |   await win.getByRole('button', { name: 'Lưu', exact: true }).click()
  99  |   await win.waitForTimeout(1500)
  100 |   const after = await raw('Võ Thị Neo.md')
  101 |   console.log(`[W4] the page said: ${await alertText(win)}\nfile after:\n${after}`)
  102 |   expect.soft(after, 'hidden key of the deleted phone is gone').not.toContain('ghi: mẹ')
  103 |   expect.soft(after, '"old number, do not call" must not sit on the new phone').not.toContain('Cô Tư # số cũ, đừng gọi')
  104 |   expect.soft(after, '"mother\'s" must not sit on the new number').not.toContain('"0933 333 333" # của mẹ')
  105 | })
  106 | 
```