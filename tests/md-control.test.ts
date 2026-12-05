// T-223: the hidden-control-character check on tracked .md files.
import { controlChars, mdFiles } from '../scripts/md-control'

describe('controlChars', () => {
  it('passes tab, CR, LF and Vietnamese text', () => {
    expect(controlChars('a\tb\r\nNgười Thăm viếng đ\n')).toEqual([])
  })
  it('finds the U+0082 that once hid in a QUICKSTART path, with line and column', () => {
    expect(controlChars('ok\nF:\\Hub\\\u0082cook')).toEqual(['2:8 U+0082'])
  })
  it('finds C0, DEL and both ends of C1', () => {
    expect(controlChars('\u0000\u000B\u001B\u007F\u0080\u009F')).toEqual(['1:1 U+0000', '1:2 U+000B', '1:3 U+001B', '1:4 U+007F', '1:5 U+0080', '1:6 U+009F'])
  })
  it('leaves U+00A0 and later alone', () => {
    expect(controlChars('\u00A0\u00C0')).toEqual([])
  })
})

describe('mdFiles', () => {
  it('lists tracked .md files outside evidence/, cook/ and cook-archive/', () => {
    const files = mdFiles()
    expect(files).toContain('QUICKSTART.md')
    expect(files.filter((f) => /^(evidence|cook|cook-archive)\//.test(f))).toEqual([])
  })
})
