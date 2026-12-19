<script lang="ts">
  // Tuần này (plan 10a "Pages, rail and tile", GOAL US7, check 15; T-416): this week's services by day with their people,
  // daily services included, from the roster files (core weekRoster). It follows clock.today, so a new week shows on Monday.
  // A click anywhere on the tile opens Lịch phục vụ; the keyboard way is the tile's own Xem tất cả (Grid), so the list keeps
  // its plain list semantics. Only what has people is shown; a week with none says so.
  import Icon from '../Icon.svelte'
  import { useNotes } from '../data.svelte'
  import { go } from '../nav.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { nfc } from '../../core/links'
  import { readSetup } from '../../core/roster'
  import { readYear, type Cells, type OffDays } from '../../core/roster-file'
  import { weekday, weekOfDay } from '../../core/roster-dates'
  import { weekRoster } from '../../core/roster-week'
  let { title }: { title: string; w?: number; h?: number } = $props()

  const DIR = 'Roster/Lịch phục vụ'
  const SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
  const dm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
  const notes = useNotes(DIR)
  const today = $derived(isoDay(clock.today))
  const week = $derived(weekOfDay(today))

  // `broken`: the setup or a year file of this week cannot be read; the page says why, the tile only points there.
  const shown = $derived.by(() => {
    const rec = (name: string) => notes.list.find(r => nfc(r.rel) === nfc(`${DIR}/${name}.md`))
    const setupRec = rec('Cách đặt lịch')
    if (!setupRec) return { broken: false, roster: null }
    const read = setupRec.error ? null : readSetup(setupRec.data)
    if (!read?.setup || read.problems.some(p => p.code === 'ROSTER_BROKEN' || p.code === 'ROSTER_NOT_OURS')) return { broken: true, roster: null }
    const years: Record<number, { cells: Cells; offDays: OffDays }> = {}
    let broken = false
    for (const y of new Set([+week.start.slice(0, 4), +week.end.slice(0, 4)])) {
      const yr = rec(String(y))
      if (!yr) continue
      if (yr.error) { broken = true; continue }
      const r = readYear(yr, read.setup, y)
      if (r.problems.some(p => p.code !== 'ROSTER_TABLE')) { broken = true; continue }
      years[y] = { cells: r.cells, offDays: r.offDays }
    }
    return { broken, roster: weekRoster(read.setup, years, today) }
  })
  const ready = $derived(!notes.loading || notes.list.length > 0)
</script>

<div class="tile-head">
  <h2 class="tile-title"><span class="chip"><Icon name="roster-week" size={18} /></span>{title}</h2>
  <span class="roster-tile-range">{dm(week.start)} – {dm(week.end)}</span>
</div>
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="roster-tile" onclick={() => go('roster')}>
  {#if !ready}
    <p aria-live="polite">…</p>
  {:else}
    {#if shown.broken}<p class="roster-tile-warn">Có tệp lịch phục vụ đang lỗi. Mở Lịch phục vụ để xem.</p>{/if}
    {#if !shown.roster?.days.length}
      {#if !shown.broken}<p class="roster-tile-none">Tuần này chưa có lịch phân công</p>{/if}
    {:else}
      <ol class="roster-tile-days">
        {#each shown.roster.days as d (d.day)}
          <li data-day={d.day} class:is-today={d.day === today}>
            <span class="roster-tile-day"><b>{SHORT[weekday(d.day)]}</b><small>{dm(d.day)}</small></span>
            <div class="roster-tile-what">
              {#each d.services as s (s.buoi)}
                <section aria-label={`${s.ten} ${dm(d.day)}`}>
                  <h3>{s.ten}{#if s.gio}<span> · {s.gio}</span>{/if}</h3>
                  {#if s.off !== undefined}
                    <p class="roster-tile-off">{s.off ? `Nghỉ: ${s.off}` : 'Nghỉ'}</p>
                  {:else}
                    {#each s.lines as l, i (i)}<p class="roster-tile-line"><i>{l.title}</i> {l.names.join(', ')}</p>{/each}
                  {/if}
                </section>
              {/each}
            </div>
          </li>
        {/each}
      </ol>
    {/if}
  {/if}
</div>
