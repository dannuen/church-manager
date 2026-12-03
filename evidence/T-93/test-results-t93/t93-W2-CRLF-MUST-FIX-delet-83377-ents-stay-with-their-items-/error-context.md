# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: t93.spec.ts >> W2 CRLF MUST-FIX: delete the first phone line and change the label of the second in one save: only those lines change (the kept number keeps its 0, comments stay with their items)
- Location: evidence\T-93\t93.spec.ts:65:3

# Error details

```
Error: the kept number keeps its leading 0

expect(received).toContain(expected) // indexOf

Expected substring: "so: 0281234567 # bàn"
Received string:    "---·
ho_ten: Hai Số·
dien_thoai:·
  - nhan: Nhà riêng # số cũ, đừng gọi·
    so: 281234567·
    ghi: mẹ·
ma: 007·
---·
Thân bài.·
"
```

```
Error: the comment of the deleted phone is gone with it

expect(received).not.toContain(expected) // indexOf

Expected substring: not "số cũ, đừng gọi"
Received string:        "---
ho_ten: Hai Số
dien_thoai:
  - nhan: Nhà riêng # số cũ, đừng gọi
    so: 281234567
    ghi: mẹ
ma: 007
---
Thân bài.
"
```

```
Error: expect(received).toBe(expected) // Object.is equality

- Expected  - 2
+ Received  + 2

  ---
  ho_ten: Hai Số
  dien_thoai:
-   - nhan: Nhà riêng
+   - nhan: Nhà riêng # số cũ, đừng gọi
-     so: 0281234567 # bàn
+     so: 281234567
      ghi: mẹ
  ma: 007
  ---
  Thân bài.
  ↵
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
      - region "Hai Số" [ref=e41]:
        - generic [ref=e42]:
          - generic [aria-hidden] [ref=e43]: HS
          - generic [ref=e44]:
            - heading "Hai Số" [level=3] [ref=e45]
            - paragraph [ref=e46]: Chưa có trạng thái
        - generic [ref=e47]:
          - button "Sửa" [ref=e48] [cursor=pointer]
          - button "Đổi trạng thái" [ref=e49] [cursor=pointer]
          - button "Thêm mốc" [ref=e50] [cursor=pointer]
        - generic [ref=e51]:
          - generic [ref=e52]:
            - heading "Liên hệ" [level=4] [ref=e53]
            - generic [ref=e54]:
              - term [ref=e55]: Điện thoại
              - definition [ref=e56]:
                - generic [ref=e57]: "Nhà riêng: 281234567"
          - heading "Công việc" [level=4] [ref=e59]
          - heading "Hội Thánh" [level=4] [ref=e61]
          - heading "Ngày đáng nhớ" [level=4] [ref=e63]
          - generic [ref=e64]:
            - heading "Dòng thời gian" [level=4] [ref=e65]
            - paragraph [ref=e66]: Chưa có mốc nào.
          - generic [ref=e67]:
            - heading "Ghi chú" [level=4] [ref=e68]
            - paragraph [ref=e69]: Thân bài.
          - generic [ref=e71]:
            - generic [ref=e72]: Ghi chú riêng
            - paragraph [ref=e73]: Chỉ lưu trong Hub của Mục sư, không đi theo bàn giao.
            - textbox "Ghi chú riêng" [ref=e74]
            - button "Lưu ghi chú riêng" [ref=e76] [cursor=pointer]
          - generic [ref=e77]:
            - heading "Liên kết đến đây" [level=4] [ref=e78]
            - paragraph [ref=e79]: Chưa có ghi chú nào liên kết đến người này.
```

# Test source

```ts
  1   | // T-93 Reviewer probes in the real window for 667ceb3 (T-92). Fake data in a temp folder only (CONSTITUTION 13).
  2   | // Run (after `npm run build`): npx playwright test --config evidence/T-93/playwright.config.ts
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
  17  |   root = await mkdtemp(join(tmpdir(), 'cm-t93-'))
  18  |   hub = join(root, 'Hub'); userData = join(root, 'userData')
  19  |   await mkdir(join(hub, '_app'), { recursive: true }); await mkdir(userData)
  20  |   pkg = await makeFakeChurch(hub, { people: 5, name: 'Tam Dân' })
  21  |   vault = join(pkg, 'Vault')
  22  |   id = JSON.parse(await readFile(join(vault, '_app', 'church.json'), 'utf8')).id
  23  |   await writeFile(join(hub, '_app', 'churches.json'), JSON.stringify([{ id, name: 'Tam Dân', dir: pkg, archived: false }]))
  24  |   await writeFile(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: id }))
  25  |   await writeFile(file('Lê Thị Mai.md'), '---\nho_ten: Lê Thị Mai\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\nGhi chú chung của Mai.\n')
  26  | })
  27  | test.afterEach(async () => { await app?.close().catch(() => {}); app = null; await rm(root, { recursive: true, force: true }) })
  28  | 
  29  | async function launch(): Promise<Page> {
  30  |   app = await _electron.launch({ args: [MAIN, `--user-data-dir=${userData}`] })
  31  |   return app.firstWindow()
  32  | }
  33  | async function openPerson(win: Page, name: string, search: string) {
  34  |   await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  35  |   await win.locator('.people-filters').getByRole('button', { name: 'Tất cả', exact: true }).click()
  36  |   await win.getByRole('searchbox', { name: 'Tìm người' }).fill(search)
  37  |   await win.locator('.people-table').getByRole('button', { name, exact: true }).click()
  38  |   await expect(win.getByRole('heading', { name, exact: true })).toBeVisible()
  39  | }
  40  | const edit = (win: Page) => win.getByRole('button', { name: 'Sửa', exact: true }).click()
  41  | const save = (win: Page) => win.getByRole('button', { name: 'Lưu', exact: true }).click()
  42  | const saved = (win: Page) => expect(win.getByRole('button', { name: 'Sửa', exact: true })).toBeVisible()
  43  | const alerts = async (win: Page) => (await win.getByRole('alert').allInnerTexts()).join(' || ')
  44  | 
  45  | for (const [en, eol] of [['LF', '\n'], ['CRLF', '\r\n']] as const)
  46  |   test(`W1 ${en} MUST-FIX: a note with a link under a key written ~ (and one under null inside a map): renaming Mai leaves no old link, or the page says so`, async () => {
  47  |     const before = '---\ntieu_de: Ban chấp sự # giữ\n~: "[[Lê Thị Mai]]"\nban:\n  2023: "[[Lê Thị Mai]]"\n  null: "[[Lê Thị Mai]]"\nma: 007\n---\nGhi chú.\n'.replace(/\n/g, eol)
  48  |     await writeFile(join(vault, 'Ban chấp sự.md'), before)
  49  |     const win = await launch()
  50  |     await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  51  |     await edit(win)
  52  |     await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  53  |     await save(win)
  54  |     await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh', exact: true })).toBeVisible()
  55  |     await win.waitForTimeout(1000)
  56  |     const text = await readFile(join(vault, 'Ban chấp sự.md'), 'utf8'), said = await alerts(win)
  57  |     console.log(`W1 ${en} alerts on the page: ${JSON.stringify(said)}\nW1 file after:\n${text.replace(/\r/g, '<CR>')}W1 log:\n${await logText()}`)
  58  |     if (!said) {
  59  |       expect.soft(text, 'no link with the old name is left, and the page showed no warning').not.toContain('[[Lê Thị Mai]]')
  60  |       expect.soft(text).toBe(before.replaceAll('[[Lê Thị Mai]]', '[[Lê Thị Mai Anh]]'))
  61  |     } else expect.soft(text, 'a note the page says it did not fix keeps every byte').toBe(before)
  62  |   })
  63  | 
  64  | for (const [en, eol] of [['LF', '\n'], ['CRLF', '\r\n']] as const)
  65  |   test(`W2 ${en} MUST-FIX: delete the first phone line and change the label of the second in one save: only those lines change (the kept number keeps its 0, comments stay with their items)`, async () => {
  66  |     const before = '---\nho_ten: Hai Số\ndien_thoai:\n  - nhan: Di động # số cũ, đừng gọi\n    so: 0901234567\n  - nhan: Nhà\n    so: 0281234567 # bàn\n    ghi: mẹ\nma: 007\n---\nThân bài.\n'.replace(/\n/g, eol)
  67  |     await writeFile(file('Hai Số.md'), before)
  68  |     const win = await launch()
  69  |     await openPerson(win, 'Hai Số', 'hai so')
  70  |     await edit(win)
  71  |     const box = win.getByLabel('Điện thoại')
  72  |     const lines = (await box.inputValue()).split('\n')
  73  |     console.log(`W2 ${en} box before: ${JSON.stringify(lines)}`)
  74  |     await box.fill(lines[1].replace('Nhà', 'Nhà riêng'))
  75  |     await save(win); await saved(win)
  76  |     const text = await raw('Hai Số.md')
  77  |     console.log(`W2 ${en} alerts: ${JSON.stringify(await alerts(win))}\nW2 file after:\n${text.replace(/\r/g, '<CR>')}`)
  78  |     expect.soft(text, 'the kept number keeps its leading 0').toContain('so: 0281234567 # bàn')
  79  |     expect.soft(text, 'the comment of the deleted phone is gone with it').not.toContain('số cũ, đừng gọi')
> 80  |     expect.soft(text).toBe('---\nho_ten: Hai Số\ndien_thoai:\n  - nhan: Nhà riêng\n    so: 0281234567 # bàn\n    ghi: mẹ\nma: 007\n---\nThân bài.\n'.replace(/\n/g, eol))
      |                       ^ Error: expect(received).toBe(expected) // Object.is equality
  81  |   })
  82  | 
  83  | test('W3: Thêm người: a double click on Lưu makes one file and one log line; Escape and Huỷ with typed text ask first', async () => {
  84  |   const win = await launch()
  85  |   await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  86  |   const form = win.getByRole('region', { name: 'Thêm người' })
  87  |   const ask = win.getByRole('alertdialog', { name: 'Bỏ chữ chưa lưu?' })
  88  |   await win.getByRole('button', { name: 'Thêm người' }).click()
  89  |   await form.getByLabel('Họ tên').fill('Lê Văn Đôi')
  90  |   await form.getByLabel('Điện thoại').fill('Nhà: 0901 234 567')
  91  |   await win.keyboard.press('Escape')
  92  |   await expect(ask, 'Escape with typed text asks').toBeVisible()
  93  |   await ask.getByRole('button', { name: 'Ở lại' }).click()
  94  |   await form.getByRole('button', { name: 'Huỷ' }).click()
  95  |   await expect(ask, 'Huỷ with typed text asks').toBeVisible()
  96  |   await ask.getByRole('button', { name: 'Ở lại' }).click()
  97  |   await expect(form.getByLabel('Họ tên')).toHaveValue('Lê Văn Đôi')
  98  |   await expect(form.getByLabel('Điện thoại')).toHaveValue('Nhà: 0901 234 567')
  99  |   await form.getByRole('button', { name: 'Lưu', exact: true }).dblclick()
  100 |   await win.waitForTimeout(1500)
  101 |   const files = (await readdir(join(vault, 'Người'))).filter(f => f.normalize('NFC').startsWith('Lê Văn Đôi'))
  102 |   const log = (await logText()).split('\n').filter(l => l.includes('Lê Văn Đôi'))
  103 |   console.log(`W3 files: ${JSON.stringify(files)}\nW3 log lines: ${JSON.stringify(log)}\nW3 alerts: ${JSON.stringify(await alerts(win))}`)
  104 |   expect.soft(files).toEqual(['Lê Văn Đôi.md'])
  105 |   expect.soft(log.length, 'one log line').toBe(1)
  106 |   expect.soft(await alerts(win)).toBe('')
  107 | })
  108 | 
  109 | test('W4: Sửa: Lưu is greyed while a save runs (the file is slow to write), one log line; the header reads "… tuổi · Tín hữu từ 2015"', async () => {
  110 |   await writeFile(file('Có Tuổi.md'), '---\nho_ten: Có Tuổi\nngay_sinh: 1990-01-01\ntrang_thai:\n  - ten: Tín hữu\n    tu: "2015"\n---\n')
  111 |   const win = await launch()
  112 |   await openPerson(win, 'Có Tuổi', 'co tuoi')
  113 |   const sub = await win.locator('.person-sub').innerText()
  114 |   console.log('W4 header: ' + JSON.stringify(sub))
  115 |   expect.soft(sub).toMatch(/^\d+ tuổi · Tín hữu từ 2015$/)
  116 |   await edit(win)
  117 |   await win.getByLabel('Zalo').fill('0911')
  118 |   const lưu = win.getByRole('button', { name: 'Lưu', exact: true })
  119 |   // Three clicks sent from the page in one tick, faster than a person can click.
  120 |   const disabledSeen = await lưu.evaluate((b: HTMLButtonElement) => { b.click(); const d1 = b.disabled; b.click(); b.click(); return [d1, b.disabled] })
  121 |   await saved(win)
  122 |   await win.waitForTimeout(700)
  123 |   const log = (await logText()).split('\n').filter(l => l.includes('Có Tuổi'))
  124 |   console.log(`W4 Lưu disabled right after the clicks: ${JSON.stringify(disabledSeen)}\nW4 log lines: ${JSON.stringify(log)}\nW4 alerts: ${JSON.stringify(await alerts(win))}`)
  125 |   expect.soft(log.length, 'one log line').toBe(1)
  126 |   expect.soft(await alerts(win)).toBe('')
  127 | })
  128 | 
```