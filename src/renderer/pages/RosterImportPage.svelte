<script lang="ts">
  // Nhập lịch có sẵn (plan 10a "roster-import page", GOAL US6, check 11; T-415). Pick a markdown file of `Roster/` (never
  // one of `Roster/Lịch phục vụ/`), then a preview: each table as a service with its columns, days and year, and every place
  // the app does not understand listed one by one with what it will do (core readImport, T-414). A separate table asks
  // where it goes (no guess); a file without a year asks the year. `Nhập` writes the setup and the year files in one save
  // (one log line); the source file is only read, never changed. The same file again is asked about (ROSTER_IMPORTED).
  // Rail: Lịch phục vụ.
  import { untrack } from 'svelte'
  import { useNotes, saveMany } from '../data.svelte'
  import MaxNote from '../components/MaxNote.svelte'
  import { go, goInstead } from '../nav.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { nfc } from '../../core/links'
  import { readSetup, type RosterSetup } from '../../core/roster'
  import { YEAR_MARKER } from '../../core/roster-file'
  import { quarterOf, type Day } from '../../core/roster-dates'
  import { readImport, proposeSetup, fnv1a, importedBefore, type ImportAnswers, type ImportTable, type ImportProblem } from '../../core/roster-import'
  import type { Note } from '../../core/note'
  import { ROSTER_BROKEN, ROSTER_NEWER, ROSTER_NOT_OURS, ROSTER_IMPORTED, ROSTER_NO_TABLE, plainError, type Plain } from '../../shared/errors'
  import { problemLine, mergeChoices, mergeAnswers, openAsks, importPlan, type MergeChoice } from '../roster-import'
  import { ngayText } from '../roster-view'
  import RosterView from '../components/RosterView.svelte'
  import Ask from '../components/Ask.svelte'

  const DIR = 'Roster/Lịch phục vụ'
  const SETUP = `${DIR}/Cách đặt lịch.md`
  const own = useNotes(DIR)
  const roster = useNotes('Roster')
  const full = (d: Day) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`
  const today = isoDay(clock.today)

  // Only the pastor's own files: the app's folder is left out (plan 10a "Main and bridge").
  // Windows paths ignore letter case: `roster/lịch phục vụ/` is the same folder (T-456 finding 3).
  const files = $derived(roster.list.filter(r => !nfc(r.rel).toLowerCase().startsWith(nfc(DIR).toLowerCase() + '/') && /\.md$/i.test(r.rel)))
  let picked = $state<string | null>(null)
  const rec = $derived(picked ? roster.list.find(r => nfc(r.rel) === nfc(picked!)) : undefined)

  let yearTyped = $state('')
  const yearNum = $derived(/^\d{4}$/.test(yearTyped.trim()) && +yearTyped >= 1900 && +yearTyped <= 2100 ? +yearTyped : undefined)
  const read = $derived(rec ? readImport(rec.body, rec.rel, yearNum) : null)
  // shortcut: the hash is of the note's body (the bridge gives no raw text); a change only in the front part reads as the same file.
  const dau = $derived(rec ? fnv1a(rec.body) : '')

  // The pastor's answers; problem ids change with the text or the year, so a new read starts them again.
  let leave = $state<number[]>([])
  let picks = $state<Record<number, MergeChoice>>({})
  let names = $state<Record<number, string>>({})
  $effect(() => {
    void [picked, dau, yearNum]
    untrack(() => { leave = []; picks = {}; names = {} })
  })
  const answers = $derived<ImportAnswers>({ leaveOut: leave, merge: mergeAnswers(picks), names })
  const asks = $derived(read ? openAsks(read.problems, picks) : [])
  const noTable = $derived(!!read?.problems.some(p => p.kind === 'ROSTER_NO_TABLE'))
  const noYear = $derived(!!read?.problems.some(p => p.kind === 'no_year') || yearTyped !== '')
  const shown = $derived(read ? read.tables.map((t, i) => ({ t, i })).filter(({ t, i }) => t.days.length || read!.problems.some(p => p.table === i)) : [])

  // The preview: the tables as a setup of their own (no roster joined), drawn by the roster's own view.
  // Root tables get `b1`, `b2`… in order, as proposeSetup hands them out with no base.
  const preview = $derived(read && read.tables.length ? proposeSetup(read.tables, $state.snapshot(answers) as ImportAnswers, null) : null)
  const merged = $derived(mergeAnswers(picks))
  const roots = $derived(read ? read.tables.map((t, i) => (t.days.length && !merged[i] ? i : -1)).filter(i => i >= 0) : [])
  function sheetsOf(i: number): { setup: RosterSetup; year: number; from: Day; to: Day }[] {
    if (!preview || !read) return []
    const id = `b${roots.indexOf(i) + 1}`
    const setup = { ...preview.setup, phien: preview.setup.phien.map(v => ({ ...v, buoi: v.buoi.filter(s => s.id === id) })) }
    const days = [i, ...Object.keys(merged).map(Number).filter(k => merged[k].into === i)].flatMap(k => read!.tables[k].days).sort()
    const years = [...new Set(days.map(d => +d.slice(0, 4)))]
    return years.map(y => { const ds = days.filter(d => +d.slice(0, 4) === y); return { setup, year: y, from: ds[0], to: ds[ds.length - 1] } })
  }
  const colsText = (t: ImportTable) => t.periods.length > 1
    ? t.periods.map(p => `từ ${full(p.tu)}: ${p.cols.map(c => t.cols[c]).join(', ')}`)
    : [t.cols.join(', ')]

  // What is already in the app's folder: the roster to join, the year files to keep.
  const setupRec = $derived(own.list.find(r => nfc(r.rel) === nfc(SETUP)))
  const old = $derived(setupRec && !setupRec.error ? readSetup(setupRec.data) : null)
  const yearRecs = $derived(own.list.filter(r => /\/\d{4}\.md$/.test(nfc(r.rel))))
  const yearRec = (y: number) => own.list.find(r => nfc(r.rel) === nfc(`${DIR}/${y}.md`))
  const importYears = $derived(read ? [...new Set(read.tables.flatMap(t => t.days.map(d => +d.slice(0, 4))))] : [])
  const blocked = $derived.by((): Plain | null => {
    if (setupRec?.error) return ROSTER_BROKEN('Cách đặt lịch.md')
    if (setupRec && !old?.setup) return ROSTER_NOT_OURS('Cách đặt lịch.md')
    if (old?.problems.some(p => p.code === 'ROSTER_NEWER')) return ROSTER_NEWER
    if (old?.problems.length) return ROSTER_BROKEN('Cách đặt lịch.md')
    for (const y of importYears) {
      const r = yearRec(y)
      if (r?.error) return ROSTER_BROKEN(`${y}.md`)
      if (r && r.data.loai !== YEAR_MARKER) return ROSTER_NOT_OURS(`${y}.md`)
    }
    return null
  })
  const before = $derived(rec && old?.setup ? importedBefore(old.setup, rec.rel, dau) : undefined)
  const canImport = $derived(!!read && !noTable && !!preview && preview.setup.phien.some(v => v.buoi.length) && !asks.length && !blocked)

  let saving = $state(false)
  let saveError = $state<Plain | null>(null)
  let askAgain = $state(false)
  let losing = $state<string | null>(null)
  const snap = (r: { data: Record<string, unknown>; body: string }): Note => ({ data: $state.snapshot(r.data), body: r.body, raw: '', eol: r.body.includes('\r\n') ? '\r\n' : '\n' })
  function plan() {
    const disk = yearRecs.filter(r => !r.error && r.data.loai === YEAR_MARKER).map(r => Number(/(\d{4})\.md$/.exec(r.rel)![1]))
    return importPlan(read!.tables, { ...($state.snapshot(answers) as ImportAnswers), source: { tep: rec!.rel, dau, ngay: today } },
      old?.setup ? $state.snapshot(old.setup) as RosterSetup : null,
      y => { const r = yearRec(y); return r && !r.error && r.data.loai === YEAR_MARKER ? snap(r) : null }, disk)
  }
  function start() {
    if (!canImport || saving) return
    saveError = null
    if (before) { askAgain = true; return }
    check()
  }
  function check() {
    askAgain = false
    try {
      const p = plan()
      if (p.loss) { losing = p.loss; return }
      void write()
    } catch (e) { saveError = plainError(e, 'note') }
  }
  async function write() {
    losing = null
    if (!rec || !read) return
    saving = true
    try {
      const p = plan()
      await saveMany([
        { rel: SETUP, data: p.setupData, body: setupRec?.body ?? '', mtimeMs: setupRec?.mtimeMs ?? null },
        ...p.files.map(f => ({ rel: `${DIR}/${f.year}.md`, data: f.data, body: f.body, mtimeMs: yearRec(f.year)?.mtimeMs ?? null })),
      ], `Nhập lịch: [[${rec.name}]]`)
      const first = read.tables.flatMap(t => t.days).sort()[0]
      goInstead('roster', first ? `${first.slice(0, 4)}-Q${quarterOf(first)}` : undefined)
    } catch (e) { saveError = plainError(e, 'note') } finally { saving = false }
  }
  const toggle = (id: number, on: boolean) => { leave = on ? [...leave, id] : leave.filter(x => x !== id) }
  const why = $derived(blocked ? blocked.text : noTable ? '' : asks.length ? `Còn ${asks.length} câu hỏi chưa trả lời ở trên.` : '')
</script>

{#if askAgain && before}
  <Ask title="Tệp này đã được nhập" text={ROSTER_IMPORTED(full(before.ngay)).text} safe="Không nhập" act="Vẫn nhập" busy={saving}
    onSafe={() => (askAgain = false)} onAct={check} />
{/if}
{#if losing}
  <Ask title="Nhập lịch này?" text={losing} safe="Không nhập" act="Vẫn nhập" busy={saving} onSafe={() => (losing = null)} onAct={() => void write()} />
{/if}

{#snippet problemList(list: ImportProblem[])}
  <ul class="import-problems">
    {#each list as p (p.id)}
      {@const l = problemLine(p, read!.tables)}
      <li>
        <span class="import-where">{l.where}</span>
        <code class="import-text">{l.text}</code>
        <span class="import-does">{l.does}</span>
        {#if l.leaveOut}<label class="roster-check"><input type="checkbox" checked={leave.includes(p.id)} onchange={e => toggle(p.id, e.currentTarget.checked)} /> {l.leaveOut}</label>{/if}
      </li>
    {/each}
  </ul>
{/snippet}

<section class="roster-import">
  {#if saveError}<div role="alert" class="alert">{saveError.text}</div>{/if}
  {#if !rec}
    <div class="roster-card">
      <h3>Chọn tệp lịch</h3>
      <p class="roster-lead">Chọn một tệp markdown trong thư mục Roster. Ứng dụng chỉ đọc tệp đó, không bao giờ sửa nó, và cho bạn xem trước mọi thứ trước khi ghi.</p>
      {#if roster.loading && !roster.list.length}
        <!-- the first read -->
      {:else if files.length}
        <ul class="import-files" aria-label="Tệp trong thư mục Roster">
          {#each files as f (f.rel)}
            {@const folder = f.rel.slice(0, f.rel.lastIndexOf('/'))}
            <li><button class="import-file" onclick={() => { picked = f.rel; yearTyped = '' }}><b>{f.name}</b><small>{folder}</small></button></li>
          {/each}
        </ul>
      {:else}
        <p class="roster-note">Thư mục Roster chưa có tệp markdown nào để nhập. Hãy chép tệp lịch vào thư mục Roster của Hội Thánh rồi mở lại trang này.</p>
      {/if}
    </div>
  {:else}
    <div class="roster-card">
      <header class="roster-row">
        <h3 class="import-title">{rec.name}</h3>
        <button class="roster-quiet end" onclick={() => (picked = null)}>Chọn tệp khác</button>
      </header>
      <p class="roster-lead">Xem trước: mỗi bảng thành một buổi nhóm. Mọi tên nhập vào là của bạn (ô khoá). Chưa ghi gì cho đến khi bạn bấm Nhập; tệp gốc không bị đổi.</p>
      {#if before}<p class="import-ask" role="status">{ROSTER_IMPORTED(full(before.ngay)).text}</p>{/if}
      {#if noTable}<div role="alert" class="alert">{ROSTER_NO_TABLE.text}</div>{/if}
      {#if noYear}
        <label class="roster-field import-year">Lịch này của năm nào?
          <input inputmode="numeric" maxlength="4" placeholder="Ví dụ 2027" bind:value={yearTyped} /></label>
      {/if}

      {#each shown as { t, i } (i)}
        {@const sep = read!.problems.find(p => p.table === i && p.kind === 'separate')}
        {@const mine = read!.problems.filter(p => p.table === i && p.kind !== 'separate')}
        <section class="roster-service" aria-label={t.name}>
          {#if merged[i]}
            <h4>{t.name}</h4>
          {:else}
            <label class="roster-field">Tên buổi nhóm
              <input class="import-name" value={names[i] ?? t.name} maxlength="120"
                oninput={e => (names = { ...names, [i]: e.currentTarget.value })} /></label>
            <MaxNote value={names[i] ?? t.name} max={120} />
          {/if}
          {#if t.days.length}
            {@const ss = preview?.setup.phien[0].buoi.find(s => s.id === `b${roots.indexOf(i) + 1}`)}
            <p class="import-meta">{ss && !merged[i] ? `${ngayText(ss)} · ` : ''}{t.days.length} ngày, từ {full(t.days[0])} đến {full(t.days[t.days.length - 1])}</p>
            <div class="import-cols">
              <span class="import-label">Các cột</span>
              {#each colsText(t) as c}<span class="import-colset">{c}</span>{/each}
            </div>
          {/if}
          {#if sep}
            <fieldset class="import-ask">
              <legend>Bảng này có ngày trùng với "{read!.tables[t.overlaps ?? 0].name}". Gộp vào đâu?</legend>
              {#each mergeChoices(read!.tables, i) as c (c.value)}
                <label class="roster-check"><input type="radio" name="merge-{i}" value={c.value} checked={picks[i] === c.value}
                  onchange={() => (picks = { ...picks, [i]: c.value })} /> {c.label}</label>
              {/each}
            </fieldset>
          {/if}
          {#if mine.length}
            <h5 class="import-label">Chỗ ứng dụng chưa hiểu ({mine.length})</h5>
            {@render problemList(mine)}
          {/if}
          {#if t.days.length && !merged[i]}
            <details class="import-sheet">
              <summary>Xem bảng sẽ nhập</summary>
              {#each sheetsOf(i) as s (s.year)}
                <RosterView setup={s.setup} year={s.year} from={s.from} to={s.to} cells={preview!.years[s.year]?.cells} offDays={preview!.years[s.year]?.offDays} />
              {/each}
            </details>
          {/if}
        </section>
      {/each}

      {#if read && read.problems.some(p => p.table === -1 && p.kind !== 'ROSTER_NO_TABLE')}
        <h5 class="import-label">Phần khác của tệp</h5>
        {@render problemList(read.problems.filter(p => p.table === -1 && p.kind !== 'ROSTER_NO_TABLE'))}
      {/if}

      <div class="roster-foot">
        <button class="roster-quiet" onclick={() => go('roster')}>Huỷ</button>
        {#if why}<p class="roster-note" role="status">{why}</p>{/if}
        <button class="primary" disabled={!canImport || saving} onclick={start}>Nhập</button>
      </div>
    </div>
  {/if}
</section>
