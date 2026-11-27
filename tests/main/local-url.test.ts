import { isLocalUrl } from '../../src/main/local-url'

test('only 127.0.0.1 and localhost dev pages load', () => {
  expect(isLocalUrl('http://127.0.0.1:5173/')).toBe(true)
  expect(isLocalUrl('http://localhost:5173')).toBe(true)
  for (const u of ['http://example.com', 'https://127.0.0.1.evil.com/', 'http://localhost.evil.com', 'http://user@evil.com', 'file:///C:/x.html', 'javascript:alert(1)', 'http://[::1]:5173', 'not a url', ''])
    expect(isLocalUrl(u)).toBe(false)
})
