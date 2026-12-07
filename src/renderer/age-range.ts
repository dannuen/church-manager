// Thêm ban and Sửa độ tuổi (plan 5 decision 3): two whole numbers 0 to 150, the first not larger; else null (AGE_RANGE).
const whole = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN)

export function ageRange(from: string, to: string): [number, number] | null {
  const a = whole(from), b = whole(to)
  return a <= 150 && b <= 150 && a <= b ? [a, b] : null // NaN fails every comparison
}

/** Từ tuổi of a gender ministry (decision 23): a whole number 0 to 150; else null (MIN_AGE). */
export const minAge = (s: string): number | null => ageRange(s, '150')?.[0] ?? null

export const GENDER_LABEL = { nam: 'Nam', nữ: 'Nữ' }
