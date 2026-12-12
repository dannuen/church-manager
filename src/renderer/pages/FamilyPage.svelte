<script module lang="ts">
  import type { CareDraft } from '../components/CareFlag.svelte'
  // Typed private text carried to the page drawn again after a rename (Page.svelte redraws on a new arg), as on PersonPage.
  let carry: { arg: string; privText: string | null; care: CareDraft | null } | null = null
</script>

<script lang="ts">
  // One family (plan 4 Task 3, docs/plans/plan-4.md "Bridge and pages (plan 4)", decisions 6 and 7): address, Chi phái, members with
  // Tuổi, Lớp, Trạng thái, Chưa tin Chúa, Thành viên cũ, Thêm thành viên, Rời gia đình, Đổi Chi phái, Sửa, Đổi tên,
  // shared notes and the Hub private note. Every change is one saveNote with the mtimeMs of the copy on screen; a rename
  // saves `ten`, then renameNote. History only grows: entries get `den`, nothing is deleted.
  import { tick, untrack } from 'svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { useNotes, heldNote, saveNote, renameNote, pendingRenames } from '../data.svelte'
  import { go, replaceArg } from '../nav.svelte'
  import PersonName from '../components/PersonName.svelte'
  import FamilyForm from '../components/FamilyForm.svelte'
  import LeaveAsk from '../components/LeaveAsk.svelte'
  import PrivateNote from '../components/PrivateNote.svelte'
  import CareFlag from '../components/CareFlag.svelte'
  import VisitList from '../components/VisitList.svelte'
  import { parseFamily, notYetBelievers, addMember, endMember, moveChiPhai, endsBefore, openSince, lastChiPhaiDate, type Member } from '../../core/families'
  import { gatherChiPhai } from '../../core/chiphai'
  import { parsePerson, ageAndGrade } from '../../core/people'
  import { LISTS, readList, readStatusLists } from '../../core/lists'
  import { linkTo } from '../../core/records'
  import { realDate } from '../../core/dates'
  import { nfc, noteName } from '../../core/links'
  import { badDate, plainError, changed, EARLY_END, EARLY_MOVE, UNREADABLE_NOW, type Plain } from '../../shared/errors'
  import { renameGroup, moveGroupFile } from '../rename-group'
  import { refocus } from '../refocus'

  let { arg: shownArg = '' }: { arg?: string } = $props()
  // Page.svelte draws the page again for another arg, so it never changes here; read once, a save that ends after the pastor left does not see the next page's.
  const arg = untrack(() => shownArg)

  const fams = useNotes('Gia đình'), cps = useNotes('Chi phái'), people = useNotes('Người'), lists = useNotes('Danh sách')
  let flagOpen = $state(false)
  const held = heldNote(() => fams.list.find(r => nfc(r.name) === nfc(arg)), () => !!mode || flagOpen)
  const rec = $derived(held.rec)
  const broken = $derived(held.broken && !busy) // a rename of ours moves the file for a moment too
  const f = $derived(rec && !rec.error ? parseFamily(rec) : null)
  const status = $derived(readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel)))
  const persons = $derived(new Map(people.list.filter(r => !r.error).map(r => [nfc(r.name), parsePerson(r, status)])))
  const roles = $derived.by(() => {
    const l = readList(lists.list.find(r => r.rel.normalize('NFC') === LISTS.vai_tro.rel), LISTS.vai_tro.defaults)
    return l.items.filter(x => !l.hidden.includes(x))
  })
  const cpNames = $derived(gatherChiPhai(cps.list, fams.list.filter(r => !r.error).map(parseFamily)).map(g => g.cp.name))
  const cpHasNote = $derived(!!f?.chiPhai && cps.list.some(r => nfc(r.name) === f!.chiPhai))
  const unbelievers = $derived(f ? notYetBelievers(f, persons) : [])
  const today = $derived(clock.today)
  const row = (m: Member) => { const p = persons.get(m.person); const ag = p ? ageAndGrade(p, today) : null; return { age: ag?.age ?? null, grade: ag?.grade ?? '', status: p?.status ?? '' } }

  const month = $derived(isoDay(today).slice(0, 7))

  type Mode = '' | 'add' | 'leave' | 'move' | 'edit' | 'rename'
  let mode = $state<Mode>('')
  let error = $state<Plain | null>(null)
  let busy = $state(false)
  // A rename draws the page again under the new name, which drops any form: none opens while one runs (T-281).
  // Đổi tên waits while Cần thăm is open; Thử lại asks first when a form holds typed text (T-283).
  let renaming = $state(false)
  let who = $state(''), role = $state('Con'), date = $state(''), cp = $state(''), newName = $state('')
  // A rename that stopped after `ten` was saved: its sentence and Thử lại stay until it is done (shared with PersonPage).
  const pend = $derived(rec ? pendingRenames[nfc(rec.rel)] : undefined)
  const carried = carry && nfc(carry.arg) === nfc(arg) ? carry : null
  carry = null
  let privText = $state<string | null>(carried?.privText ?? null)
  let care = $state<CareDraft | null>(carried?.care ?? null) // an open Cần thăm form is carried too (T-282 finding 1)
  // Unsaved text in Ghi chú riêng (T-179 finding 3) or in the open form: Quay lại, Alt+← and the rail ask before dropping it.
  let privDirty = $state(false), formDirty = $state(false)
  const typed = $derived(mode === 'edit' ? formDirty : mode === 'rename' ? newName !== rec?.name : !!mode && !!(date.trim() || cp || (mode === 'add' && who.trim())))
  const dirty = $derived(privDirty || typed)
  let leaveAsk: LeaveAsk

  // The copy Sửa's form text came from: an outside edit after the form opened is refused, never written over (T-132).
  let base: number | null = null
  // Cần thăm on the same page saved this note: not an outside edit, unless one came before it.
  const ownSave = (before: number) => { if (base === before) base = rec?.mtimeMs ?? null }
  let opener: HTMLElement | null = null, actionsEl = $state<HTMLElement | null>(null)
  function open(e: MouseEvent, m: Mode, person = '') {
    const by = e.currentTarget as HTMLElement
    leaveAsk.closing(() => openNow(by, m, person), typed)
  }
  let opened = 0 // forms opened so far: a save that ends late closes only its own form, never one opened after it (T-279)
  function openNow(by: HTMLElement, m: Mode, person: string) {
    opened++; opener = by
    mode = m; error = null; who = person; date = ''; cp = ''; role = roles.includes('Con') ? 'Con' : roles[0] ?? ''
    base = rec?.mtimeMs ?? null
    newName = m === 'rename' ? rec?.name ?? '' : ''
  }
  async function shut(at = opened) { if (at !== opened) return; mode = ''; error = null; await tick(); refocus(opener, actionsEl) }
  const close = () => leaveAsk.closing(shut, typed)
  const focus = (el: HTMLElement) => el.focus()

  /** A typed date, or this month when blank (a blank date never reaches the core, T-111); null after showing the error. */
  function since(): string | null {
    const d = date.normalize('NFC').trim()
    if (d && !realDate(d)) { error = badDate(); return null }
    return d || month
  }

  async function write(data: Record<string, unknown>, body: string, logText: string): Promise<boolean> {
    if (!rec) return false
    const at = opened
    busy = true; error = null
    try { await saveNote(rec.rel, data, body, logText, mode === 'edit' ? base : rec.mtimeMs); shut(at); return true }
    catch (e) { error = plainError(e, mode === 'edit' ? 'edit' : 'note'); if (changed(e)) base = rec?.mtimeMs ?? null; return false } // only after the outside-edit warning does the next Lưu save over the copy now read (T-136)
    finally { busy = false }
  }

  function add(e: SubmitEvent) {
    e.preventDefault()
    if (!rec || !f) return
    const p = who.normalize('NFC').trim()
    if (!persons.has(p)) { error = { text: 'Hãy chọn một người có trong danh sách Người.', retry: false }; return }
    // The same person twice would make two current entries (T-111 note).
    if (f.members.some(m => m.person === p)) { error = { text: `${p} đang là thành viên của gia đình này. Hãy chọn người khác.`, retry: false }; return }
    const d = since()
    if (d) write(addMember(rec.data, p, role, d), rec.body, `Thêm thành viên ${linkTo(p)} vào ${linkTo(rec.name)}`)
  }
  function leave(e: SubmitEvent) {
    e.preventDefault()
    const d = since()
    const from = f?.members.find(m => m.person === who && m.since && d && endsBefore(d, m.since))?.since
    if (from) { error = EARLY_END(from); return }
    if (rec && d) write(endMember(rec.data, who, d), rec.body, `${linkTo(who)} rời ${linkTo(rec.name)}`)
  }
  function move(e: SubmitEvent) {
    e.preventDefault()
    if (!rec) return
    if (!cp) { error = { text: 'Hãy chọn Chi phái mới.', retry: false }; return }
    const d = since()
    const from = openSince(rec.data, 'chi_phai')
    if (d && endsBefore(d, from)) { error = EARLY_END(from); return }
    // After Bỏ khỏi Chi phái there is no open entry: the new stay starts no earlier than the end just written (gop-y-1 decision 14).
    const last = lastChiPhaiDate(rec.data)
    if (d && endsBefore(d, last)) { error = EARLY_MOVE(rec.name, last, false); return }
    if (d) write(moveChiPhai(rec.data, cp, d), rec.body, `Đổi Chi phái ${linkTo(rec.name)} → ${linkTo(cp)}`)
  }

  // Đổi tên (docs/plans/plan-4.md decision 7), shared with ChiPhaiPage in rename-group.ts (T-125): checked as main checks, then `ten`, then the file.
  const api = { notes: (f: string) => window.church.notes(f), saveNote, renameNote }
  async function done(from: string, to?: string, at = opened) {
    if (!to) return
    shut(at)
    const name = noteName(to)
    if (nfc(name) === nfc(arg) || !replaceArg('family', arg, noteName(from), name)) return
    carry = { arg: name, privText, care }
    await tick()
    refocus(opener, document.querySelector('.family-actions')) // the page drawn again under the new name
  }
  async function rename(e: SubmitEvent) {
    e.preventDefault()
    const r = rec, at = opened
    if (!r || busy) return
    busy = renaming = true; error = null
    try { const res = await renameGroup(api, pendingRenames, r, newName, `Sửa gia đình ${linkTo(r.name)}`, cpNames); error = res.error ?? null; done(r.rel, res.to, at) }
    finally { busy = renaming = false }
  }
  async function retry(from: string, to: string) {
    busy = renaming = true; error = null
    try { if (!await moveGroupFile(api, pendingRenames, rec ? rec.rel : from, from, to)) done(from, to) }
    finally { busy = renaming = false }
  }
</script>

{#snippet actions()}
  {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
  <div class="form-actions"><button class="primary" type="submit" disabled={busy || broken}>Lưu</button><button type="button" onclick={close}>Huỷ</button></div>
{/snippet}

{#if !rec}
  <p>{fams.loading ? 'Đang đọc…' : 'Không tìm thấy gia đình này. Có thể ghi chú đã được đổi tên hoặc xoá bên ngoài ứng dụng.'}</p>
{:else if rec.error || !f}
  <section class="family" aria-label={rec.name}>
    <h3 class="family-title">{rec.name}</h3>
    <!-- A broken note is read-only (T-117, T-119): no form, no save button. -->
    <div role="alert" class="alert">Ghi chú có lỗi, hãy sửa trong Obsidian. Ứng dụng không ghi vào ghi chú này.</div>
  </section>
{:else}
  <section class="family" aria-label={f.name}>
    <h3 class="family-title">{f.name}</h3>
    <p class="family-chiphai">{#if f.chiPhai}{`Chi phái: ${f.chiPhai}${cpHasNote ? '' : ' (Chi phái chưa có ghi chú)'}`}{:else}Chưa có Chi phái{/if}</p>
    <p class="family-address">{`Địa chỉ: ${f.address || 'chưa có'}`}</p>

    {#if mode === ''}
      <div class="family-actions" bind:this={actionsEl}>
        <button onclick={e => open(e, 'add')} disabled={renaming}>Thêm thành viên</button>
        <button onclick={e => open(e, 'move')} disabled={renaming}>Đổi Chi phái</button>
        <button onclick={e => open(e, 'edit')} disabled={renaming}>Sửa</button>
        <button onclick={e => open(e, 'rename')} disabled={renaming || flagOpen}>Đổi tên</button>
      </div>
      {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
    {/if}
    {#if pend && !error}
      <div role="alert" class="alert">{pend.error.text}</div>
      {#if pend.error.retry}<div class="form-actions"><button onclick={() => { const p = pend; if (p) leaveAsk.closing(() => retry(p.from, p.to), typed) }} disabled={busy}>Thử lại</button></div>{/if}
    {/if}
    {#if broken}<div role="alert" class="alert">{UNREADABLE_NOW.text}</div>{/if}
    {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}

    <!-- svelte-ignore a11y_no_static_element_interactions (Escape bubbles up from the boxes inside the forms) -->
    <div class="family-mode" onkeydown={e => { if (e.key === 'Escape' && mode) { e.preventDefault(); close() } }}>
      {#if mode === 'add'}
        <form class="family-form" aria-label="Thêm thành viên" onsubmit={add}>
          <label class="span-2"><span>Người</span><input bind:value={who} list="family-people" use:focus placeholder="Gõ tên rồi chọn trong danh sách" /></label>
          <datalist id="family-people">{#each people.list.filter(r => !r.error) as r (r.rel)}<option value={r.name}></option>{/each}</datalist>
          <label><span>Vai trò</span><select bind:value={role}>{#each roles as x (x)}<option value={x}>{x}</option>{/each}</select></label>
          <label><span>Từ ngày</span><input bind:value={date} placeholder={`Để trống là tháng này (${month})`} /></label>
          {@render actions()}
        </form>
      {:else if mode === 'leave'}
        <form class="family-form" aria-label="Rời gia đình" onsubmit={leave}>
          <p>{who} rời gia đình này. Tên vẫn được giữ trong Thành viên cũ.</p>
          <label><span>Đến ngày</span><input bind:value={date} use:focus placeholder={`Để trống là tháng này (${month})`} /></label>
          {@render actions()}
        </form>
      {:else if mode === 'move'}
        <form class="family-form" aria-label="Đổi Chi phái" onsubmit={move}>
          <label class="span-2"><span>Chi phái mới</span>
            <select bind:value={cp} use:focus>
              <option value="" disabled>Chọn Chi phái</option>
              {#each cpNames.filter(n => n !== f.chiPhai) as n (n)}<option value={n}>{n}</option>{/each}
            </select>
          </label>
          <label><span>Từ ngày</span><input bind:value={date} placeholder={`Để trống là tháng này (${month})`} /></label>
          {@render actions()}
        </form>
      {:else if mode === 'rename'}
        <form class="family-form" aria-label="Đổi tên gia đình" onsubmit={rename}>
          <label class="span-2"><span>Tên mới</span><input bind:value={newName} use:focus /></label>
          <p class="muted">Mọi liên kết đến gia đình này và ghi chú riêng sẽ theo tên mới.</p>
          {@render actions()}
        </form>
      {:else if mode === 'edit'}
        <section class="family-edit" aria-label="Sửa gia đình">
          <FamilyForm data={rec.data} body={rec.body} busy={busy || broken} {error} onSave={(d, b) => write(d, b, `Sửa gia đình ${linkTo(rec.name)}`)} onCancel={close} onDirty={d => (formDirty = d)} />
        </section>
      {/if}
    </div>

    <table class="family-members data-table">
      <thead><tr><th scope="col">Họ tên</th><th scope="col">Vai trò</th><th scope="col">Tuổi</th><th scope="col">Lớp</th><th scope="col">Trạng thái</th><th scope="col"></th></tr></thead>
      <tbody>
        {#each f.members as m, i (`${m.person}|${i}`)}
          {@const x = row(m)}
          <tr>
            <td><PersonName name={m.person} /></td>
            <td>{m.role}</td>
            <td>{x.age ?? ''}</td>
            <td>{x.grade}</td>
            <td>{x.status}</td>
            <td><button aria-label={`Rời gia đình: ${m.person}`} disabled={busy || (mode === 'edit' && formDirty)} onclick={e => open(e, 'leave', m.person)}>Rời gia đình</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
    {#if unbelievers.length}<p class="family-unbelievers">{'Chưa tin Chúa: '}{#each unbelievers as n, i (`${n}|${i}`)}{i ? ', ' : ''}<PersonName name={n} />{/each}</p>{/if}

    <!-- Thăm viếng (plan 6 decision 8): the flag, and visits to the family or a current member, newest first. -->
    <section class="family-care" aria-label="Cần thăm"><h4>Cần thăm</h4><CareFlag {rec} off={broken || renaming} bind:open={flagOpen} bind:draft={care} onSaved={ownSave} /></section>
    <section class="family-visits" aria-label="Các lần thăm">
      <h4>Các lần thăm</h4>
      <div class="form-actions"><button onclick={() => go('care', f.name)}>Ghi lần thăm</button></div>
      <VisitList names={[f.name, ...f.members.map(m => m.person)]} />
    </section>
    <section class="family-past" aria-label="Thành viên cũ">
      <h4>Thành viên cũ</h4>
      {#if f.past.length}
        <ul>{#each f.past as m, i (`${m.person}|${i}`)}<li><PersonName name={m.person} />{` · ${m.role}${m.since ? ` · từ ${m.since}` : ''} · đến ${m.until}`}</li>{/each}</ul>
      {:else}<p class="muted">Chưa có ai rời gia đình này.</p>{/if}
    </section>

    <section class="family-notes"><h4>Ghi chú chung</h4>{#if rec.body.trim()}<p class="family-body">{rec.body}</p>{:else}<p class="muted">Chưa có ghi chú.</p>{/if}</section>
    <PrivateNote rel={rec.rel} onDirty={d => (privDirty = d)} bind:text={privText} />
  </section>
{/if}
<LeaveAsk {dirty} bind:this={leaveAsk} />
<button onclick={() => go('families')}>Xem tất cả gia đình</button>
