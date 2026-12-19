<script lang="ts">
  // The roster itself (plan 10a "Pages, rail and tile"; T-409): every service of a span of days on one page, one sheet each,
  // `Theo buổi` (tables; a daily service as month grids) or `Theo tuần` (one card a week). Read only here: the roster page
  // shows it, and step 7 of the setup (T-410) shows a new setup through it before anything is written.
  // Only what the church made (plan 10a Global rule 2): no empty column, no sitting word for one sitting, no empty table.
  import { offKey, cellKey, type Cells, type OffDays, type Slot } from '../../core/roster-file'
  import { weekday, type Day } from '../../core/roster-dates'
  import type { RosterSetup } from '../../core/roster'
  import { rosterSheets, weekCards, slotsFor, DAYS, dm, type Sheet, type SheetTable, type Line, type CellRef, type RosterEdit } from '../roster-view'

  // `edit` (T-411, the roster page only): cells and dates become buttons; a service in `readOnly` stays text.
  let { setup, year, from, to, cells = {}, offDays = {}, view = 'buoi', edit }:
    { setup: RosterSetup; year: number; from: Day; to: Day; cells?: Cells; offDays?: OffDays; view?: 'buoi' | 'tuan'; edit?: RosterEdit } = $props()
  const can = (s: Sheet) => !!edit && !edit.readOnly.has(s.id)
  // Typing a letter on a cell opens its box with that letter (GOAL US3); Enter and Space open it as any button.
  function typed(e: KeyboardEvent, ref: CellRef) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key === ' ') return
    // 'Process': a Windows IME (Vietnamese Telex) is composing; open the box empty and let the IME go on in its field.
    if (e.key !== 'Process' && e.key.length !== 1) return
    e.preventDefault()
    edit!.cell(ref, e.key === 'Process' ? '' : e.key, e.currentTarget as HTMLElement)
  }

  const sheets = $derived(rosterSheets(setup, year, from, to))
  const weeks = $derived(view === 'tuan' ? weekCards(sheets) : [])
  const off = (s: Sheet, d: Day): string | undefined => offDays[offKey(s.id, d)]
  const offText = (r: string) => (r ? `Nghỉ: ${r}` : 'Nghỉ')
  const month = (d: Day) => +d.slice(5, 7)
  // A weekday under the date only when one table holds more than one weekday (single days, Thứ Năm và Chúa nhật).
  const mixed = (t: SheetTable) => new Set(t.rows.map(r => weekday(r.day))).size > 1
  const pad = (s: Sheet, first: Day) => s.weekdays.indexOf(weekday(first))
  const monthsOf = (t: SheetTable) => {
    const m = new Map<number, Day[]>()
    for (const r of t.rows) m.set(month(r.day), [...(m.get(month(r.day)) ?? []), r.day])
    return [...m]
  }
</script>

{#snippet slots(list: Slot[])}
  <span class="roster-slots">
    {#each list as s, i (i)}
      {#if s.text === '-'}<span class="roster-slot purpose" title="Để trống"><span aria-hidden="true">–</span><span class="sr-only">Để trống</span></span>
      {:else if s.text === ''}<span class="roster-slot empty"><span class="sr-only">Chưa có tên</span></span>
      {:else}{@const long = [...s.text].length > 40}<span class="roster-slot" class:locked={s.locked} class:long title={long ? s.text : undefined}>{#if long}<span class="roster-name">{s.text}</span>{:else}{s.text}{/if}{#if s.locked}<svg class="roster-lock" role="img" aria-label="Ô khoá" viewBox="0 0 24 24"><path d="M7 11h10v8H7zM9 11V8.5a3 3 0 0 1 6 0V11" /></svg>{/if}</span>{/if}
    {/each}
  </span>
{/snippet}

{#snippet cell(s: Sheet, d: Day, key: string, title: string, n: number)}
  {@const list = slotsFor(cells, s.id, d, key, n)}
  {#if can(s)}
    {@const ref = { buoi: s.id, ten: s.ten, day: d, key, title, n }}
    <button class="roster-cell" data-cell={cellKey(s.id, d, key)} aria-haspopup="dialog"
      onclick={e => edit!.cell(ref, '', e.currentTarget)} onkeydown={e => typed(e, ref)}>{@render slots(list)}</button>
  {:else}{@render slots(list)}{/if}
{/snippet}

{#snippet date(s: Sheet, d: Day)}
  {#if can(s)}
    <button class="roster-daybtn" aria-haspopup="dialog" aria-label={`${dm(d)}: nghỉ ngày này hoặc nhóm lại`}
      onclick={e => edit!.day(s.id, s.ten, d, e.currentTarget)}><span class="roster-dm">{dm(d)}</span></button>
  {:else}<span class="roster-dm">{dm(d)}</span>{/if}
{/snippet}

{#snippet lines(s: Sheet, d: Day, ls: Line[])}
  <dl class="roster-lines">
    {#each ls as l (l.key)}<div><dt>{l.title}</dt><dd>{@render cell(s, d, l.key, l.title, l.n)}</dd></div>{/each}
  </dl>
{/snippet}

{#snippet table(s: Sheet, t: SheetTable)}
  {@const width = t.cols.length + 1}
  {@const days = mixed(t)}
  <div class="roster-scroll">
    <table class="roster-table">
      <thead>
        {#if t.groups}
          <tr><th scope="col" rowspan="2" class="roster-date">Ngày</th>{#each t.groups as g, i (i)}<th scope="colgroup" colspan={g.span} class="roster-group">{g.label}</th>{/each}</tr>
          <tr>{#each t.cols as c (c.key)}<th scope="col">{c.title}</th>{/each}</tr>
        {:else}
          <tr><th scope="col" class="roster-date">Ngày</th>{#each t.cols as c (c.key)}<th scope="col">{c.title}</th>{/each}</tr>
        {/if}
      </thead>
      <tbody>
        {#each t.rows as r, i (r.day)}
          {#if !t.item && (i === 0 || month(r.day) !== month(t.rows[i - 1].day))}
            <tr class="roster-month"><th scope="rowgroup" colspan={width}>Tháng {month(r.day)}</th></tr>
          {/if}
          {@const o = off(s, r.day)}
          <tr data-day={r.day} class:roster-offrow={o !== undefined}>
            <th scope="row" class="roster-date">
              {@render date(s, r.day)}
              {#if days}<small>{DAYS[weekday(r.day)]}</small>{/if}
              {#if o === undefined}{#each r.notes as n}<small class="roster-note">{n}</small>{/each}{/if}
            </th>
            {#if o !== undefined}
              <td class="roster-off" colspan={t.cols.length}>{offText(o)}</td>
            {:else}
              {#each t.cols as c (c.key)}
                {#if c.on && !c.on(r.day)}<td class="roster-none"></td>
                {:else}<td data-col={c.key}>{@render cell(s, r.day, c.key, c.full, c.n)}</td>{/if}
              {/each}
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/snippet}

{#snippet calendar(s: Sheet, t: SheetTable)}
  {@const one = t.cols.length === 1}
  {#each monthsOf(t) as [m, ds] (m)}
    <section class="roster-cal-month" aria-label={`Tháng ${m}`}>
      <h4>Tháng {m}</h4>
      <div class="roster-cal" style:--n={s.weekdays.length}>
        {#each s.weekdays as w (w)}<b class="roster-wd" aria-hidden="true">{DAYS[w]}</b>{/each}
        {#each Array(Math.max(0, pad(s, ds[0]))) as _, i (i)}<i class="roster-pad"></i>{/each}
        {#each ds as d (d)}
          {@const o = off(s, d)}
          <div class="roster-day" data-day={d}>
            <span class="roster-dm"><span class="roster-wd-short">{DAYS[weekday(d)]} </span>{#if can(s)}<button class="roster-daybtn" aria-haspopup="dialog" aria-label={`${dm(d)}: nghỉ ngày này hoặc nhóm lại`} onclick={e => edit!.day(s.id, s.ten, d, e.currentTarget)}>{dm(d)}</button>{:else}{dm(d)}{/if}</span>
            {#if o !== undefined}<em class="roster-off">{offText(o)}</em>
            {:else}
              {#each t.cols as c (c.key)}
                {#if !one}<small>{c.title}</small>{/if}
                {@render cell(s, d, c.key, c.full, c.n)}
              {/each}
            {/if}
          </div>
        {/each}
      </div>
    </section>
  {/each}
{/snippet}

<div class="roster-view">
  {#if !sheets.length}
    <p class="roster-none-yet">Không có buổi nhóm nào trong những ngày này.</p>
  {:else if view === 'tuan'}
    <div class="roster-weeks">
      {#each weeks as w (w.start)}
        <article class="roster-week" aria-label={`Tuần ${dm(w.start)} – ${dm(w.end)}`}>
          <h3>Tuần {dm(w.start)} – {dm(w.end)}</h3>
          {#each w.days as e (e.sheet.id + e.day)}
            {@const o = off(e.sheet, e.day)}
            <section>
              <h4>{DAYS[weekday(e.day)]} {dm(e.day)}{e.sheet.ten !== DAYS[weekday(e.day)] ? ` · ${e.sheet.ten}` : ''}</h4>
              {#if o !== undefined}<p class="roster-off">{offText(o)}</p>{:else}{@render lines(e.sheet, e.day, e.lines)}{/if}
            </section>
          {/each}
          {#each w.daily as b (b.sheet.id)}
            <section>
              <h4>{b.sheet.ten}</h4>
              <dl class="roster-lines">
                {#each b.days as e (e.day)}
                  {@const o = off(b.sheet, e.day)}
                  <div><dt>{DAYS[weekday(e.day)]} {dm(e.day)}</dt>
                    <dd>{#if o !== undefined}<span class="roster-off">{offText(o)}</span>{:else}{#each e.lines as l (l.key)}{#if e.lines.length > 1}<small>{l.title}</small>{/if}{@render cell(b.sheet, e.day, l.key, l.title, l.n)}{/each}{/if}</dd></div>
                {/each}
              </dl>
            </section>
          {/each}
        </article>
      {/each}
    </div>
  {:else}
    {#each sheets as s (s.id)}
      <section class="roster-sheet" data-buoi={s.id} aria-labelledby={`roster-${s.id}`}>
        <header><h3 id={`roster-${s.id}`}>{s.ten}</h3><span class="roster-sub">{s.sub}</span></header>
        {#if !s.tables.length}
          <p class="roster-empty">Buổi này chưa có tiết mục nào.</p>
        {/if}
        {#each s.tables as t, i (i)}
          {#if t.item || t.since}
            <h4 class="roster-part">{[t.item, t.since ? `từ ${t.since}` : ''].filter(Boolean).join(' · ')}</h4>
          {/if}
          <div class="roster-block" data-item={t.item ?? ''}>
            {#if s.daily && !t.item}{@render calendar(s, t)}{:else}{@render table(s, t)}{/if}
          </div>
        {/each}
      </section>
    {/each}
  {/if}
</div>
