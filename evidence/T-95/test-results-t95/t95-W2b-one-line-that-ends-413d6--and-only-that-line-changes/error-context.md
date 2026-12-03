# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: t95.spec.ts >> W2b one line that ends with two spaces: changing Tên gọi is saved, and only that line changes
- Location: evidence\T-95\t95.spec.ts:47:34

# Error details

```
Error: an ordinary save must not be refused

expect(received).toBe(expected) // Object.is equality

Expected: "(no alert)"
Received: "Ghi chú này đang bị lỗi nên ứng dụng không ghi vào để khỏi làm mất chữ. Hãy mở và sửa nó trong Obsidian, rồi thử lại."
```

```
Error: expect(received).toBe(expected) // Object.is equality

- Expected  - 1
+ Received  + 1

@@ -1,8 +1,8 @@
  ---
  ho_ten: Võ Thị Neo
- ten_goi: Bé Neo
+ ten_goi: Neo
  dia_chi: 12 Lê Lợi  
  trang_thai:
    - ten: Tín hữu
      tu: "2015"
  ---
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
        - heading "Người" [level=2] [ref=e40]
      - region "Võ Thị Neo" [ref=e41]:
        - generic [ref=e42]:
          - generic [aria-hidden] [ref=e43]: TN
          - generic [ref=e44]:
            - heading "Võ Thị Neo" [level=3] [ref=e45]
            - paragraph [ref=e46]: Tín hữu từ 2015
        - alert [ref=e47]: Ghi chú này đang bị lỗi nên ứng dụng không ghi vào để khỏi làm mất chữ. Hãy mở và sửa nó trong Obsidian, rồi thử lại.
        - region "Sửa thông tin" [ref=e48]:
          - generic [ref=e49]:
            - generic [ref=e50]:
              - generic [ref=e51]: Họ tên
              - textbox "Họ tên" [ref=e52]:
                - /placeholder: ""
                - text: Võ Thị Neo
            - generic [ref=e53]:
              - generic [ref=e54]: Danh xưng
              - textbox "Danh xưng" [ref=e55]:
                - /placeholder: ""
            - generic [ref=e56]:
              - generic [ref=e57]: Tên gọi
              - textbox "Tên gọi" [ref=e58]:
                - /placeholder: ""
                - text: Bé Neo
            - generic [ref=e59]:
              - generic [ref=e60]: Giới tính
              - combobox "Giới tính" [ref=e61]:
                - option "Chưa rõ" [selected]
                - option "nam"
                - option "nữ"
            - generic [ref=e62]:
              - generic [ref=e63]: Ngày sinh
              - textbox "Ngày sinh" [ref=e64]:
                - /placeholder: Năm, năm-tháng hoặc năm-tháng-ngày
            - generic [ref=e65]:
              - generic [ref=e66]: Ảnh (tệp trong thư mục ảnh)
              - textbox "Ảnh (tệp trong thư mục ảnh)" [ref=e67]:
                - /placeholder: "Ví dụ: Người/Nguyễn Văn An.jpg"
            - generic [ref=e68]:
              - generic [ref=e69]: Điện thoại
              - textbox "Điện thoại" [ref=e70]:
                - /placeholder: "Mỗi dòng một số, ví dụ: Nhà: 0901 234 567"
            - generic [ref=e71]:
              - generic [ref=e72]: Email
              - textbox "Email" [ref=e73]:
                - /placeholder: Mỗi dòng một địa chỉ
            - generic [ref=e74]:
              - generic [ref=e75]: Địa chỉ
              - textbox "Địa chỉ" [ref=e76]:
                - /placeholder: ""
                - text: 12 Lê Lợi
            - generic [ref=e77]:
              - generic [ref=e78]: Zalo
              - textbox "Zalo" [ref=e79]:
                - /placeholder: ""
            - generic [ref=e80]:
              - generic [ref=e81]: Facebook
              - textbox "Facebook" [ref=e82]:
                - /placeholder: ""
            - generic [ref=e83]:
              - generic [ref=e84]: Công ty
              - textbox "Công ty" [ref=e85]:
                - /placeholder: ""
            - generic [ref=e86]:
              - generic [ref=e87]: Chức danh
              - textbox "Chức danh" [ref=e88]:
                - /placeholder: ""
            - generic [ref=e89]:
              - generic [ref=e90]: Phòng ban
              - textbox "Phòng ban" [ref=e91]:
                - /placeholder: ""
            - generic [ref=e92]:
              - generic [ref=e93]: Ngày đáng nhớ khác
              - textbox "Ngày đáng nhớ khác" [ref=e94]:
                - /placeholder: "Mỗi dòng một ngày, ví dụ: Ngày cưới: 2010-05-20"
            - generic [ref=e95]:
              - generic [ref=e96]: Chức vụ
              - combobox "Chức vụ" [ref=e97]
            - generic [ref=e98]:
              - generic [ref=e99]: Người phụ trách
              - combobox "Người phụ trách" [ref=e100]
            - generic [ref=e101]:
              - generic [ref=e102]: Người chăm sóc
              - combobox "Người chăm sóc" [ref=e103]
            - generic [ref=e104]:
              - generic [ref=e105]: Cách gặp
              - textbox "Cách gặp" [ref=e106]:
                - /placeholder: ""
            - generic [ref=e107]:
              - generic [ref=e108]: Trạng thái
              - combobox "Trạng thái" [ref=e109]:
                - option "Liên hệ"
                - option "Thân hữu"
                - option "Khách"
                - option "Tân tín hữu"
                - option "Tín hữu" [selected]
                - option "Nghỉ nhóm"
                - option "Chuyển Hội Thánh"
                - option "Dứt phép thông công"
                - option "Về với Chúa"
            - generic [ref=e110]:
              - generic [ref=e111]: Ghi chú chung
              - textbox "Ghi chú chung" [ref=e112]: Thân bài.
            - generic [ref=e113]:
              - button "Lưu" [ref=e114] [cursor=pointer]
              - button "Huỷ" [ref=e115] [cursor=pointer]
        - generic [ref=e116]:
          - generic [ref=e117]:
            - heading "Liên hệ" [level=4] [ref=e118]
            - generic [ref=e119]:
              - term [ref=e120]: Địa chỉ
              - definition [ref=e121]: 12 Lê Lợi
          - heading "Công việc" [level=4] [ref=e123]
          - generic [ref=e124]:
            - heading "Hội Thánh" [level=4] [ref=e125]
            - generic [ref=e126]:
              - term [ref=e127]: Tên gọi
              - definition [ref=e128]: Neo
          - heading "Ngày đáng nhớ" [level=4] [ref=e130]
          - generic [ref=e131]:
            - heading "Dòng thời gian" [level=4] [ref=e132]
            - list [ref=e133]:
              - listitem [ref=e134]: 2015 Tín hữu từ 2015
          - generic [ref=e135]:
            - heading "Ghi chú" [level=4] [ref=e136]
            - paragraph [ref=e137]: Thân bài.
          - generic [ref=e139]:
            - generic [ref=e140]: Ghi chú riêng
            - paragraph [ref=e141]: Chỉ lưu trong Hub của Mục sư, không đi theo bàn giao.
            - textbox "Ghi chú riêng" [ref=e142]
            - button "Lưu ghi chú riêng" [ref=e144] [cursor=pointer]
          - generic [ref=e145]:
            - heading "Liên kết đến đây" [level=4] [ref=e146]
            - paragraph [ref=e147]: Chưa có ghi chú nào liên kết đến người này.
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
> 61  |   expect.soft(after).toBe(before.replace('ten_goi: Neo', 'ten_goi: Bé Neo'))
      |                      ^ Error: expect(received).toBe(expected) // Object.is equality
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
  85  |     expect.soft(said, 'the page must say WHICH note stops the rename (there are hundreds)').toContain('Võ Thị Neo')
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