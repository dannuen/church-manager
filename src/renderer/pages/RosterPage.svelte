<script lang="ts">
  // Lịch phục vụ (plan 10a "Pages, rail and tile"; T-409, read only for now): the year, the quarter track, `Theo buổi` /
  // `Theo tuần` (kept per church in the Hub, key `roster`), then every service on this one page (components/RosterView).
  // No roster yet: the blank page with `Thêm buổi nhóm`. Arg: none (this quarter), `<năm>` or `<năm>-Q<1..4>`.
  // Order of reading (T-418, T-420): a file's own `error` first (ROSTER_BROKEN), then readSetup, then readYear with the year
  // of the FILE NAME, so a copied year file is caught by its `nam`.
  // Editing (T-411, GOAL US3): a cell or a date opens its box; each change is one saveNote of the year file with one log
  // line, asked first when it would lose more than that change (yearSave) or when the cell was changed outside the app since
  // the box opened (plan 10a "Same cell edited in both places"). `Hoàn tác` and Ctrl+Z undo the last change (each a save).
  // `Nhập lịch có sẵn` (blank page and top bar, T-415) opens the import page (RosterImportPage).
  // `Xoá lịch năm <năm>` (check 14, T-413): asked with what goes, then the year file to the Recycle Bin (trashRoster 'move').
  import { untrack } from 'svelte'
  import { useNotes, saveNote, refreshNotes } from '../data.svelte'
  import { go, showArg } from '../nav.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { settingsStore } from '../churchSettings.svelte'
  import { nfc } from '../../core/links'
  import { readSetup } from '../../core/roster'
  import { readYear, unreadText, cellKey, offKey, type Cells, type OffDays, type Slot } from '../../core/roster-file'
  import { quarterOf, quarterRange, type Day } from '../../core/roster-dates'
  import type { Note } from '../../core/note'
  import { ROSTER_BROKEN, ROSTER_NEWER, ROSTER_NOT_OURS, ROSTER_TABLE, plainError, changed, type Plain } from '../../shared/errors'
  import { typedSlots, cellText, yearSave, suggestionsFor } from '../roster-edit'
  import { yearDeleteText, sayNow, ASK_AGAIN, type Said } from '../roster-change'
  import { hiddenIn } from '../roster-lists'
  import type { CellRef, RosterEdit } from '../roster-view'
  import RosterView from '../components/RosterView.svelte'
  import RosterCellBox from '../components/RosterCellBox.svelte'
  import RosterDayBox from '../components/RosterDayBox.svelte'
  import Ask from '../components/Ask.svelte'
  import Icon from '../Icon.svelte'

  let { arg }: { arg?: string } = $props()

  const DIR = 'Roster/Lịch phục vụ'
  const SETUP = `${DIR}/Cách đặt lịch.md`
  const notes = useNotes(DIR)
  const fileName = (rel: string) => rel.slice(rel.lastIndexOf('/') + 1)
  const setupRec = $derived(notes.list.find(r => nfc(r.rel) === nfc(SETUP)))
  const read = $derived(setupRec && !setupRec.error ? readSetup(setupRec.data) : null)
  // A setup with damaged ids (same id twice, none, `le` not a list) is not drawn: only its alert shows (T-428 finding 1).
  const setup = $derived(read && !read.problems.some(p => p.code === 'ROSTER_BROKEN') ? read.setup : null)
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
  // `writable`: false for a broken or foreign year file (nothing is written to it); `readOnly`: services with a ROSTER_TABLE table.
  const yearRead = $derived.by((): { cells: Cells; offDays: OffDays; problems: Plain[]; writable: boolean; readOnly: Set<string> } => {
    if (!setup || !yearRec) return { cells: {}, offDays: {}, problems: [], writable: true, readOnly: new Set() }
    const file = fileName(yearRec.rel)
    if (yearRec.error) return { cells: {}, offDays: {}, problems: [ROSTER_BROKEN(file)], writable: false, readOnly: new Set() }
    const y = readYear(yearRec, setup, year)
    return { cells: y.cells, offDays: y.offDays, problems: y.problems.map(p =>
      p.code === 'ROSTER_TABLE' ? ROSTER_TABLE(p.where, file) : p.code === 'ROSTER_NOT_OURS' ? ROSTER_NOT_OURS(file) : ROSTER_BROKEN(file)),
    writable: y.problems.every(p => p.code === 'ROSTER_TABLE'), readOnly: new Set(y.problems.flatMap(p => (p.buoi ? [p.buoi] : []))) }
  })
  // A year file a stopped save left in the old shape (T-451 M1): what in it the page cannot show, said once above the sheet.
  const hidden = $derived(setup && yearRec && !yearRec.error && !yearRead.problems.length
    ? hiddenIn({ data: $state.snapshot(yearRec.data), body: yearRec.body, raw: '', eol: '\n' }, $state.snapshot(setup), year) : null)
  // Only a clean setup and a writable year file are edited; anything else is shown read only with its alert.
  const canEdit = $derived(!!setup && !!read && !read.problems.length && yearRead.writable)

  // ---- editing ----
  const people = useNotes('Người')
  const fullDay = (d: Day) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`
  /** One change of one year file. `key`: its cellKey or offKey; `expect`: the cell (or day) as the page showed it when the
   *  change was asked for; `undo`: this change takes an earlier one back (its own number; not put on the stack again). */
  type Change = { buoi: string; ten: string; day: Day; key: string; expect: string; undo?: number } & (
    | { kind: 'cell'; title: string; to: Slot[] }
    | { kind: 'off'; to: string | null })
  const offText = (v: string | undefined) => (v === undefined ? '' : v ? `Nghỉ: ${v}` : 'Nghỉ')
  const nowOf = (c: Change, r: { cells: Cells; offDays: OffDays }) => (c.kind === 'cell' ? cellText(r.cells[c.key]) : offText(r.offDays[c.key]))
  const logOf = (c: Change) => c.kind === 'cell' ? `Sửa lịch phục vụ ${fullDay(c.day)}: ${c.ten} · ${c.title}`
    : `${c.to === null ? 'Nhóm lại' : 'Nghỉ'} ${fullDay(c.day)}: ${c.ten}`

  let cellBox = $state<{ ref: CellRef; typed: string; from: HTMLElement; slots: Slot[]; expect: string } | null>(null)
  let dayBox = $state<{ buoi: string; ten: string; day: Day; from: HTMLElement; reason: string | undefined; expect: string } | null>(null)
  let conflict = $state<{ c: Change; now: string } | null>(null)
  let losing = $state<{ c: Change; text: string; forced: string | null } | null>(null)
  let saving = $state(false)
  let editError = $state<Plain | null>(null)
  let undos = $state<Change[]>([]) // the last 100 changes of this open page (plan 10a)
  let undoNo = 0
  // Hoàn tác and Ctrl+Z take back only changes of the year on the screen (T-435 finding 4).
  const lastUndo = $derived(undos.findLast(u => u.day.startsWith(`${year}-`)))
  // Said when a change cannot be saved because the setup file is broken or gone (T-435 finding 1).
  const SETUP_GONE: Plain = { text: `Chưa lưu được: tệp ${fileName(SETUP)} đang lỗi hoặc không còn. Hãy sửa tệp đó trong Obsidian rồi làm lại.`, retry: false }

  const edit: RosterEdit = {
    cell: (ref, typed, from) => {
      if (saving) return
      const slots = yearRead.cells[cellKey(ref.buoi, ref.day, ref.key)] ?? []
      cellBox = { ref, typed, from, slots, expect: cellText(slots) }
    },
    day: (buoi, ten, day, from) => {
      if (saving) return
      const reason = yearRead.offDays[offKey(buoi, day)]
      dayBox = { buoi, ten, day, from, reason, expect: offText(reason) }
    },
    get readOnly() { return yearRead.readOnly },
  }
  // The setup can break or go while a box is open: the box stays with what was typed and says why it cannot save.
  const sugg = $derived(!cellBox ? null : setup ? suggestionsFor(setup, cellBox.ref.buoi, cellBox.ref.day, cellBox.ref.key, people.list)
    : { list: [], twins: new Map() })

  const cellChange = (ref: CellRef, to: Slot[], expect: string): Change =>
    ({ kind: 'cell', buoi: ref.buoi, ten: ref.ten, day: ref.day, key: cellKey(ref.buoi, ref.day, ref.key), title: ref.title, to, expect })
  const offChange = (b: { buoi: string; ten: string; day: Day; expect: string }, to: string | null): Change =>
    ({ kind: 'off', buoi: b.buoi, ten: b.ten, day: b.day, key: offKey(b.buoi, b.day), to, expect: b.expect })

  /**
   * Saves one change to the year file of its day. `forced`: the cell's outside text the pastor chose to write over (asked
   * once); `lossOk`: the loss question was answered. On note_changed (the file changed between the read and the write) the
   * notes are read again and the change is tried again, so the conflict question sees the new text.
   */
  async function run(c: Change, forced: string | null = null, lossOk = false, tries = 0): Promise<void> {
    const y = Number(c.day.slice(0, 4))
    const rel = `${DIR}/${y}.md`
    const rec = notes.list.find(r => nfc(r.rel) === nfc(rel))
    const file = fileName(rel)
    if (!setup) { editError = SETUP_GONE; return }
    if (rec?.error) { editError = ROSTER_BROKEN(file); return }
    const old: Note | null = rec ? { data: $state.snapshot(rec.data), body: rec.body, raw: '', eol: rec.body.includes('\r\n') ? '\r\n' : '\n' } : null
    const plain = $state.snapshot(setup)
    const r = old ? readYear(old, plain, y) : { cells: {} as Cells, offDays: {} as OffDays, problems: [] }
    if (r.problems.some(p => p.code !== 'ROSTER_TABLE')) { editError = r.problems.some(p => p.code === 'ROSTER_NOT_OURS') ? ROSTER_NOT_OURS(file) : ROSTER_BROKEN(file); return }
    const now = nowOf(c, r)
    if (now !== c.expect && now !== forced) { conflict = { c, now }; return }
    const k = c.key
    const cells = { ...r.cells }, offDays = { ...r.offDays }
    const before = c.kind === 'cell' ? cells[k] ?? [] : offDays[k] ?? null
    if (c.kind === 'cell') { if (c.to.length) cells[k] = c.to; else delete cells[k] }
    else if (c.to === null) delete offDays[k]; else offDays[k] = c.to
    saving = true; editError = null
    try {
      const s = yearSave(old, plain, y, cells, offDays)
      if (s.text && !lossOk) { losing = { c, text: s.text, forced }; return }
      const res = await saveNote(rel, s.y.data, s.y.body, logOf(c), rec?.mtimeMs ?? null)
      const after = nowOf(c, { cells, offDays })
      if (c.undo) undos = undos.filter(u => u.undo !== c.undo) // taken off only once it is saved (T-435 finding 5)
      else if (res === 'written') { // Lưu with nothing changed makes no undo step (T-435 finding 3)
        const back: Change = c.kind === 'cell' ? { ...c, to: before as Slot[], expect: after, undo: ++undoNo } : { ...c, to: before as string | null, expect: after, undo: ++undoNo }
        undos = [...undos.slice(-99), back]
      }
    } catch (e) {
      if (changed(e) && tries < 2) { saving = false; return run(c, forced, lossOk, tries + 1) }
      editError = plainError(e, 'note')
    } finally { saving = false }
  }
  async function undo() {
    if (saving || !lastUndo) return
    await run($state.snapshot(lastUndo) as Change)
  }
  /** The pastor said no to an undo step (`Giữ chữ mới`, `Không ghi`): it is not offered again. */
  const dropUndo = (c: Change) => { if (c.undo) undos = undos.filter(u => u.undo !== c.undo) }
  function onKey(e: KeyboardEvent) {
    const t = e.target as HTMLElement
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z') return
    if (t.closest('input, textarea, select, [contenteditable="true"]') || document.querySelector('dialog[open]') || !canEdit) return
    e.preventDefault()
    void undo()
  }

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

  // Xoá lịch năm: only the app's own year file with a front part that reads; a damaged table is said in the question (T-446).
  const canDelete = $derived(!!yearRec && !yearRec.error && yearRec.data.loai === 'lich-phuc-vu-nam')
  let delYear = $state<number | null>(null)
  const delLive = $derived(delYear === null ? '' : yearDeleteText(delYear, yearRead.cells, yearRead.offDays, yearRead.problems.length > 0 || (!!yearRec && !yearRec.error && unreadText(yearRec, delYear))))
  // The sentence on screen: a change from outside while it is open, or found at the press, is a new question (T-453 must-fix 1).
  let delSaid = $state<Said | null>(null)
  let delBtn = $state<HTMLButtonElement>()
  $effect(() => {
    const t = delLive, y = delYear
    untrack(() => { delSaid = y === null ? null : saving ? delSaid : sayNow(delSaid, String(y), t) })
  })
  async function deleteYear() {
    const y = delYear
    if (y === null || !yearRec || saving) return
    const rel = yearRec.rel
    saving = true; editError = null
    let done = false
    /** The question made from the file as main has it now: a new sentence is a new question, and nothing moves. */
    const askAgain = async () => { await refreshNotes([rel]); const said = sayNow(delSaid, String(y), delLive); const again = said !== delSaid; delSaid = said; return again }
    try {
      if (await askAgain()) return // the file as it is now, not as the question counted it
      const rec = yearRec
      if (!rec || rec.error || rec.data.loai !== 'lich-phuc-vu-nam') { done = true; return }
      await window.church.trashRoster([rec.rel], 'move', `Xoá lịch phục vụ năm ${y}`)
      done = true
      undos = undos.filter(u => !u.day.startsWith(`${y}-`)) // nothing left to take back in that year
    } catch (e) {
      // Main saw an outside edit the screen had not seen yet: nothing was moved; the question is made again from it.
      if (changed(e)) await askAgain().catch(() => {})
      else { editError = plainError(e, 'roster'); done = true }
    } finally {
      saving = false
      if (done) { delYear = null; await refreshNotes([rel]) }
    }
  }

  const view = $derived(settingsStore.get<{ view?: string }>('roster', {}).view === 'tuan' ? 'tuan' : 'buoi')
  let switchError = $state<Plain | null>(null)
  async function setView(v: 'buoi' | 'tuan') {
    if (v === view) return
    try { await settingsStore.set('roster', { ...settingsStore.get<Record<string, unknown>>('roster', {}), view: v }); switchError = null } catch (e) { switchError = plainError(e) }
  }
</script>

<svelte:window onkeydown={onKey} />
{#if cellBox && sugg}
  {@const b = cellBox}
  <RosterCellBox cell={b.ref} slots={b.slots} typed={b.typed} list={sugg.list} twins={sugg.twins} from={b.from}
    stop={setup ? '' : SETUP_GONE.text} oncancel={() => (cellBox = null)}
    onsave={texts => { const x = b; cellBox = null; void run(cellChange(x.ref, typedSlots(texts), x.expect)) }} />
{/if}
{#if dayBox}
  {@const b = dayBox}
  <RosterDayBox ten={b.ten} day={b.day} reason={b.reason} from={b.from} oncancel={() => (dayBox = null)}
    onoff={why => { const x = b; dayBox = null; void run(offChange(x, why)) }}
    onback={() => { const x = b; dayBox = null; void run(offChange(x, null)) }} />
{/if}
{#if conflict}
  {@const q = conflict}
  <Ask title="Ô này vừa được sửa" text={`Ô này vừa được sửa bên ngoài ứng dụng thành "${q.now}". Giữ chữ bạn vừa gõ hay giữ chữ mới?`}
    safe="Giữ chữ mới" act="Giữ chữ vừa gõ" busy={saving}
    onSafe={() => { dropUndo(q.c); conflict = null }} onAct={() => { const x = q; conflict = null; void run(x.c, x.now) }} />
{/if}
{#if losing}
  {@const q = losing}
  <Ask title="Ghi ô này?" text={q.text} safe="Không ghi" act="Vẫn ghi" busy={saving}
    onSafe={() => { dropUndo(q.c); losing = null }} onAct={() => { const x = q; losing = null; void run(x.c, x.forced, true) }} />
{/if}

{#if delYear !== null && delSaid}
  {#key delSaid}<!-- a new sentence from outside is a new question: drawn again, focus back on Không xoá -->
    <Ask title="Xoá lịch năm {delYear}?" text={delSaid.again ? `${ASK_AGAIN} ${delSaid.text}` : delSaid.text} safe="Không xoá" act="Xoá lịch năm {delYear}"
      busy={saving} onSafe={() => (delYear = null)} onAct={deleteYear} back={() => delBtn} />
  {/key}
{/if}

<section class="roster">
  {#each notices as text}<div role="alert" class="alert">{text}</div>{/each}
  <!-- once: a sentence the notices already say is not shown again (T-435 finding 10) -->
  {#if editError && !notices.includes(editError.text)}<div role="alert" class="alert">{editError.text}</div>{/if}

  {#if notes.loading && !notes.list.length}
    <!-- the first read: nothing to show yet -->
  {:else if !setupRec || (setup && !hasServices)}
    <div class="roster-blank">
      <div>
        <h3>Chưa có lịch phục vụ</h3>
        <p>Bắt đầu từ các buổi nhóm của Hội Thánh: nhóm ngày nào, mấy lễ, mấy giờ. Sau đó chọn tiết mục cho từng buổi.</p>
      </div>
      <div class="roster-blank-acts">
        <button class="roster-quiet" onclick={() => go('roster-import')}>Nhập lịch có sẵn</button>
        <button class="primary" onclick={() => go('roster-setup', '1')}>Thêm buổi nhóm</button>
      </div>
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
      {#if canEdit}<button class="roster-undo" onclick={undo} disabled={saving || !lastUndo}
        title="Ctrl+Z" aria-keyshortcuts="Control+Z">Hoàn tác</button>{/if}
      <div class="roster-switch" role="group" aria-label="Cách xem">
        <button aria-pressed={view === 'buoi'} onclick={() => setView('buoi')}>Theo buổi</button>
        <button aria-pressed={view === 'tuan'} onclick={() => setView('tuan')}>Theo tuần</button>
      </div>
      {#if read && !read.problems.length}<button class="roster-quiet" onclick={() => go('roster-setup', '4')}>Đặt lịch</button>
        <button class="roster-quiet" onclick={() => go('roster-import')}>Nhập lịch có sẵn</button>{/if}
    </div>
    {#if switchError}<div role="alert" class="alert">{switchError.text}</div>{/if}
    {#if hidden}<p class="roster-note" role="status">Năm {year} còn kiểu cũ: {hidden} trong tệp {year}.md chưa hiện trên trang. Mở Đặt lịch rồi bấm Lưu thay đổi để làm nốt.</p>{/if}
    <RosterView {setup} {year} from={range.from} to={range.to} cells={yearRead.cells} offDays={yearRead.offDays} {view} edit={canEdit ? edit : undefined} />
    {#if canDelete}<div class="roster-foot"><button class="roster-quiet" bind:this={delBtn} disabled={saving} onclick={() => (delYear = year)}>Xoá lịch năm {year}</button></div>{/if}
  {/if}
</section>
