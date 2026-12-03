# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: t86.spec.ts >> R2: after a part-way rename and a restart of the app, the pastor can still finish the rename from the page
- Location: evidence\T-86\t86.spec.ts:199:1

# Error details

```
Error: the file has the new name

expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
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
      - region "Lê Thị Mai Anh" [ref=e41]:
        - generic [ref=e42]:
          - generic [aria-hidden] [ref=e43]: MA
          - generic [ref=e44]:
            - heading "Lê Thị Mai Anh" [level=3] [ref=e45]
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
            - list [ref=e76]:
              - listitem [ref=e77]:
                - button "Đỗ Văn Liên" [ref=e78] [cursor=pointer]
```

# Test source

```ts
  116 | test('B3: changing only the label of a phone the file holds as a number keeps the number (its leading 0) and its other key', async () => {
  117 |   await person('Số Bốn.md', '---\nho_ten: Số Bốn\ndien_thoai:\n  - nhan: Nhà\n    so: 0901234567\n    ghi: số của mẹ\n---\n')
  118 |   const win = await launch()
  119 |   await openPerson(win, 'Số Bốn', 'so bon')
  120 |   await edit(win)
  121 |   const box = win.getByLabel('Điện thoại')
  122 |   console.log('B3 box shows:', JSON.stringify(await box.inputValue()))
  123 |   await box.fill((await box.inputValue()).replace('Nhà', 'Di động'))
  124 |   await save(win); await saved(win)
  125 |   const text = await raw('Số Bốn.md')
  126 |   console.log('B3 file after:\n' + text)
  127 |   expect.soft(text, 'the number keeps its leading 0').toContain('0901234567')
  128 |   expect.soft(text, 'the other key of that phone is kept').toContain('số của mẹ')
  129 | })
  130 | 
  131 | test('B4: a phone that is one number, not a list (dien_thoai: 0901234567), keeps its leading 0 when a line is added', async () => {
  132 |   await person('Số Năm.md', '---\nho_ten: Số Năm\ndien_thoai: 0901234567\nemail: 0123@example.com\n---\n')
  133 |   const win = await launch()
  134 |   await openPerson(win, 'Số Năm', 'so nam')
  135 |   await edit(win)
  136 |   console.log('B4 note under the phone box:', await win.locator('.person-form small').allInnerTexts())
  137 |   await win.getByLabel('Điện thoại').fill('Di động: 0987 654 321')
  138 |   await save(win); await saved(win)
  139 |   const text = await raw('Số Năm.md')
  140 |   console.log('B4 file after:\n' + text)
  141 |   expect(text).toContain('0901234567')
  142 | })
  143 | 
  144 | // ---------- the pending rename ----------
  145 | test('R1: a part-way rename keeps its sentence and Thử lại after leaving and re-opening the page; typed private text is never lost', async () => {
  146 |   await chmod(file('Đỗ Văn Liên.md'), 0o444) // another program holds a note that links to Mai
  147 |   const win = await launch()
  148 |   await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  149 |   const T = 'Chữ riêng đang gõ, chưa lưu'
  150 |   await win.getByLabel('Ghi chú riêng').fill(T)
  151 |   await edit(win)
  152 |   await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  153 |   await save(win)
  154 |   await expect(win.getByRole('alert')).toContainText('Đã lưu một phần')
  155 |   console.log('R1 sentence:', await alerts(win))
  156 |   await expect(retryBtn(win)).toHaveCount(1)
  157 |   await expect(win.getByLabel('Ghi chú riêng')).toHaveValue(T)
  158 |   expect(await exists(file('Lê Thị Mai.md'))).toBe(true)
  159 |   // Thử lại while the note is still held: the same sentence, nothing lost.
  160 |   await retryBtn(win).click(); await win.waitForTimeout(800)
  161 |   await expect(win.getByRole('alert')).toContainText('Đã lưu một phần')
  162 |   await expect(win.getByLabel('Ghi chú riêng')).toHaveValue(T)
  163 |   // Leaving asks first, because of the typed private text.
  164 |   await win.getByRole('button', { name: 'Quay lại' }).click()
  165 |   await expect(win.getByRole('alertdialog')).toBeVisible()
  166 |   await win.getByRole('button', { name: 'Ở lại' }).click()
  167 |   await expect(win.getByLabel('Ghi chú riêng')).toHaveValue(T)
  168 |   await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  169 |   await expect(win.getByText('Đã lưu.')).toBeVisible()
  170 |   console.log('R1 Hub private file under the old file name:', JSON.stringify(await priv('Lê Thị Mai.md')))
  171 |   await win.getByRole('button', { name: 'Huỷ', exact: true }).click()
  172 |   await win.getByRole('button', { name: 'Quay lại' }).click()
  173 |   console.log('R1 asked on leaving with nothing unsaved:', await win.getByRole('alertdialog').count())
  174 |   // Re-open the person: the sentence and Thử lại are still there.
  175 |   await openPerson(win, 'Lê Thị Mai Anh', 'le thi mai', 'Lê Thị Mai')
  176 |   console.log('R1 after re-opening:', await alerts(win), '| Thử lại:', await retryBtn(win).count())
  177 |   await expect(win.getByRole('alert')).toContainText('Đã lưu một phần')
  178 |   await expect(retryBtn(win)).toHaveCount(1)
  179 |   const T2 = T + ' thêm một câu nữa'
  180 |   await win.getByLabel('Ghi chú riêng').fill(T2)
  181 |   await chmod(file('Đỗ Văn Liên.md'), 0o666) // the other program is closed
  182 |   await retryBtn(win).click()
  183 |   await expect.poll(() => exists(file('Lê Thị Mai Anh.md'))).toBe(true)
  184 |   await win.waitForTimeout(800)
  185 |   console.log('R1 after Thử lại: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| private box:', JSON.stringify(await win.getByLabel('Ghi chú riêng').inputValue()))
  186 |   expect(await exists(file('Lê Thị Mai.md'))).toBe(false)
  187 |   expect(await raw('Đỗ Văn Liên.md')).toContain('[[Lê Thị Mai Anh]]')
  188 |   expect(await raw('Đỗ Văn Liên.md')).not.toContain('[[Lê Thị Mai]]')
  189 |   await expect(win.getByRole('alert')).toHaveCount(0)
  190 |   await expect(retryBtn(win)).toHaveCount(0)
  191 |   await expect(win.getByLabel('Ghi chú riêng')).toHaveValue(T2)
  192 |   console.log('R1 Hub private files:', await readdir(join(hub, 'private', id, 'Người')), '| new one holds:', JSON.stringify(await priv('Lê Thị Mai Anh.md')))
  193 |   expect(await priv('Lê Thị Mai Anh.md')).toBe(T)
  194 |   await win.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  195 |   await expect(win.getByText('Đã lưu.')).toBeVisible()
  196 |   expect(await priv('Lê Thị Mai Anh.md')).toBe(T2)
  197 | })
  198 | 
  199 | test('R2: after a part-way rename and a restart of the app, the pastor can still finish the rename from the page', async () => {
  200 |   await chmod(file('Đỗ Văn Liên.md'), 0o444)
  201 |   let win = await launch()
  202 |   await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  203 |   await edit(win)
  204 |   await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  205 |   await save(win)
  206 |   await expect(win.getByRole('alert')).toContainText('Đã lưu một phần')
  207 |   await app!.close(); app = null
  208 |   await chmod(file('Đỗ Văn Liên.md'), 0o666)
  209 |   win = await launch()
  210 |   await openPerson(win, 'Lê Thị Mai Anh', 'le thi mai', 'Lê Thị Mai')
  211 |   console.log('R2 after restart: alerts:', JSON.stringify(await alerts(win)), '| Thử lại:', await retryBtn(win).count(), '| files:', (await readdir(join(vault, 'Người'))).filter(f => f.startsWith('Lê Thị Mai')))
  212 |   await edit(win)
  213 |   await save(win) // the name box already holds the new name
  214 |   await win.waitForTimeout(2000)
  215 |   console.log('R2 after Sửa + Lưu: files:', (await readdir(join(vault, 'Người'))).filter(f => f.startsWith('Lê Thị Mai')), '| Liên says:', (await raw('Đỗ Văn Liên.md')).split('\n')[2])
> 216 |   expect(await exists(file('Lê Thị Mai Anh.md')), 'the file has the new name').toBe(true)
      |                                                                                ^ Error: the file has the new name
  217 | })
  218 | 
  219 | test('R3: Thử lại after "links not fixed", while the repaired note is still held: the page still says what is left and still offers Thử lại', async () => {
  220 |   await person('Hỏng Liên Kết.md', '---\nho_ten: [Hỏng\n---\nGặp [[Lê Thị Mai]] tuần trước.\n')
  221 |   const win = await launch()
  222 |   await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  223 |   await edit(win)
  224 |   await win.getByLabel('Họ tên').fill('Lê Thị Mai Anh')
  225 |   await save(win)
  226 |   await expect(win.getByRole('heading', { name: 'Lê Thị Mai Anh', exact: true })).toBeVisible()
  227 |   await expect(win.getByRole('alert')).toContainText('vẫn dùng tên cũ')
  228 |   await expect(retryBtn(win)).toHaveCount(1)
  229 |   // The pastor repairs the note in another program, which still holds it.
  230 |   await writeFile(file('Hỏng Liên Kết.md'), '---\nho_ten: Hỏng Liên Kết\n---\nGặp [[Lê Thị Mai]] tuần trước.\n')
  231 |   await chmod(file('Hỏng Liên Kết.md'), 0o444)
  232 |   await win.waitForTimeout(2500) // the watcher reads the repaired note
  233 |   await retryBtn(win).click()
  234 |   await win.waitForTimeout(1500)
  235 |   console.log('R3 after Thử lại with the note held: alerts:', JSON.stringify(await alerts(win)), '| Thử lại buttons:', await retryBtn(win).count(), '| the note says:', (await raw('Hỏng Liên Kết.md')).split('\n')[3])
  236 |   expect(await raw('Hỏng Liên Kết.md')).toContain('[[Lê Thị Mai]]') // the link is still dead
  237 |   await expect.soft(win.getByRole('alert'), 'a dead link is left, so the page must still say so').toHaveCount(1, { timeout: 1000 })
  238 |   await expect.soft(retryBtn(win), 'and still offer Thử lại').toHaveCount(1, { timeout: 1000 })
  239 |   await chmod(file('Hỏng Liên Kết.md'), 0o666)
  240 |   if (await retryBtn(win).count()) {
  241 |     await retryBtn(win).click(); await win.waitForTimeout(1500)
  242 |     console.log('R3 after the note is free and Thử lại again: the note says:', (await raw('Hỏng Liên Kết.md')).split('\n')[3], '| alerts:', JSON.stringify(await alerts(win)))
  243 |   } else console.log('R3 no Thử lại button is left on the page; the note still says:', (await raw('Hỏng Liên Kết.md')).split('\n')[3])
  244 | })
  245 | 
  246 | // ---------- T-87: names ----------
  247 | const BAD = ['.', '..', 'CON', 'con.txt', 'LPT1', 'Lê Thị Mai.', 'a:b', 'a/b', 'a\\b', 'a*b', 'x'.repeat(121), '']
  248 | 
  249 | test('N3: the person page refuses the same names on a name edit, says why, and saves nothing', async () => {
  250 |   const before = await raw('Lê Thị Mai.md')
  251 |   const win = await launch()
  252 |   await openPerson(win, 'Lê Thị Mai', 'le thi mai')
  253 |   await edit(win)
  254 |   for (const name of BAD) {
  255 |     await win.getByLabel('Họ tên').fill(name)
  256 |     await save(win)
  257 |     await expect(win.getByRole('alert'), JSON.stringify(name)).toHaveCount(1)
  258 |     console.log(`N3 ${JSON.stringify(name.length > 30 ? `x × ${name.length}` : name)} -> ${await alerts(win)}`)
  259 |     expect(await raw('Lê Thị Mai.md'), JSON.stringify(name)).toBe(before)
  260 |   }
  261 |   expect((await readdir(join(vault, 'Người'))).filter(f => !/^(Lê Thị Mai|Đỗ Văn Liên)\.md$/.test(f)).length).toBe(5) // only the 5 fake people besides
  262 |   // A name typed in NFD: saved, and the file name is NFC.
  263 |   await win.getByLabel('Họ tên').fill(nfd('Lê Thị Mai Ánh'))
  264 |   await save(win)
  265 |   await expect(win.getByRole('heading', { name: 'Lê Thị Mai Ánh', exact: true })).toBeVisible()
  266 |   await expect.poll(() => exists(file('Lê Thị Mai Ánh.md'))).toBe(true)
  267 |   await saved(win)
  268 |   const files = await readdir(join(vault, 'Người'))
  269 |   console.log('N3 NFD name -> file is NFC:', files.includes('Lê Thị Mai Ánh.md'), '| ho_ten is NFC:', (await data('Lê Thị Mai Ánh.md')).ho_ten === 'Lê Thị Mai Ánh', '| Liên:', (await raw('Đỗ Văn Liên.md')).split('\n')[2])
  270 |   expect(files).toContain('Lê Thị Mai Ánh.md')
  271 |   expect(await raw('Đỗ Văn Liên.md')).toContain('[[Lê Thị Mai Ánh]]')
  272 | })
  273 | 
  274 | test('N4: Thêm người: empty and space names, an NFD name, 120 and 121 letters; Escape and focus', async () => {
  275 |   const win = await launch()
  276 |   await win.getByRole('navigation', { name: 'Các mục' }).getByRole('button', { name: 'Người' }).click()
  277 |   const add = win.getByRole('button', { name: 'Thêm người' })
  278 |   const form = win.getByRole('region', { name: 'Thêm người' })
  279 |   const count = async () => (await readdir(join(vault, 'Người'))).length
  280 |   const n0 = await count()
  281 |   await add.click()
  282 |   for (const name of ['', '   ', '. ', ' CON ', 'ế'.repeat(121)]) {
  283 |     await form.getByLabel('Họ tên').fill(name)
  284 |     await form.getByRole('button', { name: 'Lưu', exact: true }).click()
  285 |     await expect(form.getByRole('alert'), JSON.stringify(name)).toHaveCount(1)
  286 |     console.log(`N4 ${JSON.stringify(name.length > 30 ? `ế × ${name.length}` : name)} -> ${await form.getByRole('alert').innerText()}`)
  287 |     expect(await count(), JSON.stringify(name)).toBe(n0)
  288 |   }
  289 |   await form.getByLabel('Họ tên').fill(nfd('Trần Thị Ánh Nguyệt'))
  290 |   await form.getByRole('button', { name: 'Lưu', exact: true }).click()
  291 |   await expect(form).toHaveCount(0)
  292 |   console.log('N4 NFD name -> file is NFC:', (await readdir(join(vault, 'Người'))).includes('Trần Thị Ánh Nguyệt.md'), '| focus after save is on:', await win.evaluate(() => (document.activeElement as HTMLElement)?.innerText))
  293 |   expect(await readdir(join(vault, 'Người'))).toContain('Trần Thị Ánh Nguyệt.md')
  294 |   await expect(add).toBeFocused()
  295 |   await add.press('Enter')
  296 |   await expect(form.getByLabel('Họ tên')).toBeFocused()
  297 |   await form.getByLabel('Họ tên').fill('ế'.repeat(120))
  298 |   await form.getByRole('button', { name: 'Lưu', exact: true }).click()
  299 |   await expect(form).toHaveCount(0)
  300 |   expect(await readdir(join(vault, 'Người'))).toContain('ế'.repeat(120) + '.md')
  301 |   // Escape with typed text in the form.
  302 |   await add.press('Enter')
  303 |   await form.getByLabel('Họ tên').fill('Nguyễn Văn Đang Gõ')
  304 |   await form.getByLabel('Địa chỉ').fill('12 Lý Thường Kiệt, một địa chỉ dài vừa gõ xong')
  305 |   const n1 = await count()
  306 |   await win.keyboard.press('Escape')
  307 |   await win.waitForTimeout(300)
  308 |   console.log('N4 Escape with typed text: form open:', await form.count(), '| asked first:', await win.getByRole('alertdialog').count(), '| focus on:', await win.evaluate(() => (document.activeElement as HTMLElement)?.innerText))
  309 |   expect(await count()).toBe(n1) // nothing saved by Escape
  310 |   if (!(await form.count())) {
  311 |     await expect(add).toBeFocused()
  312 |     await add.press('Enter')
  313 |     console.log('N4 the name box after opening again:', JSON.stringify(await form.getByLabel('Họ tên').inputValue()))
  314 |   }
  315 | })
  316 | 
```