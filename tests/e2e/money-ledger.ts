// The đầu kỳ / cuối kỳ the screens should show, worked out from the files with the same core rules (plan: tiền đầu kỳ + quỹ).
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { parseNote } from '../../src/core/note'
import { chainYears, ledger, type MonthBal, type MonthRow } from '../../src/core/money'
import { parseFund, mainMerges, fundLines, type Fund } from '../../src/core/funds'
import type { FundLine } from '../../src/core/money'

export async function fundsOf(vault: string): Promise<Fund[]> {
  const dir = join(vault, 'Tài chính', 'Quỹ')
  const names = await readdir(dir).catch(() => [] as string[])
  return Promise.all(names.filter(f => f.endsWith('.md')).map(async f => {
    const n = parseNote(await readFile(join(dir, f), 'utf8'))
    return parseFund({ rel: `Tài chính/Quỹ/${f}`, name: f.slice(0, -3), data: n.data, body: n.body, error: n.error })
  }))
}

export async function ledgerOf(vault: string): Promise<{ bals: Map<number, MonthBal[]>; years: Map<number, MonthRow[]>; funds: Fund[] }> {
  const files = new Map<number, { name: string; data: Record<string, unknown>; body: string; error?: string }>()
  for (const f of await readdir(join(vault, 'Tài chính'))) {
    const m = /^(\d{4})\.md$/.exec(f)
    if (!m) continue
    const n = parseNote(await readFile(join(vault, 'Tài chính', f), 'utf8'))
    files.set(Number(m[1]), { name: m[1], data: n.data, body: n.body, error: n.error })
  }
  const funds = await fundsOf(vault), gop = mainMerges(funds), years = chainYears(files, gop)
  return { bals: ledger(years, gop), years, funds }
}

export async function reportExtra(vault: string, year: number): Promise<{ bal: MonthBal[]; funds: FundLine[] }> {
  const l = await ledgerOf(vault)
  return { bal: l.bals.get(year)!, funds: fundLines(year, l.funds) }
}

// T-228 fixtures: a fund merged into Quỹ Tự trị on 2027-02-01 (no 2027 file), a 2028 file, and a broken 2027 file.
export const MERGE_2027 = '---\nten: Xây Dựng\nmo: "2026-05-01"\nkhoan:\n  - ngay: "2026-05-02"\n    thu: 900\ndong: "2027-02-01"\nchuyen_vao: tu-tri\n---\n'
export const YEAR_2028 = '---\nnam: 2028\nthang:\n  "01":\n    thu: 5\n---\n## Tháng 1\n'
export const BROKEN_2027 = '---\nnam: 2027\nthang: hỏng rồi\n---\n'
