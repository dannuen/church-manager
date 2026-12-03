<script lang="ts">
  // Visits (plan 6 decision 8): those whose `tham` is one of `names` (all visits when `names` is not given), newest `ngay`
  // first (ties: file name); visits with a bad or future date, or no note to point to, come last with a warning and are
  // never counted. `names[0]` is the page's own note: its name is not repeated in the Thăm column.
  import { useNotes } from '../data.svelte'
  import { go } from '../nav.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import PersonName from './PersonName.svelte'
  import { linkName, arr } from '../../core/records'
  import { nfc } from '../../core/links'
  import type { NoteRec } from '../../shared/api'

  let { names, which = 'both', count = $bindable(0) }: { names?: string[]; which?: 'good' | 'bad' | 'both'; count?: number } = $props()

  const visits = useNotes('Thăm viếng'), people = useNotes('Người'), fams = useNotes('Gia đình')
  const personSet = $derived(new Set(people.list.map(r => nfc(r.name))))
  const famSet = $derived(new Set(fams.list.map(r => nfc(r.name))))
  const want = $derived(names ? new Set(names.map(nfc)) : null)
  const own = $derived(names?.[0] ? nfc(names[0]) : '')

  const realDay = (s: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
    const [y, m, d] = s.split('-').map(Number), t = new Date(y, m - 1, d)
    return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d
  }
  // The same test as core lastVisits: a real day not after today, linked to a person or family note.
  // Each warning names the file to fix, so a row with broken YAML is never blank (T-180 finding 3).
  function warning(v: NoteRec, today: string): string | null {
    const fix = `Hãy sửa tệp ${v.rel} trong Obsidian.`
    if (v.error) return `Ghi chú có lỗi. ${fix}`
    const day = typeof v.data.ngay === 'string' ? v.data.ngay.trim() : ''
    if (!realDay(day)) return `Ngày chưa đúng. ${fix}`
    if (day > today) return `Ngày ở tương lai. ${fix}`
    const who = linkName(v.data.tham)
    if (!who || !(personSet.has(who) || famSet.has(who))) return `Không rõ thăm ai. ${fix}`
    return null
  }
  const rows = $derived.by(() => {
    const today = isoDay(clock.now)
    return visits.list
      .filter(v => !want || want.has(linkName(v.data.tham) ?? ''))
      .map(v => ({ v, warn: warning(v, today), day: String(v.data.ngay ?? ''), who: linkName(v.data.tham) ?? '' }))
      .filter(x => which === 'both' || (which === 'bad') === !!x.warn)
      .sort((a, b) => (+!!a.warn - +!!b.warn) || (a.day < b.day ? 1 : a.day > b.day ? -1 : a.v.name.localeCompare(b.v.name, 'vi')))
  })
  $effect(() => { count = rows.length })
  const goers = (v: NoteRec) => arr<unknown>(v.data, 'nguoi_di').map(linkName).filter((n): n is string => !!n)
</script>

{#if rows.length}
  <table class="data-table visit-list">
    <thead><tr><th scope="col">Ngày</th><th scope="col">Thăm</th><th scope="col">Loại</th><th scope="col">Đi cùng</th><th scope="col">Ghi chú</th></tr></thead>
    <tbody>
      {#each rows as { v, warn, day, who } (v.rel)}
        <tr class:visit-bad={!!warn}>
          <td class="visit-day">{day}{#if warn}<br /><span class="visit-warn" role="note">{warn}</span>{/if}</td>
          <td>{#if who && who !== own}{#if famSet.has(who)}<button class="family-name" onclick={() => go('family', who)}>{who}</button>{:else if personSet.has(who)}<PersonName name={who} />{:else}{who}{/if}{/if}</td>
          <td>{String(v.data.loai ?? '')}</td>
          <td>{#each goers(v) as g, i (`${g}|${i}`)}{i ? ', ' : ''}{#if personSet.has(g)}<PersonName name={g} />{:else}{g}{/if}{/each}</td>
          <td class="visit-note">{v.body.trim()}</td>
        </tr>
      {/each}
    </tbody>
  </table>
{:else if which !== 'bad'}
  <p class="muted">Chưa có lần thăm nào.</p>
{/if}
