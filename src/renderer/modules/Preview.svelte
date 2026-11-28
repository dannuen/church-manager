<script lang="ts">
  // The finished look of a tile whose feature is not built yet, drawn from data the caller hands in.
  // Only the cook harness hands data in today; the app shows the grey sketch until each feature lands.
  type Money = { month: number; months: { thu: number; chi: number }[] }
  type Care = { done: number; total: number; people: { name: string; why?: string; last: string; done?: boolean }[] }
  type Roster = { days: { day: string; date: string; what: string; jobs: [string, string][] }[] }
  let { id, data }: { id: string; data: any } = $props()

  const dong = (n: number) => new Intl.NumberFormat('vi-VN').format(n)
  const initials = (name: string) => name.split(' ').slice(-2).map(w => w[0]).join('')

  // Money graph: Thu and Chi bars per month, plus the two averages as lines.
  const W = 600, H = 150
  const m = $derived(id === 'money' ? (data as Money) : null)
  const top = $derived(m ? Math.max(...m.months.flatMap(x => [x.thu, x.chi])) * 1.1 : 1)
  const y = (v: number) => H - (v / top) * H
  const avg = (k: 'thu' | 'chi') => (m ? m.months.reduce((s, x) => s + x[k], 0) / m.months.length : 0)
</script>

{#if m}
  {@const now = m.months[m.month - 1]}
  <div class="pv-kpis">
    <div class="pv-kpi"><span>Thu tháng {m.month}</span><strong>{dong(now.thu)} ₫</strong></div>
    <div class="pv-kpi"><span>Chi tháng {m.month}</span><strong>{dong(now.chi)} ₫</strong></div>
    <div class="pv-kpi"><span>Số dư</span><strong>{dong(now.thu - now.chi)} ₫</strong></div>
  </div>
  <p class="pv-legend"><span class="thu">Thu</span><span class="chi">Chi</span><span class="avg">Trung bình</span></p>
  <svg class="pv-chart" viewBox="0 0 {W} {H + 18}" preserveAspectRatio="none" aria-label="Thu và chi theo tháng">
    <defs><linearGradient id="pv-thu-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98d5f" /><stop offset="1" stop-color="#9a6440" /></linearGradient></defs>
    {#each m.months as x, i}
      {@const cx = (i + 0.5) * (W / m.months.length)}
      <rect class="pv-thu" x={cx - 15} y={y(x.thu)} width="14" height={H - y(x.thu)} rx="6" />
      <rect class="pv-chi" x={cx + 1} y={y(x.chi)} width="14" height={H - y(x.chi)} rx="6" />
      <text class="pv-axis" x={cx} y={H + 14}>{i + 1}</text>
    {/each}
    <line class="pv-avg thu" x1="0" x2={W} y1={y(avg('thu'))} y2={y(avg('thu'))} />
    <line class="pv-avg chi" x1="0" x2={W} y1={y(avg('chi'))} y2={y(avg('chi'))} />
  </svg>
{:else if id === 'care-week'}
  {@const c = data as Care}
  <div class="pv-progress"><span class="pv-count">{c.done}/{c.total}</span><span class="pv-track"><span style="width: {(c.done / c.total) * 100}%"></span></span></div>
  <ul class="pv-list">
    {#each c.people as p}
      <li class:done={p.done}><span class="pv-avatar">{initials(p.name)}</span><span class="pv-who"><b>{p.name}</b><small>{#if p.done}<span class="pv-check" aria-hidden="true">✓</span> Đã thăm{:else}Lần cuối: {p.last}{/if}</small></span>{#if p.why}<span class="pv-why">{p.why}</span>{/if}</li>
    {/each}
  </ul>
{:else if id === 'roster-week'}
  {@const r = data as Roster}
  <ol class="pv-days">
    {#each r.days as d}
      <li class:free={!d.what}><span class="pv-day"><b>{d.day}</b><small>{d.date}</small></span><span class="pv-what"><b>{d.what || 'Không có lịch'}</b>{#each d.jobs as [job, who]}<small><i>{job}</i> {who}</small>{/each}</span></li>
    {/each}
  </ol>
{/if}
