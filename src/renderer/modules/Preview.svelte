<script lang="ts">
  // The finished look of a tile whose feature is not built yet, drawn from data the caller hands in.
  // Only the cook harness hands data in today; the app shows the grey sketch until each feature lands.
  // w and h are the tile size the user picked: a bigger tile shows more, not just larger type.
  import Icon from '../Icon.svelte'

  type Money = { month: number; months: { thu: number; chi: number }[]; recent?: { date: string; what: string; amount: number }[]; spend?: [string, number][] }
  type Visit = { name: string; why?: string; last: string; done?: boolean }
  type Care = { done: number; total: number; people: Visit[] }
  type Roster = { days: { day: string; date: string; what: string; jobs: [string, string][] }[]; events?: { date: string; what: string }[] }
  type People = { byStatus: [string, number][]; recent: { name: string; status: string; date: string }[] }
  let { id, data, w = 1, h = 1 }: { id: string; data: any; w?: number; h?: number } = $props()

  const dong = (n: number) => new Intl.NumberFormat('vi-VN').format(n)
  const initials = (name: string) => name.split(' ').slice(-2).map(x => x[0]).join('')

  // Money graph: Thu and Chi bars per month, plus the two averages as lines.
  const m = $derived(id === 'money' ? (data as Money) : null)
  const top = $derived(m ? Math.max(...m.months.flatMap(x => [x.thu, x.chi])) * 1.1 : 1)
  const avg = (k: 'thu' | 'chi') => (m ? m.months.reduce((s, x) => s + x[k], 0) / m.months.length : 0)

  // Month view for the week card at 3x2: Monday first, arrows move by a month.
  let shift = $state(0)
  const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const today = key(new Date())
  const first = $derived.by(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + shift, 1) })
  const cells = $derived.by(() => {
    const lead = (first.getDay() + 6) % 7
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    return Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - lead + i))
  })
  const byDate = $derived.by(() => {
    const map = new Map<string, string[]>()
    for (const e of (id === 'roster-week' ? (data as Roster).events : null) ?? []) map.set(e.date, [...(map.get(e.date) ?? []), e.what])
    return map
  })
  const monthLabel = $derived(first.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' }))
</script>

{#snippet visit(p: Visit)}
  <li class:done={p.done}><span class="pv-avatar">{initials(p.name)}</span><span class="pv-who"><b>{p.name}</b><small>{#if p.done}<span class="pv-check" aria-hidden="true">✓</span> Đã thăm{:else}Lần cuối: {p.last}{/if}</small></span>{#if p.why}<span class="pv-why">{p.why}</span>{/if}</li>
{/snippet}

{#if m}
  {@const now = m.months[m.month - 1]}
  <div class="pv-kpis">
    <div class="pv-kpi"><span>Thu tháng {m.month}</span><strong>{dong(now.thu)} ₫</strong></div>
    <div class="pv-kpi"><span>Chi tháng {m.month}</span><strong>{dong(now.chi)} ₫</strong></div>
    <div class="pv-kpi"><span>Số dư</span><strong>{dong(now.thu - now.chi)} ₫</strong></div>
  </div>
  <div class="pv-money-body">
    <div class="pv-chart-wrap">
      <p class="pv-legend"><span class="thu">Thu</span><span class="chi">Chi</span><span class="avg">Trung bình</span></p>
      <!-- HTML bars, so they keep their shape at every tile size. Heights are % of the tallest month. -->
      <div class="pv-chart" role="img" aria-label="Thu và chi theo tháng">
        <div class="pv-plot">
          {#each m.months as x, i}
            <div class="pv-month" class:now={i === m.month - 1}><span class="pv-thu" style="height: {(x.thu / top) * 100}%"></span><span class="pv-chi" style="height: {(x.chi / top) * 100}%"></span></div>
          {/each}
          <span class="pv-avg thu" style="bottom: {(avg('thu') / top) * 100}%"></span>
          <span class="pv-avg chi" style="bottom: {(avg('chi') / top) * 100}%"></span>
        </div>
        <div class="pv-axis">{#each m.months as _, i}<span>T{i + 1}</span>{/each}</div>
      </div>
    </div>
    {#if h === 2 && (m.recent || m.spend)}
      <div class="pv-more">
        {#if m.recent}
          <section>
            <h3 class="pv-sub">Gần đây</h3>
            <ul class="pv-ledger">
              {#each m.recent.slice(0, w === 1 ? 4 : 6) as r}<li><small>{r.date}</small><span>{r.what}</span><b class:out={r.amount < 0}>{r.amount > 0 ? '+' : '−'}{dong(Math.abs(r.amount))} ₫</b></li>{/each}
            </ul>
          </section>
        {/if}
        {#if m.spend && w >= 2}
          {@const most = Math.max(...m.spend.map(s => s[1]))}
          <section>
            <h3 class="pv-sub">Chi theo mục, tháng {m.month}</h3>
            <ul class="pv-split">
              {#each m.spend as [what, n]}<li><span>{what}</span><span class="pv-track"><span style="width: {(n / most) * 100}%"></span></span><b>{dong(n)} ₫</b></li>{/each}
            </ul>
          </section>
        {/if}
      </div>
    {/if}
  </div>
{:else if id === 'care-week'}
  {@const c = data as Care}
  <div class="pv-progress"><span class="pv-count">{c.done}/{c.total}</span><span class="pv-track"><span style="width: {(c.done / c.total) * 100}%"></span></span></div>
  {#if h === 2 && w >= 2}
    <!-- Tall and wide: who is still to visit, and who was visited this week. -->
    <div class="pv-columns">
      <section><h3 class="pv-sub">Cần thăm ({c.people.filter(p => !p.done).length})</h3><ul class="pv-list">{#each c.people.filter(p => !p.done) as p}{@render visit(p)}{/each}</ul></section>
      <section><h3 class="pv-sub">Đã thăm ({c.people.filter(p => p.done).length})</h3><ul class="pv-list">{#each c.people.filter(p => p.done) as p}{@render visit(p)}{/each}</ul></section>
    </div>
  {:else}
    <ul class="pv-list">{#each c.people.slice(0, h === 2 ? 12 : 3) as p}{@render visit(p)}{/each}</ul>
  {/if}
{:else if id === 'roster-week'}
  {@const r = data as Roster}
  {#if w === 3 && h === 2 && r.events}
    <div class="pv-cal">
      <div class="pv-cal-head">
        <h3>{monthLabel}</h3>
        <span class="pv-cal-nav">
          <button aria-label="Tháng trước" onclick={() => shift--}><Icon name="chevron" size={18} /></button>
          {#if shift}<button onclick={() => (shift = 0)}>Tháng này</button>{/if}
          <button aria-label="Tháng sau" onclick={() => shift++}><Icon name="chevron" size={18} /></button>
        </span>
      </div>
      <div class="pv-cal-grid" style="grid-template-rows: auto repeat({cells.length / 7}, 1fr)">
        {#each DOW as d}<span class="pv-cal-dow">{d}</span>{/each}
        {#each cells as d}
          {@const k = key(d)}
          {@const ev = byDate.get(k) ?? []}
          <div class="pv-cal-day" class:out={d.getMonth() !== first.getMonth()} class:is-today={k === today}>
            <span class="pv-cal-n">{d.getDate()}</span>
            {#each ev.slice(0, 2) as e}<span class="pv-cal-ev">{e}</span>{/each}
            {#if ev.length > 2}<span class="pv-cal-more">+{ev.length - 2}</span>{/if}
          </div>
        {/each}
      </div>
    </div>
  {:else}
    <ol class="pv-days">
      {#each r.days as d}
        <li class:free={!d.what}><span class="pv-day"><b>{d.day}</b><small>{d.date}</small></span><span class="pv-what"><b>{d.what || 'Không có lịch'}</b>{#each w === 1 ? d.jobs.slice(0, 2) : d.jobs as [job, who]}<small><i>{job}</i> {who}</small>{/each}{#if w === 1 && d.jobs.length > 2}<small class="pv-more-jobs">+{d.jobs.length - 2}</small>{/if}</span></li>
      {/each}
    </ol>
  {/if}
{:else if id === 'people'}
  {@const p = data as People}
  {@const most = Math.max(...p.byStatus.map(s => s[1]))}
  <section>
    <h3 class="pv-sub">Theo trạng thái</h3>
    <ul class="pv-split">
      {#each p.byStatus as [what, n]}<li><span>{what}</span><span class="pv-track"><span style="width: {(n / most) * 100}%"></span></span><b>{n}</b></li>{/each}
    </ul>
  </section>
  {#if h === 2}
    <section>
      <h3 class="pv-sub">Mới đến gần đây</h3>
      <ul class="pv-list">
        {#each p.recent.slice(0, w === 1 ? 4 : 6) as r}<li><span class="pv-avatar">{initials(r.name)}</span><span class="pv-who"><b>{r.name}</b><small>{r.date}</small></span><span class="pv-why">{r.status}</span></li>{/each}
      </ul>
    </section>
  {/if}
{/if}
