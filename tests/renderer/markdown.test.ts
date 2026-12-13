// The one markdown renderer (docs/plans/plan-9.md decision 1): safe HTML only.
import { renderMarkdown, mediaImage } from '../../src/renderer/markdown'

const people = new Set(['Nguyễn Văn An'])
const opts = {
  link: (name: string) => (people.has(name) ? { page: 'person', arg: name } : null),
  image: mediaImage
}
const md = (s: string) => renderMarkdown(s, opts)

test('headings, tables and task lists draw as HTML', () => {
  expect(md('# Tiêu đề')).toContain('<h1')
  expect(md('| A | B |\n|---|---|\n| 1 | 2 |')).toContain('<table>')
  const task = md('- [ ] việc')
  expect(task).toMatch(/<input[^>]*type="checkbox"/)
  expect(task).toMatch(/<input[^>]*disabled/)
})

test('raw HTML shows as text, word for word', () => {
  const s = md('<script>alert(1)</script>')
  expect(s).toContain('&lt;script&gt;')
  expect(s).not.toContain('<script')
  const i = md('chữ <img src=x onerror=alert(1)> chữ')
  expect(i).not.toContain('<img')
  expect(i).toContain('&lt;img src=x onerror=alert(1)&gt;')
  expect(md('<div onclick="x()">a</div>')).not.toContain('<div')
})

test('[[links]]: found → a note link with its page; unknown → missing, no click', () => {
  const s = md('Xem [[Nguyễn Văn An|anh An]] và [[Nguyễn Văn An#Gia đình]].')
  expect(s).toContain('data-page="person"')
  expect(s).toContain('data-arg="Nguyễn Văn An"')
  expect(s).toContain('>anh An</a>')
  const m = md('[[Người Lạ]]')
  expect(m).toContain('class="note-link missing"')
  expect(m).not.toContain('<a')
})

test('web links get data-web; other schemes are text only', () => {
  expect(md('[trang](https://example.org/a?b=1&c=2)')).toContain('href="https://example.org/a?b=1&amp;c=2" class="web-link" data-web')
  const j = md('[x](javascript:alert(1))')
  expect(j).not.toContain('href="javascript:')
  expect(j).not.toContain('<a')
  expect(md('[x](file:///C:/a)')).not.toContain('<a')
  expect(md('[mục](#phan-2)')).toContain('href="#phan-2"')
})

test('images load only from the media folder and only image types', () => {
  expect(md('![](../../x.jpg)')).not.toContain('<img')
  expect(md('![[../x.jpg]]')).not.toContain('<img')
  expect(md('![](https://example.org/x.jpg)')).not.toContain('<img')
  expect(md('![[Lịch sử/a.heic]]')).not.toContain('<img')
  const ok = md('![[Lịch sử/nhà thờ 1995.jpg]]')
  expect(ok).toContain('<img')
  expect(ok).toContain('src="church-file://media/L%E1%BB%8Bch%20s%E1%BB%AD/nh%C3%A0%20th%E1%BB%9D%201995.jpg"')
  expect(md('![nhà](Lịch_sử/a.png)')).toContain('alt="nhà"')
})

test('attribute values are escaped', () => {
  expect(md('[a](https://x.org/"onmouseover="a)')).not.toMatch(/"onmouseover="/)
})
