// The đầu kỳ / cuối kỳ the screens should show, worked out from the files with the same core rules (plan: tiền đầu kỳ + quỹ).
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { parseNote } from '../../src/core/note'
import { parseYear, ledger, type MonthBal, type MonthRow } from '../../src/core/money'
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
  const years = new Map<number, MonthRow[]>()
  for (const f of await readdir(join(vault, 'Tài chính'))) {
    const m = /^(\d{4})\.md$/.exec(f)
    if (!m) continue
    const n = parseNote(await readFile(join(vault, 'Tài chính', f), 'utf8'))
    const p = parseYear({ name: m[1], data: n.data, body: n.body, error: n.error })
    if (!p.bad) years.set(Number(m[1]), p.rows)
  }
  const funds = await fundsOf(vault)
  return { bals: ledger(years, mainMerges(funds)), years, funds }
}

export async function reportExtra(vault: string, year: number): Promise<{ bal: MonthBal[]; funds: FundLine[] }> {
  const l = await ledgerOf(vault)
  return { bal: l.bals.get(year)!, funds: fundLines(year, l.funds) }
}
