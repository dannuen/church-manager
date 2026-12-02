// Chi phái rules: dated Trưởng, families and people gathered from the families (spec §6.4, plan 4). Pure core (CONSTITUTION rule 11).
import { nfc } from './links'
import { linkTo, type NoteRec } from './records'
import { isObj, txt, openEntry } from './people'
import { personOf, moveEntry, entriesOf, type Family } from './families'

export type Leader = { person: string; since?: string; until?: string }
export type ChiPhai = { rec?: NoteRec; name: string; leader: string | null; leaders: Leader[] }

function parseChiPhai(name: string, rec?: NoteRec): ChiPhai {
  const entries = rec ? entriesOf(rec.data, 'truong').filter(isObj) : []
  const leaders = entries.map(e => {
    const l: Leader = { person: personOf(e.nguoi) }
    if (txt(e.tu)) l.since = txt(e.tu)
    if (txt(e.den)) l.until = txt(e.den)
    return l
  })
  const open = openEntry(entries)
  return { rec, name, leader: open ? personOf(open.nguoi) || null : null, leaders }
}

/** Every Chi phái note plus every name only known from a family's current link; families not ended; people distinct. */
export function gatherChiPhai(cps: NoteRec[], families: Family[]): { cp: ChiPhai; families: Family[]; people: string[] }[] {
  const recs = new Map(cps.map(r => [nfc(r.name), r]))
  const names = new Set([...recs.keys(), ...families.flatMap(f => (f.chiPhai ? [f.chiPhai] : []))])
  return [...names].sort((a, b) => a.localeCompare(b, 'vi')).map(name => {
    const fs = families.filter(f => !f.ended && f.chiPhai === name)
    return { cp: parseChiPhai(name, recs.get(name)), families: fs, people: [...new Set(fs.flatMap(f => f.members.map(m => m.person)))] }
  })
}

export const setLeader = (data: Record<string, unknown>, person: string, since: string): Record<string, unknown> =>
  moveEntry(data, 'truong', { nguoi: linkTo(person) }, since)
