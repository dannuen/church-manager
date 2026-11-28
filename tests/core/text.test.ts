import { fold, matches } from '../../src/core/text'

test('fold strips accents, đ and letter case', () => {
  expect(fold('Nguyễn Văn An')).toBe('nguyen van an')
  expect(fold('Đặng Thị Đào')).toBe('dang thi dao')
  expect(fold('Nguyễn')).toBe(fold('Nguyễn')) // NFD folds equal to NFC
})

test('matches needs every word of the query in some field', () => {
  expect(matches('nguyen van an', 'Nguyễn Văn An')).toBe(true)
  expect(matches('an hai', 'Nguyễn Văn An', 'Hải Phòng')).toBe(true)
  expect(matches('an hue', 'Nguyễn Văn An', 'Hải Phòng')).toBe(false)
  expect(matches('NGUYỄN', 'Nguyễn Văn An')).toBe(true)
  expect(matches('  ', 'Nguyễn Văn An')).toBe(true) // an empty search shows everyone
})
