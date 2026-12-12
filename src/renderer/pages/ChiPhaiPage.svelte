<script module lang="ts">
  import type { Person } from '../../core/people'
  export type Col = 'name' | 'age' | 'birthday' | 'grade' | 'status'
  type Row = { name: string; p?: Person }

  const birthKey = (p?: Person) => (p && p.birth !== 'unknown' ? p.birth.y * 10000 + (p.birth.m ?? 0) * 100 + (p.birth.d ?? 0) : null)
  const dayKey = (p?: Person) => (p && p.birth !== 'unknown' && p.birth.m ? p.birth.m * 100 + (p.birth.d ?? 0) : null)
  const keyOf: Record<Col, (r: Row) => number | string | null> = {
    name: r => r.name,
    // Older is a smaller birth key: Tuổi and Lớp go up as the birth date goes down.
    age: r => { const k = birthKey(r.p); return k === null ? null : -k },
    grade: r => { const k = birthKey(r.p); return k === null ? null : -k },
    birthday: r => dayKey(r.p),
    status: r => r.p?.status || null
  }

  /** docs/plans/plan-4.md decision 10: each column both ways; an unknown value is last either way; text in 'vi' order. */
  export function sortRows<T extends Row>(rows: T[], col: Col, up: boolean): T[] {
    const k = keyOf[col]
    return [...rows].sort((a, b) => {
      const x = k(a), y = k(b)
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1
      const c = typeof x === 'string' ? x.localeCompare(String(y), 'vi') : x - (y as number)
      return (up ? c : -c) || a.name.localeCompare(b.name, 'vi')
    })
  }
</script>

<script lang="ts">
  // One Chi phái (plan 4 Task 4, docs/plans/plan-4.md "Bridge and pages (plan 4)", decisions 6, 7, 10): Trưởng and Các Trưởng trước,
  // Theo gia đình and Theo người, Đổi Trưởng Chi phái, Sửa ghi chú, Đổi tên (only with a note), Tạo ghi chú (only without).
  // Every change to the note is one saveNote with the mtimeMs of the copy on screen; a rename saves `ten`, then renameNote.
  import { tick, untrack } from 'svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { useNotes, saveNote, saveMany, createNote, renameNote, pendingRenames } from '../data.svelte'
  import { go, replaceArg } from '../nav.svelte'
  import LeaveAsk from '../components/LeaveAsk.svelte'
  import PersonName from '../components/PersonName.svelte'
  import { parseFamily, endsBefore, openSince, leaveChiPhai, joinChiPhai, lastChiPhaiDate, type Family } from '../../core/families'
  import { gatherChiPhai, setLeader } from '../../core/chiphai'
  import { parsePerson, ageAndGrade } from '../../core/people'
  import { LISTS, readStatusLists } from '../../core/lists'
  import { linkTo, str } from '../../core/records'
  import { realDate } from '../../core/dates'
  import { nfc, noteName } from '../../core/links'
  import { badDate, plainError, plainManyError, changed, EARLY_END, EARLY_MOVE, type Plain } from '../../shared/errors'
  import { matches } from '../../core/text'
  import { renameGroup, moveGroupFile } from '../rename-group'
  import { refocus } from '../refocus'

  let { arg: shownArg = '' }: { arg?: string } = $props()
  // Page.svelte draws the page again for another arg, so it never changes here; read once, a save that ends after the pastor left does not see the next page's.
  const arg = untrack(() => shownArg)

  const fams = useNotes('Gia đình'), cps = useNotes('Chi phái'), people = useNotes('Người'), lists = useNotes('Danh sách')
  const groups = $derived(gatherChiPhai(cps.list, fams.list.filter(r => !r.error).map(parseFamily)))
  const g = $derived(groups.find(x => x.cp.name === nfc(arg)))
  const rec = $derived(g?.cp.rec)
  // openEntry picks the latest open `tu`; the last open entry for that person is the same one in practice.
  const leaderSince = $derived(g?.cp.leaders.findLast(x => !x.until && x.person === g?.cp.leader)?.since)
  const status = $derived(readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel)))
  const persons = $derived(new Map(people.list.filter(r => !r.error).map(r => [nfc(r.name), parsePerson(r, status)])))
  const today = $derived(clock.today)

  let view = $state<'families' | 'people'>('families')
  let col = $state<Col>('name'), up = $state(true)
  const rows = $derived(sortRows((g?.people ?? []).map(name => {
    const p = persons.get(name), ag = p ? ageAndGrade(p, today) : null
    return { name, p, age: ag?.age ?? null, grade: ag?.grade ?? '', birthday: p ? str(p.rec.data, 'ngay_sinh') : '', status: p?.status ?? '' }
  }), col, up))
  const COLS: [Col, string][] = [['name', 'Họ tên'], ['age', 'Tuổi'], ['birthday', 'Sinh nhật'], ['grade', 'Lớp'], ['status', 'Trạng thái']]
  function sortBy(c: Col) { if (col === c) up = !up; else { col = c; up = true } }

  const month = $derived(isoDay(today).slice(0, 7))

  type Mode = '' | 'leader' | 'notes' | 'rename' | 'add'
  let mode = $state<Mode>('')
  let error = $state<Plain | null>(null)
  let busy = $state(false)
  // A rename draws the page again under the new name, which drops any form: none opens while one runs (T-281).
  let renaming = $state(false)
  let who = $state(''), date = $state(''), body = $state(''), newName = $state(''), startBody = $state('')
  const pend = $derived(rec ? pendingRenames[nfc(rec.rel)] : undefined)

  // The copy Sửa ghi chú's text came from: an outside edit after the form opened is refused, never written over (T-132).
  let base: number | null = null
  let opener: HTMLElement | null = null, actionsEl = $state<HTMLElement | null>(null)
  let opened = 0 // forms opened so far: a save that ends late closes only its own form, never one opened after it (T-279)
  function open(e: MouseEvent, m: Mode) { if (m === 'add') openPick(); opened++; opener = e.currentTarget as HTMLElement; mode = m; error = null; who = ''; date = ''; body = startBody = rec?.body ?? ''; base = rec?.mtimeMs ?? null; newName = m === 'rename' ? g?.cp.name ?? '' : '' }
  let leaveAsk: LeaveAsk
  async function shut(at = opened) { if (at !== opened) return; mode = ''; error = null; await tick(); refocus(opener, actionsEl) }
  const close = () => leaveAsk.closing(shut)
  const dirty = $derived(mode === 'notes' ? body !== startBody : mode === 'rename' ? newName !== g?.cp.name : mode === 'leader' && !!(who.trim() || date.trim()))
  const focus = (el: HTMLElement) => el.focus()

  async function write(data: Record<string, unknown>, text: string, logText: string): Promise<boolean> {
    if (!rec) return false
    const at = opened
    busy = true; error = null
    try { await saveNote(rec.rel, data, text, logText, mode === 'notes' ? base : rec.mtimeMs); shut(at); return true }
    catch (e) { error = plainError(e, mode === 'notes' ? 'edit' : 'note'); if (changed(e)) base = rec?.mtimeMs ?? null; return false } // only after the outside-edit warning does the next Lưu save over the copy now read (T-136)
    finally { busy = false }
  }

  function leader(e: SubmitEvent) {
    e.preventDefault()
    if (!rec || !g) return
    const p = who.normalize('NFC').trim()
    if (!persons.has(p)) { error = { text: 'Hãy chọn một người có trong danh sách Người.', retry: false }; return }
    if (p === g.cp.leader) { error = { text: `${p} đang là Trưởng Chi phái này. Hãy chọn người khác.`, retry: false }; return }
    const d = date.normalize('NFC').trim()
    if (d && !realDate(d)) { error = badDate(); return }
    const from = openSince(rec.data, 'truong')
    if (endsBefore(d || month, from)) { error = EARLY_END(from); return }
    // A blank date never reaches the core: this month (T-111).
    write(setLeader(rec.data, p, d || month), rec.body, `Đổi Trưởng Chi phái ${linkTo(g.cp.name)} → ${linkTo(p)}`)
  }
  function notes(e: SubmitEvent) {
    e.preventDefault()
    if (rec && g) write(rec.data, body, `Sửa Chi phái ${linkTo(g.cp.name)}`)
    else error = plainError(new Error('cm:not_found'), 'note') // deleted outside: say so, keep the typed text (T-133 finding 5)
  }

  // Thêm gia đình (docs/plans/gop-y-1.md decisions 7, 8): the families offered are fixed when the picker opens; each row's
  // Chi phái is read live. Ticks keep the copy (mtimeMs) they were ticked from, so an outside edit since is refused, never written over.
  const live = $derived(new Map(fams.list.filter(r => !r.error).map(r => [r.rel, parseFamily(r)])))
  let offer = $state<string[]>([]), picked = $state<Record<string, number>>({}), query = $state(''), pickDate = $state('')
  let pickError = $state<Plain | null>(null), pickBusy = $state(false)
  function openPick() {
    offer = [...live.values()].filter(f => !f.ended && f.chiPhai !== g?.cp.name).sort((a, b) => a.name.localeCompare(b.name, 'vi')).map(f => f.rec.rel)
    picked = {}; query = ''; pickDate = ''; pickError = null
  }
  const offered = $derived(offer.map(rel => live.get(rel)).filter((f): f is Family => !!f))
  const shownFams = $derived(offered.filter(f => !query.trim() || matches(query, f.name, f.address, ...f.members.map(m => m.person))))
  const brokenFams = $derived(fams.list.filter(r => r.error).length)
  // The name says Chi phái already in most churches (Chi phái 3); only a bare name gets the word.
  const cpText = (f: Family) => f.chiPhai === g?.cp.name ? 'Đã ở Chi phái này' : f.chiPhai ? (/^chi phái(\s|$)/i.test(f.chiPhai) ? f.chiPhai : `Chi phái ${f.chiPhai}`) : 'Chưa có Chi phái'
  // The batch: every ticked family, in 'vi' name order; the same ticks give the same batch, so a resend logs no second line (decision 7).
  const batch = $derived(Object.keys(picked).map(rel => live.get(rel)).filter((f): f is Family => !!f).sort((a, b) => a.name.localeCompare(b.name, 'vi')))
  const gone = $derived(Object.keys(picked).length - batch.length) // ticked but no longer readable (deleted, renamed or broken outside): said, not dropped silently (T-340)
  const adding = $derived(batch.filter(f => f.chiPhai !== g?.cp.name))
  const moving = $derived(adding.filter(f => f.chiPhai).length)
  function tickFam(f: Family, on: boolean) { if (on) picked[f.rec.rel] = f.rec.mtimeMs; else delete picked[f.rec.rel] }
  async function addFams(e: SubmitEvent) {
    e.preventDefault()
    if (!g || !rec || pickBusy || !batch.length) return
    const d = pickDate.normalize('NFC').trim()
    if (d && !realDate(d)) { pickError = badDate(); return }
    const since = d || month
    // Before any file is written: the family whose Chi phái history ends latest after this date is named, so one fix clears them all.
    let late: { f: Family; last: string } | null = null
    for (const f of adding) { const last = lastChiPhaiDate(f.rec.data); if (endsBefore(since, last) && (!late || endsBefore(late.last, last))) late = { f, last } }
    if (late) { pickError = EARLY_MOVE(late.f.name, late.last); return }
    const cp = g.cp.name, at = opened, sent = batch
    const items = sent.map(f => ({ rel: f.rec.rel, data: joinChiPhai(f.rec.data, cp, since), body: f.rec.body, mtimeMs: picked[f.rec.rel] }))
    pickBusy = true; pickError = null
    try {
      await saveMany(items, `Thêm ${sent.length} gia đình vào ${linkTo(cp)}: ${sent.map(f => linkTo(f.name)).join(', ')}`)
      pickBusy = false
      shut(at)
    } catch (err) {
      pickError = plainManyError(err, sent.length, 'Lưu')
      for (const rel of Object.keys(picked)) { const f = live.get(rel); if (f) picked[rel] = f.rec.mtimeMs } // saveMany read them again (decision 7)
    } finally { pickBusy = false }
  }

  // Bỏ khỏi Chi phái (docs/plans/gop-y-1.md decision 9): a small form under one family row, ONE saveNote, focus to the next row's button.
  let leaving = $state(''), leaveDate = $state(''), leaveError = $state<Plain | null>(null), leaveBusy = $state(false)
  // undefined: after a refusal, the next Lưu takes the copy on screen at that press (T-345).
  let leaveBase: number | null | undefined = null, familiesEl = $state<HTMLElement | null>(null)
  function openLeave(f: Family) { leaving = f.rec.rel; leaveDate = ''; leaveError = null; leaveBase = f.rec.mtimeMs }
  // The row's button is drawn again when the form closes: focus the one of that family (WCAG 2.4.3).
  async function shutLeave() {
    const rel = leaving
    leaving = ''; leaveError = null
    await tick()
    if (document.activeElement !== document.body) return
    ;[...(familiesEl?.querySelectorAll<HTMLElement>('.chiphai-leave') ?? [])].find(b => b.dataset.rel === rel)?.focus()
  }
  async function leave(e: SubmitEvent, f: Family) {
    e.preventDefault()
    if (!g || leaveBusy) return
    const d = leaveDate.normalize('NFC').trim()
    if (d && !realDate(d)) { leaveError = badDate(); return }
    const until = d || month, from = openSince(f.rec.data, 'chi_phai')
    if (endsBefore(until, from)) { leaveError = EARLY_END(from); return }
    const data = leaveChiPhai(f.rec.data, g.cp.name, until)
    if (data === f.rec.data) { shutLeave(); return } // already left (moved meanwhile): nothing to write
    // After the save the row leaves: the next family's button, else the one before, else the page's actions (decision 9).
    const at = g.families.findIndex(x => x.rec.rel === f.rec.rel), next = (g.families[at + 1] ?? g.families[at - 1])?.rec.rel
    leaveBusy = true; leaveError = null
    try {
      await saveNote(f.rec.rel, data, f.rec.body, `${linkTo(f.name)} rời ${linkTo(g.cp.name)}`, leaveBase === undefined ? f.rec.mtimeMs : leaveBase)
      leaving = ''; leaveBusy = false // the buttons are off while busy and could not take the focus
      await tick()
      const bs = [...(familiesEl?.querySelectorAll<HTMLElement>('.chiphai-leave') ?? [])]
      ;(bs.find(b => next && b.dataset.rel === next) ?? actionsEl?.querySelector('button'))?.focus()
    } catch (err) { leaveError = plainError(err, 'note'); if (changed(err)) leaveBase = undefined } // the next Lưu saves over the copy on screen then, built from that same copy, not the one from before this save (T-136, T-345); 'note': this form has no typed text to lose (T-337 finding 1)
    finally { leaveBusy = false }
  }

  // Tạo ghi chú for a Chi phái known only from links; main refuses a name another note uses.
  async function makeNote() {
    if (!g) return
    busy = true; error = null
    try { await createNote(`Chi phái/${g.cp.name}.md`, { ten: g.cp.name, truong: [] }, '', `Thêm Chi phái: ${linkTo(g.cp.name)}`) }
    catch (e) { error = plainError(e, 'group') }
    finally { busy = false }
  }

  // Đổi tên (docs/plans/plan-4.md decision 7), shared with FamilyPage in rename-group.ts (T-125): checked as main checks, then `ten`, then the file.
  const api = { notes: (f: string) => window.church.notes(f), saveNote, renameNote }
  async function done(from: string, to?: string, at = opened) {
    if (!to) return
    shut(at)
    const name = noteName(to)
    if (nfc(name) === nfc(arg) || !replaceArg('chiphai', arg, noteName(from), name)) return
    await tick()
    refocus(opener, document.querySelector('.chiphai-actions')) // the page drawn again under the new name
  }
  async function rename(e: SubmitEvent) {
    e.preventDefault()
    const r = rec, at = opened
    if (!r || !g || busy) return
    busy = renaming = true; error = null
    try {
      const res = await renameGroup(api, pendingRenames, r, newName, `Sửa Chi phái ${linkTo(r.name)}`, groups.filter(x => !x.cp.rec).map(x => x.cp.name))
      error = res.error ?? null; done(r.rel, res.to, at)
    } finally { busy = renaming = false }
  }
  async function retry(from: string, to: string) {
    busy = renaming = true; error = null
    try { if (!await moveGroupFile(api, pendingRenames, rec ? rec.rel : from, from, to)) done(from, to) }
    finally { busy = renaming = false }
  }
</script>

{#snippet actions()}
  {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
  <div class="form-actions"><button class="primary" type="submit" disabled={busy}>Lưu</button><button type="button" onclick={close}>Huỷ</button></div>
{/snippet}

{#if !g}
  <p>{cps.loading || fams.loading ? 'Đang đọc…' : 'Không tìm thấy Chi phái này. Có thể ghi chú đã được đổi tên hoặc xoá bên ngoài ứng dụng.'}</p>
{:else}
  <section class="chiphai" aria-label={g.cp.name}>
    <h3 class="chiphai-title">{g.cp.name}</h3>
    {#if rec?.error}
      <!-- A broken note is read-only (T-117, T-119): no form, no save button. Its families still show below. -->
      <div role="alert" class="alert">Ghi chú có lỗi, hãy sửa trong Obsidian. Ứng dụng không ghi vào ghi chú này.</div>
    {:else}
      <p class="chiphai-leader">Trưởng Chi phái: {#if g.cp.leader}<PersonName name={g.cp.leader} />{leaderSince ? ` · từ ${leaderSince}` : ''}{:else}chưa có{/if}</p>
      {#if !rec}<p class="muted chiphai-nonote">Chi phái này chưa có ghi chú, chỉ có trong liên kết của các gia đình.</p>{/if}

      {#if mode === ''}
        <div class="chiphai-actions" bind:this={actionsEl}>
          {#if rec}
            <button onclick={e => open(e, 'leader')} disabled={renaming}>Đổi Trưởng Chi phái</button>
            <button onclick={e => open(e, 'add')} disabled={renaming}>Thêm gia đình</button>
            <button onclick={e => open(e, 'notes')} disabled={renaming}>Sửa ghi chú</button>
            <button onclick={e => open(e, 'rename')} disabled={renaming}>Đổi tên</button>
          {:else}
            <button class="primary" disabled={busy} onclick={makeNote}>Tạo ghi chú</button>
          {/if}
        </div>
        {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
      {/if}
      {#if pend && !error}
        <div role="alert" class="alert">{pend.error.text}</div>
        {#if pend.error.retry}<div class="form-actions"><button onclick={() => { const p = pend; if (p) leaveAsk.closing(() => retry(p.from, p.to)) }} disabled={busy}>Thử lại</button></div>{/if}
      {/if}
      {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}

      <!-- svelte-ignore a11y_no_static_element_interactions (Escape bubbles up from the boxes inside the forms) -->
      <div class="chiphai-mode" onkeydown={e => { if (e.key === 'Escape' && mode) { e.preventDefault(); close() } }}>
        {#if mode === 'leader'}
          <form class="chiphai-form" aria-label="Đổi Trưởng Chi phái" onsubmit={leader}>
            <label class="span-2"><span>Trưởng mới</span><input bind:value={who} list="chiphai-people" use:focus placeholder="Gõ tên rồi chọn trong danh sách" /></label>
            <datalist id="chiphai-people">{#each people.list.filter(r => !r.error) as r (r.rel)}<option value={r.name}></option>{/each}</datalist>
            <label><span>Từ ngày</span><input bind:value={date} placeholder={`Để trống là tháng này (${month})`} /></label>
            <p class="muted">Trưởng hiện tại được giữ trong Các Trưởng trước.</p>
            {@render actions()}
          </form>
        {:else if mode === 'notes'}
          <form class="chiphai-form" aria-label="Sửa ghi chú Chi phái" onsubmit={notes}>
            <label class="wide"><span>Ghi chú chung</span><textarea bind:value={body} use:focus rows="5"></textarea></label>
            {@render actions()}
          </form>
        {:else if mode === 'add'}
          <section class="chiphai-add chiphai-pick" aria-label="Thêm gia đình">
            <h3>Thêm gia đình vào {g.cp.name}</h3>
            {#if brokenFams}<p class="muted">{`${brokenFams} gia đình không đọc được (ghi chú có lỗi) nên không có trong danh sách. Hãy sửa trong Obsidian.`}</p>{/if}
            {#if !offer.length}
              <p class="chiphai-pick-none">Không còn gia đình nào để thêm. Mọi gia đình đang có thành viên đều đã ở Chi phái này.</p>
              <div class="form-actions"><button type="button" use:focus onclick={close}>Huỷ</button></div>
            {:else}
              <form class="chiphai-form chiphai-pick-form" aria-label="Chọn gia đình" onsubmit={addFams}>
                <label class="span-2"><span>Tìm gia đình</span><input type="search" bind:value={query} use:focus onkeydown={e => { if (e.key === 'Enter' && !e.isComposing) e.preventDefault() }} placeholder="Tên gia đình, địa chỉ hoặc tên người" /></label>
                <div class="wide chiphai-pick-list">
                  {#if shownFams.length}
                    <ul aria-label="Các gia đình">
                      {#each shownFams as f, i (f.rec.rel)}
                        <!-- The box is named by the family alone; its Chi phái is the description (a screen reader reads both). -->
                        <li><label class="chiphai-pick-row">
                          <input type="checkbox" checked={f.rec.rel in picked} onchange={e => tickFam(f, e.currentTarget.checked)} aria-labelledby={`pick-n-${i}`} aria-describedby={`pick-c-${i}`} />
                          <span class="chiphai-pick-name" id={`pick-n-${i}`}>{f.name}</span>
                          <span class="chiphai-pick-cp" id={`pick-c-${i}`}>{cpText(f)}</span>
                        </label></li>
                      {/each}
                    </ul>
                  {:else}<p class="muted">{`Không có gia đình nào khớp “${query.trim()}”.`}</p>{/if}
                </div>
                <label class="span-2"><span>Từ ngày</span><input bind:value={pickDate} placeholder={`Để trống là tháng này (${month})`} /></label>
                <p class="chiphai-pick-count" aria-live="polite">{batch.length ? `Sẽ thêm ${adding.length} gia đình vào ${g.cp.name}${moving ? `, trong đó ${moving} gia đình chuyển từ Chi phái khác` : ''}.` : 'Hãy chọn ít nhất một gia đình.'}</p>
                {#if gone}<p class="chiphai-pick-gone" aria-live="polite">{`${gone} gia đình đã chọn không còn đọc được (bị xoá, đổi tên hoặc ghi chú có lỗi) nên sẽ không được thêm.`}</p>{/if}
                {#if pickError}<div role="alert" class="alert">{pickError.text}</div>{/if}
                <div class="form-actions"><button class="primary" type="submit" disabled={pickBusy || !batch.length}>Lưu</button><button type="button" onclick={close}>Huỷ</button></div>
              </form>
            {/if}
          </section>
        {:else if mode === 'rename'}
          <form class="chiphai-form" aria-label="Đổi tên Chi phái" onsubmit={rename}>
            <label class="span-2"><span>Tên mới</span><input bind:value={newName} use:focus /></label>
            <p class="muted">Mọi liên kết đến Chi phái này, cả trong các gia đình, sẽ theo tên mới.</p>
            {@render actions()}
          </form>
        {/if}
      </div>

      <section class="chiphai-past" aria-label="Các Trưởng trước">
        <h4>Các Trưởng trước</h4>
        {#if g.cp.leaders.some(l => l.until)}
          <ul>{#each g.cp.leaders.filter(l => l.until) as l, i (`${l.person}|${i}`)}<li><PersonName name={l.person} />{`${l.since ? ` · từ ${l.since}` : ''} · đến ${l.until}`}</li>{/each}</ul>
        {:else}<p class="muted">Chưa có Trưởng trước.</p>{/if}
      </section>
    {/if}

    <div class="chiphai-views">
      <button aria-pressed={view === 'families'} onclick={() => (view = 'families')}>Theo gia đình</button>
      <button aria-pressed={view === 'people'} onclick={() => (view = 'people')}>Theo người</button>
    </div>
    <p class="chiphai-count">{`${g.families.length} gia đình · ${g.people.length} người`}</p>
    {#if view === 'families'}
      <section class="chiphai-families" aria-label="Theo gia đình" bind:this={familiesEl}>
        {#if g.families.length}
          <ul>
            {#each g.families as f (f.rec.rel)}
              <li class="chiphai-family">
                <button class="family-name" onclick={() => go('family', f.name)}>{f.name}</button>
                <ul class="chiphai-members">{#each f.members as m, i (`${m.person}|${i}`)}<li><PersonName name={m.person} />{m.role ? ` · ${m.role}` : ''}</li>{/each}</ul>
                {#if rec && !rec.error}
                  {#if leaving === f.rec.rel}
                    <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the box and buttons inside) -->
                    <form class="chiphai-form chiphai-leave-form" aria-label={`Bỏ ${f.name} khỏi Chi phái`} onsubmit={e => leave(e, f)}
                      onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); shutLeave() } }}>
                      <label class="wide"><span>Đến ngày</span><input bind:value={leaveDate} use:focus placeholder={`Để trống là tháng này (${month})`} /></label>
                      {#if leaveError}<div role="alert" class="alert">{leaveError.text}</div>{/if}
                      <div class="form-actions"><button class="primary" type="submit" disabled={leaveBusy}>Lưu</button><button type="button" onclick={shutLeave}>Huỷ</button></div>
                    </form>
                  {:else}
                    <button class="chiphai-leave" data-rel={f.rec.rel} onclick={() => openLeave(f)} disabled={renaming || leaveBusy}>Bỏ khỏi Chi phái</button>
                  {/if}
                {/if}
              </li>
            {/each}
          </ul>
        {:else}<p class="muted">Chưa có gia đình nào trong Chi phái này.</p>{/if}
      </section>
    {:else}
      <section aria-label="Theo người">
        <table class="chiphai-people data-table">
          <thead><tr>
            {#each COLS as [c, label] (c)}
              <th scope="col" aria-sort={col === c ? (up ? 'ascending' : 'descending') : 'none'}><button onclick={() => sortBy(c)}>{label}</button></th>
            {/each}
          </tr></thead>
          <tbody>
            {#each rows as r (r.name)}
              <tr><td><PersonName name={r.name} /></td><td>{r.age ?? ''}</td><td>{r.birthday}</td><td>{r.grade}</td><td>{r.status}</td></tr>
            {/each}
          </tbody>
        </table>
      </section>
    {/if}

    {#if rec && !rec.error}
      <section class="chiphai-notes"><h4>Ghi chú chung</h4>{#if rec.body.trim()}<p class="chiphai-body">{rec.body}</p>{:else}<p class="muted">Chưa có ghi chú.</p>{/if}</section>
    {/if}
  </section>
{/if}
<LeaveAsk {dirty} bind:this={leaveAsk} />
<button onclick={() => go('chiphai-list')}>Xem tất cả Chi phái</button>
