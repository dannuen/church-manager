# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: t89.spec.ts >> T4: a second, different rename while "links not fixed" is showing: the page does not go quiet while the first dead link is still there
- Location: evidence\T-89\t89.spec.ts:182:1

# Error details

```
Error: a dead link is left, so the page should still say so

expect(locator).toHaveCount(expected) failed

Locator:  getByRole('alert')
Expected: 1
Received: 0
Timeout:  1000ms

Call log:
  - a dead link is left, so the page should still say so getByRole('alert') with timeout 1000ms
  - waiting for getByRole('alert')
    11 × locator resolved to 0 elements
       - unexpected value "0"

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
      - region "Lê Thị Mai Anh Thư" [ref=e41]:
        - generic [ref=e42]:
          - generic [aria-hidden] [ref=e43]: AT
          - generic [ref=e44]:
            - heading "Lê Thị Mai Anh Thư" [level=3] [ref=e45]
            - paragraph [ref=e46]: Tín hữu từ 2015
        - generic [ref=e47]:
          - button "Sửa" [ref=e48] [cursor=pointer]
          - button "Đổi trạng thái" [ref=e49] [cursor=pointer]
          - button "Thêm mốc" [ref=e50] [cursor=pointer]
        - generic [ref=e51]:
          - heading "Liên hệ" [level=4] [ref=e53]
          - heading "Công việc" [level=4] [ref=e55]
          - heading "Hội Thánh" [level=4] [ref=e57]
          - heading "Ngày đáng nhớ" [level=4] [ref=e59]
          - generic [ref=e60]:
            - heading "Dòng thời gian" [level=4] [ref=e61]
            - list [ref=e62]:
              - listitem [ref=e63]: 2015 Tín hữu từ 2015
          - generic [ref=e64]:
            - heading "Ghi chú" [level=4] [ref=e65]
            - paragraph [ref=e66]: Ghi chú chung của Mai.
          - generic [ref=e68]:
            - generic [ref=e69]: Ghi chú riêng
            - paragraph [ref=e70]: Chỉ lưu trong Hub của Mục sư, không đi theo bàn giao.
            - textbox "Ghi chú riêng" [ref=e71]
            - button "Lưu ghi chú riêng" [ref=e73] [cursor=pointer]
          - generic [ref=e74]:
            - heading "Liên kết đến đây" [level=4] [ref=e75]
            - paragraph [ref=e76]: Chưa có ghi chú nào liên kết đến người này.
```

# Test source

```ts
  93  |   expect.soft(text, 'still a date').toContain('ngay: 2010-05-21')
  94  |   expect.soft(text, 'the other key is kept').toContain('lap_lai: true')
  95  | })
  96  | 
  97  | // ---------- Thử lại stays until the links are fixed ----------
  98  | async function linksNotFixed(win: Page) {
  99  |   await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  100 |   await edit(win)
  101 |   await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  102 |   await save(win)
  103 |   await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh', exact: true })).toBeVisible()
  104 |   await expect(win.getByRole('alert')).toContainText('vẫn dùng tên cũ')
  105 |   await expect(retryBtn(win)).toHaveCount(1)
  106 | }
  107 | const BROKEN = '---\nho_ten: [Hỏng\n---\nGặp [[Lê Thị Mai]] tuần trước.\n'
  108 | const REPAIRED = '---\nho_ten: Hỏng Liên Kết\n---\nGặp [[Lê Thị Mai]] tuần trước.\n'
  109 | const link = async () => (await raw('Hỏng Liên Kết.md')).split('\n')[3]
  110 | 
  111 | test('T1 (note_changed): Thử lại right after the repaired note was changed again outside: the sentence and Thử lại stay, and the next Thử lại fixes the link', async () => {
  112 |   await person('Hỏng Liên Kết.md', BROKEN)
  113 |   const win = await launch()
  114 |   await linksNotFixed(win)
  115 |   await writeFile(file('Hỏng Liên Kết.md'), REPAIRED)
  116 |   await win.waitForTimeout(2500) // the watcher reads the repaired note
  117 |   // Changed again outside; Thử lại is pressed before the watcher has read it.
  118 |   await writeFile(file('Hỏng Liên Kết.md'), REPAIRED + 'Thêm một dòng ở ngoài.\n')
  119 |   await retryBtn(win).click()
  120 |   await win.waitForTimeout(400)
  121 |   console.log('T1 after Thử lại on a note changed outside: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the note says:', await link())
  122 |   if ((await link()).includes('[[Lê Thị Mai]]')) {
  123 |     await expect.soft(win.getByRole('alert'), 'a dead link is left, so the page must still say so').toHaveCount(1, { timeout: 1000 })
  124 |     await expect.soft(retryBtn(win), 'and still offer Thử lại').toHaveCount(1, { timeout: 1000 })
  125 |     await win.waitForTimeout(2500)
  126 |     if (await retryBtn(win).count()) { await retryBtn(win).click(); await win.waitForTimeout(1500) }
  127 |   } else console.log('T1 note: the watcher was faster than the click, so this run did not reach note_changed')
  128 |   console.log('T1 in the end: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the note says:', await link())
  129 |   expect.soft(await link()).toContain('[[Lê Thị Mai Anh]]')
  130 |   expect.soft(await raw('Hỏng Liên Kết.md'), 'the outside edit is kept').toContain('Thêm một dòng ở ngoài.')
  131 |   await expect.soft(retryBtn(win)).toHaveCount(0)
  132 | })
  133 | 
  134 | test('T2 (note_locked; the page is left and opened again; another field is saved): the sentence and Thử lại stay until the link is fixed', async () => {
  135 |   await person('Hỏng Liên Kết.md', BROKEN)
  136 |   const win = await launch()
  137 |   await linksNotFixed(win)
  138 |   await writeFile(file('Hỏng Liên Kết.md'), REPAIRED)
  139 |   await chmod(file('Hỏng Liên Kết.md'), 0o444)
  140 |   await win.waitForTimeout(2500)
  141 |   for (let i = 1; i <= 2; i++) {
  142 |     await retryBtn(win).click(); await win.waitForTimeout(1200)
  143 |     console.log(`T2 Thử lại ${i} with the note held: alerts:`, JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count())
  144 |     await expect.soft(win.getByRole('alert')).toContainText('vẫn dùng tên cũ', { timeout: 1000 })
  145 |     await expect.soft(retryBtn(win)).toHaveCount(1, { timeout: 1000 })
  146 |   }
  147 |   await win.getByRole('button', { name: 'Quay lại' }).first().click()
  148 |   await openPerson(win, 'Lê Thị Mai Anh', 'le thi mai')
  149 |   console.log('T2 after leaving and opening the person again: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count())
  150 |   await expect.soft(retryBtn(win)).toHaveCount(1, { timeout: 1000 })
  151 |   // Sửa and Lưu of another field while the link is still dead must not remove the sentence either.
  152 |   await edit(win)
  153 |   await win.getByLabel('Zalo').fill('0911')
  154 |   await save(win); await win.waitForTimeout(1200)
  155 |   console.log('T2 after Sửa + Lưu of Zalo: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the note says:', await link(), '| files:', (await readdir(join(vault, 'Người'))).filter(f => f.startsWith('Lê Thị Mai')))
  156 |   expect(await link()).toContain('[[Lê Thị Mai]]')
  157 |   await expect.soft(retryBtn(win), 'Thử lại is still offered after an unrelated save').toHaveCount(1, { timeout: 1000 })
  158 |   await chmod(file('Hỏng Liên Kết.md'), 0o666)
  159 |   if (await retryBtn(win).count()) { await retryBtn(win).click(); await win.waitForTimeout(1500) }
  160 |   console.log('T2 in the end: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the note says:', await link())
  161 |   expect.soft(await link()).toContain('[[Lê Thị Mai Anh]]')
  162 | })
  163 | 
  164 | test('T3 (not found): main has forgotten the unfinished rename, so Thử lại is answered "not found": the sentence and Thử lại stay while the link is dead', async () => {
  165 |   await person('Hỏng Liên Kết.md', BROKEN)
  166 |   const win = await launch()
  167 |   await linksNotFixed(win)
  168 |   await writeFile(file('Hỏng Liên Kết.md'), REPAIRED)
  169 |   await win.waitForTimeout(2500)
  170 |   // The church is opened again behind the page: main starts a new store and no longer knows the unfinished rename.
  171 |   await win.evaluate((cid: string) => (window as any).church.openChurch(cid), id)
  172 |   await win.waitForTimeout(500)
  173 |   for (let i = 1; i <= 2; i++) {
  174 |     await retryBtn(win).click(); await win.waitForTimeout(1200)
  175 |     console.log(`T3 Thử lại ${i}, answered by a fresh store: alerts:`, JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the note says:', await link())
  176 |     expect(await link()).toContain('[[Lê Thị Mai]]')
  177 |     await expect.soft(win.getByRole('alert'), 'a dead link is left, so the page must still say so').toHaveCount(1, { timeout: 1000 })
  178 |     await expect.soft(retryBtn(win), 'and still offer Thử lại').toHaveCount(1, { timeout: 1000 })
  179 |   }
  180 | })
  181 | 
  182 | test('T4: a second, different rename while "links not fixed" is showing: the page does not go quiet while the first dead link is still there', async () => {
  183 |   await person('Hỏng Liên Kết.md', BROKEN)
  184 |   const win = await launch()
  185 |   await linksNotFixed(win)
  186 |   await edit(win)
  187 |   await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh Thư')
  188 |   await save(win)
  189 |   await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh Thư', exact: true })).toBeVisible()
  190 |   await win.waitForTimeout(800)
  191 |   console.log('T4 after the second rename: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| the broken note says:', await link(), '| files:', (await readdir(join(vault, 'Người'))).filter(f => f.startsWith('Lê Thị Mai')))
  192 |   expect(await link()).toContain('[[Lê Thị Mai]]') // still a dead link: there is no Lê Thị Mai.md
> 193 |   await expect.soft(win.getByRole('alert'), 'a dead link is left, so the page should still say so').toHaveCount(1, { timeout: 1000 })
      |                                                                                                     ^ Error: a dead link is left, so the page should still say so
  194 | })
  195 | 
  196 | // ---------- Escape on Thêm người ----------
  197 | test('E1: Escape on Thêm người asks before dropping typed text, in every box; with nothing typed it closes at once', async () => {
  198 |   const win = await launch()
  199 |   await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  200 |   const add = win.getByRole('button', { name: 'Thêm người' })
  201 |   const form = win.getByRole('region', { name: 'Thêm người' })
  202 |   const ask = win.getByRole('alertdialog')
  203 |   const n0 = (await readdir(join(vault, 'Người'))).length
  204 |   // Nothing typed: closes at once.
  205 |   await add.press('Enter'); await expect(form).toHaveCount(1)
  206 |   await win.keyboard.press('Escape')
  207 |   await expect(form).toHaveCount(0); await expect(ask).toHaveCount(0); await expect(add).toBeFocused()
  208 |   // Typed, then wiped: nothing to lose, closes at once.
  209 |   await add.press('Enter')
  210 |   await form.getByLabel('Họ tên').fill('abc'); await form.getByLabel('Họ tên').fill('')
  211 |   await win.keyboard.press('Escape')
  212 |   console.log('E1 typed then wiped: form open:', await form.count(), '| asked:', await ask.count())
  213 |   await expect.soft(form).toHaveCount(0)
  214 |   if (await ask.count()) await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  215 |   // Typed in each kind of box: Escape asks; Escape again and Ở lại both keep the text.
  216 |   for (const [label, text] of [['Họ tên', 'Nguyễn Văn Đang Gõ'], ['Điện thoại', 'Nhà: 0901'], ['Địa chỉ', '12 Lý Thường Kiệt']] as const) {
  217 |     await add.press('Enter')
  218 |     const box = form.getByLabel(label, { exact: true })
  219 |     await box.fill(text)
  220 |     await box.press('Escape')
  221 |     await expect.soft(ask, `${label}: asked first`).toHaveCount(1)
  222 |     await expect.soft(ask.getByRole('button', { name: 'Ở lại' }), `${label}: the safe button has the focus`).toBeFocused()
  223 |     await win.keyboard.press('Escape') // Escape in the question means stay
  224 |     await expect.soft(ask).toHaveCount(0)
  225 |     await expect.soft(box, `${label}: text kept after Escape twice`).toHaveValue(text)
  226 |     console.log(`E1 ${label}: after Escape, Escape: form open: ${await form.count()} | text: ${JSON.stringify(await box.inputValue())} | focus in the form: ${await win.evaluate(() => !!document.activeElement?.closest('.people-add'))}`)
  227 |     await win.keyboard.press('Escape')
  228 |     await ask.getByRole('button', { name: 'Ở lại' }).click()
  229 |     await expect.soft(box, `${label}: text kept after Ở lại`).toHaveValue(text)
  230 |     await win.keyboard.press('Escape')
  231 |     await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  232 |     await expect.soft(form, `${label}: closed after Bỏ chữ đã gõ`).toHaveCount(0)
  233 |     await expect.soft(add).toBeFocused()
  234 |   }
  235 |   // Typed notes only (the last text area of the form).
  236 |   await add.press('Enter')
  237 |   const note = form.locator('textarea').last()
  238 |   await note.fill('Ghi chú đang gõ')
  239 |   await note.press('Escape')
  240 |   console.log('E1 only the last text area typed: asked:', await ask.count())
  241 |   await expect.soft(ask).toHaveCount(1)
  242 |   if (await ask.count()) await ask.getByRole('button', { name: 'Bỏ chữ đã gõ' }).click()
  243 |   // After dropping, the next form is empty and Escape closes it at once.
  244 |   await add.press('Enter')
  245 |   await expect(form.getByLabel('Họ tên')).toHaveValue('')
  246 |   await win.keyboard.press('Escape')
  247 |   await expect.soft(form).toHaveCount(0); await expect.soft(ask).toHaveCount(0)
  248 |   expect((await readdir(join(vault, 'Người'))).length, 'Escape saved nothing').toBe(n0)
  249 | })
  250 | 
```