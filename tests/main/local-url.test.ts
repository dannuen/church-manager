import { isLocalUrl, isAppPage } from '../../src/main/local-url'

test('only 127.0.0.1 and localhost dev pages load', () => {
  expect(isLocalUrl('http://127.0.0.1:5173/')).toBe(true)
  expect(isLocalUrl('http://localhost:5173')).toBe(true)
  for (const u of ['http://example.com', 'https://127.0.0.1.evil.com/', 'http://localhost.evil.com', 'http://user@evil.com', 'file:///C:/x.html', 'javascript:alert(1)', 'http://[::1]:5173', 'not a url', ''])
    expect(isLocalUrl(u)).toBe(false)
})

test('only the start page itself is allowed in the window (T-46)', () => {
  const file = 'file:///C:/App/out/renderer/index.html', dev = 'http://127.0.0.1:5173/'
  expect(isAppPage(file, file)).toBe(true)
  expect(isAppPage(file + '#x', file)).toBe(true)
  expect(isAppPage(dev, dev)).toBe(true)
  for (const u of ['file:///C:/App/out/renderer/other.html', 'file:///C:/Temp/other.html', 'file:///C:/App/out/renderer/index.html?x=1', 'http://127.0.0.1:5174/', 'http://localhost:5173/', 'https://example.com/', 'javascript:alert(1)', 'not a url', ''])
    expect(isAppPage(u, file) || isAppPage(u, dev)).toBe(false)
})

test('openWeb takes only http(s) links with no user name or password (plan 9 decision 5)', async () => {
  const { isWebLink } = await import('../../src/main/local-url')
  for (const u of ['https://youtu.be/x', 'http://example.org/a?b=1']) expect(isWebLink(u)).toBe(true)
  for (const u of ['javascript:alert(1)', 'file:///C:/x.mp4', 'https://user:pw@example.org/', 'https://user@example.org/', 'C:\\x.mp4', 'not a url', '', 42, null])
    expect(isWebLink(u)).toBe(false)
})
