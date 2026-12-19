<script lang="ts">
  // Lịch phục vụ (plan 10a "Pages, rail and tile"; T-409, read only for now): the year, the quarter track, `Theo buổi` /
  // `Theo tuần` (kept per church in the Hub, key `roster`), then every service on this one page (components/RosterView).
  // No roster yet: the blank page with `Thêm buổi nhóm`. Arg: none (this quarter), `<năm>` or `<năm>-Q<1..4>`.
  // Order of reading (T-418, T-420): a file's own `error` first (ROSTER_BROKEN), then readSetup, then readYear with the year
  // of the FILE NAME, so a copied year file is caught by its `nam`.
  import { untrack } from 'svelte'
  import { useNotes } from '../data.svelte'
  import { go, showArg } from '../nav.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { settingsStore } from '../churchSettings.svelte'
  import { nfc } from '../../core/links'
  import { readSetup } from '../../core/roster'
  import { readYear, type Cells, type OffDays } from '../../core/roster-file'
  import { quarterOf, quarterRange } from '../../core/roster-dates'
  import { ROSTER_BROKEN, ROSTER_NEWER, ROSTER_NOT_OURS, ROSTER_TABLE, plainError, type Plain } from '../../shared/errors'
  import RosterView from '../components/RosterView.svelte'
  import Icon from '../Icon.svelte'

  let { arg }: { arg?: string } = $props()

  const DIR = 'Roster/Lịch phục vụ'
  const SETUP = `${DIR}/Cách đặt lịch.md`
  const notes = useNotes(DIR)
  const fileName = (rel: string) => rel.slice(rel.lastIndexOf('/') + 1)
  const setupRec = $derived(notes.list.find(r => nfc(r.rel) === nfc(SETUP)))
  const read = $derived(setupRec && !setupRec.error ? readSetup(setupRec.data) : null)
  const setup = $derived(read?.setup ?? null)
  const hasServices = $derived(!!setup?.phien.some(v => v.buoi.length))

  const want = /^(\d{4})(?:-Q([1-4]))?$/.exec(untrack(() => arg) ?? '')
  const today = isoDay(clock.today)
  const clampYear = (y: number) => Math.min(2100, Math.max(1900, y))
  let year = $state(clampYear(want ? Number(want[1]) : Number(today.slice(0, 4))))
  let quarter = $state(want ? Number(want[2] ?? 1) : quarterOf(today))
  const range = $derived(quarterRange(year, quarter))
  function show(y: number, q: number) {
    year = clampYear(y); quarter = q
    showArg('roster', `${year}-Q${quarter}`)
  }

  const yearRec = $derived(notes.list.find(r => nfc(r.rel) === nfc(`${DIR}/${year}.md`)))
  const yearRead = $derived.by((): { cells: Cells; offDays: OffDays; problems: Plain[] } => {
    if (!setup || !yearRec) return { cells: {}, offDays: {}, problems: [] }
    const file = fileName(yearRec.rel)
    if (yearRec.error) return { cells: {}, offDays: {}, problems: [ROSTER_BROKEN(file)] }
    const y = readYear(yearRec, setup, year)
    return { cells: y.cells, offDays: y.offDays, problems: y.problems.map(p =>
      p.code === 'ROSTER_TABLE' ? ROSTER_TABLE(p.where, file) : p.code === 'ROSTER_NOT_OURS' ? ROSTER_NOT_OURS(file) : ROSTER_BROKEN(file)) }
  })

  // What the page says about the setup file and about files in the folder that are not the app's.
  const notices = $derived.by((): string[] => {
    const out: Plain[] = []
    if (setupRec?.error) out.push(ROSTER_BROKEN(fileName(SETUP)))
    else if (read) {
      const codes = new Set(read.problems.map(p => p.code))
      if (codes.has('ROSTER_NOT_OURS')) out.push(ROSTER_NOT_OURS(fileName(SETUP)))
      else if (codes.has('ROSTER_NEWER')) out.push(ROSTER_NEWER)
      else if (codes.size) out.push(ROSTER_BROKEN(fileName(SETUP)))
    }
    // Year files are `<4 digits>.md`; anything else in the folder is named once (never written).
    for (const r of notes.list) {
      const rel = nfc(r.rel)
      if (rel === nfc(SETUP) || !rel.startsWith(DIR + '/')) continue
      const isYear = /^\d{4}\.md$/.test(fileName(rel))
      if (!r.error && (isYear ? r.data.loai !== 'lich-phuc-vu-nam' : r.data.loai !== 'lich-phuc-vu-nam' && r.data.loai !== 'lich-phuc-vu'))
        out.push(ROSTER_NOT_OURS(fileName(rel)))
    }
    // Each sentence once: the shown year's file can be named by the folder loop and by readYear, two tables by one sentence.
    return [...new Set([...out, ...yearRead.problems].map(n => n.text))]
  })

  const view = $derived(settingsStore.get<{ view?: string }>('roster', {}).view === 'tuan' ? 'tuan' : 'buoi')
  let switchError = $state<Plain | null>(null)
  async function setView(v: 'buoi' | 'tuan') {
    if (v === view) return
    try { await settingsStore.set('roster', { ...settingsStore.get<Record<string, unknown>>('roster', {}), view: v }); switchError = null } catch (e) { switchError = plainError(e) }
  }
</script>

<section class="roster">
  {#each notices as text}<div role="alert" class="alert">{text}</div>{/each}

  {#if notes.loading && !notes.list.length}
    <!-- the first read: nothing to show yet -->
  {:else if !setupRec || (setup && !hasServices)}
    <div class="roster-blank">
      <div>
        <h3>Chưa có lịch phục vụ</h3>
        <p>Bắt đầu từ các buổi nhóm của Hội Thánh: nhóm ngày nào, mấy lễ, mấy giờ. Sau đó chọn tiết mục cho từng buổi.</p>
      </div>
      <button class="primary" onclick={() => go('roster-setup', '1')}>Thêm buổi nhóm</button>
    </div>
  {:else if setup}
    <div class="roster-bar">
      <div class="roster-year" role="group" aria-label="Năm">
        <button class="roster-step prev" aria-label="Năm trước" onclick={() => show(year - 1, quarter)}><Icon name="chevron" size={18} /></button>
        <h3 aria-live="polite">{year}</h3>
        <button class="roster-step" aria-label="Năm sau" onclick={() => show(year + 1, quarter)}><Icon name="chevron" size={18} /></button>
      </div>
      <div class="people-filters roster-quarters" role="group" aria-label="Quý">
        {#each [1, 2, 3, 4] as q (q)}<button aria-pressed={quarter === q} onclick={() => show(year, q)}>Quý {q}</button>{/each}
      </div>
      <div class="roster-switch" role="group" aria-label="Cách xem">
        <button aria-pressed={view === 'buoi'} onclick={() => setView('buoi')}>Theo buổi</button>
        <button aria-pressed={view === 'tuan'} onclick={() => setView('tuan')}>Theo tuần</button>
      </div>
    </div>
    {#if switchError}<div role="alert" class="alert">{switchError.text}</div>{/if}
    <RosterView {setup} {year} from={range.from} to={range.to} cells={yearRead.cells} offDays={yearRead.offDays} {view} />
  {/if}
</section>
