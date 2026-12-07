// Current and former deacons (plan 5 decision 17), from the Ban Chấp sự notes and this month.
// Worked out once per change of the term list (or of the month), however many names ask: a 1,000-row table reads it 1,000 times.
import { useNotes } from './data.svelte'
import { clock } from './clock.svelte'
import { parseTerm, currentTerm, deaconSets, monthOf, type Term } from '../core/bcs'

type Deacons = { current: Set<string>; former: Set<string>; term: Term | null }
let last: { list: unknown; month: string; value: Deacons } | null = null

/** Reactive where it is read: `useNotes(...).list` is $state, so a component re-renders when a term note changes. Names are NFC note names. */
export function deacons(): Deacons {
  const list = useNotes('Ban Chấp sự').list
  const today = clock.today, month = monthOf(today)
  if (last && last.list === list && last.month === month) return last.value
  const terms = list.map(parseTerm)
  const value = { ...deaconSets(terms, today), term: currentTerm(terms, today).term }
  last = { list, month, value }
  return value
}
