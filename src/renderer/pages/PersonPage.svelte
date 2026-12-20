<script module lang="ts">
  import type { CareDraft } from '../components/CareFlag.svelte'
  // Typed private text carried to the page drawn again after a rename (Page.svelte redraws on a new arg; T-83 finding 3).
  let carry: { arg: string; privText: string | null; care: CareDraft | null } | null = null
</script>

<script lang="ts">
  // One person (plan 3 Task 6): details, timeline, Sửa, Đổi trạng thái, Thêm mốc, Tin Chúa, private note, backlinks.
  // Every save sends the mtimeMs of the copy on screen (T-77); typed text stays on a refusal, and leaving asks first.
  import { tick, untrack } from 'svelte'
  import { useNotes, heldNote, saveNote, saveMany, renameNote, pendingRenames, pendingRoster } from '../data.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { deacons } from '../deacons.svelte'
  import { holdLeave, replaceArg, go } from '../nav.svelte'
  import { refocus } from '../refocus'
  import { moveGroupFile } from '../rename-group'
  import { rosterName } from '../roster-lists'
  import { renamePlan, saveRename, badRosterName, ROSTER_DIR, ROSTER_PERSON_NAME, type RenamePlan } from '../roster-rename'
  import PersonForm from '../components/PersonForm.svelte'
  import Ask from '../components/Ask.svelte'
  import PersonName from '../components/PersonName.svelte'
  import Timeline from '../components/Timeline.svelte'
  import PrivateNote from '../components/PrivateNote.svelte'
  import CareFlag from '../components/CareFlag.svelte'
  import VisitList from '../components/VisitList.svelte'
  import { parsePerson, ageAndGrade, timeline, setStatus, believe, personFileName, personNameError, MILESTONES } from '../../core/people'
  import { GROUPS, GROUP_LABEL, LISTS, readStatusLists } from '../../core/lists'
  import { arr, str, linkName, type NoteRec } from '../../core/records'
  import { parsePartialDate, realDate } from '../../core/dates'
  import { parseFamily, familiesOf } from '../../core/families'
  import { nfc, noteName } from '../../core/links'
  import { parseMinistry, personSuggestions, currentMinistries, joinMinistry, type Ministry } from '../../core/ministries'
  import { linkTo } from '../../core/records'
  import { fileUrl } from '../../shared/file-url'
  import { badDate, plainError, plainManyError, manyLeft, changed, PERSON_NAME, UNREADABLE_NOW, type Plain } from '../../shared/errors'

  let { arg: shownArg = '' }: { arg?: string } = $props()
  // Page.svelte draws the page again for another arg, so it never changes here; read once, a save that ends after the pastor left does not see the next page's.
  const arg = untrack(() => shownArg)

  const notes = useNotes('Người')
  const lists = useNotes('Danh sách')
  const status = $derived(readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel)))
  let flagOpen = $state(false)
  const held = heldNote(() => notes.list.find(r => nfc(r.name) === nfc(arg)), () => !!mode || flagOpen)
  const rec = $derived(held.rec)
  const broken = $derived(held.broken && !busy) // a rename of ours moves the file for a moment too
  const p = $derived(rec ? parsePerson(rec, status) : null)
  const ag = $derived(p ? ageAndGrade(p, clock.today) : null)
  // Families (docs/plans/plan-4.md decision 8): the family files point to their members; the person file holds no family.
  const fams = useNotes('Gia đình')
  const famOf = $derived(rec && !rec.error ? familiesOf(rec.name, fams.list.filter(r => !r.error).map(parseFamily)) : { current: [], past: [] })
  const current = $derived([...famOf.current].sort((a, b) => a.name.localeCompare(b.name, 'vi')))
  // Ban ngành (plan 5 decision 8): current memberships from the person's ban_nganh, and the age and gender (decision 23) suggestions.
  const bans = useNotes('Ban ngành')
  const minis = $derived(bans.list.map(parseMinistry))
  const kindOf = (name: string) => minis.find(m => m.name === name)
  const curMin = $derived(rec && !rec.error ? currentMinistries(rec.data) : [])
  // One rule with the ministry page (gop-y-1 decision 10): age part, then gender part.
  const suggAll = $derived(p ? personSuggestions(p, minis, clock.today) : [])
  const sugg = $derived(suggAll.filter(m => m.kind === 'tuoi'))
  const suggG = $derived(suggAll.filter(m => m.kind === 'gioi_tinh'))
  async function addTo(m: Ministry) {
    if (!rec) return
    const mo = isoToday.slice(0, 7)
    await write(joinMinistry(rec.data, m.name, '', mo), rec.body, `Thêm ${linkTo(rec.name)} vào ${linkTo(m.name)}`)
  }
  // Deacon line (plan 5 decision 17): current deacon with the term's name, else a small note for a former one.
  const dc = $derived(deacons())
  const isDeacon = $derived(!!rec && dc.current.has(nfc(rec.name)))
  const wasDeacon = $derived(!!rec && !isDeacon && dc.former.has(nfc(rec.name)))
  const initials = $derived((p?.name ?? arg).split(/\s+/).filter(Boolean).slice(-2).map(w => w[0]).join('').toUpperCase())
  // The photo (docs/plans/plan-8.md decision 5): `anh` from the media folder; the initials when there is none, when the
  // media folder is outside the church folder, or when the picture does not load (once, no retry).
  let mediaOk = $state(false)
  window.church.mediaDir().then(d => { mediaOk = d !== null }, () => {})
  const anh = $derived(rec && !rec.error ? str(rec.data, 'anh').trim() : '')
  let failed = $state('')
  const photo = $derived(mediaOk && anh && failed !== anh ? fileUrl('media', anh) : null)

  const isoToday = $derived(isoDay(clock.today))

  type Mode = '' | 'edit' | 'status' | 'moc' | 'believe'
  let mode = $state<Mode>('')
  let error = $state<Plain | null>(null)
  let busy = $state(false)
  // A rename draws the page again under the new name, which drops any form: none opens while one runs (T-281).
  let renaming = $state(false)
  // The copy Sửa's form text came from: an outside edit after the form opened is refused, never written over (T-136, as T-132).
  let base: number | null = null
  let opener: HTMLElement | null = null, actionsEl = $state<HTMLElement | null>(null)
  let opened = 0 // forms opened so far: a save that ends late closes only its own form, never one opened after it (T-279)
  const open = (e: MouseEvent, m: Mode) => { opened++; opener = e.currentTarget as HTMLElement; newStatus = since = mLoai = mNgay = mTu = mDen = mNoi = mBoi = ''; bDate = isoToday; mode = m; error = null; askTag = false; tag = ''; base = rec?.mtimeMs ?? null }

  // Cần thăm on the same page saved this note: not an outside edit, unless one came before it.
  const ownSave = (before: number) => { if (base === before) base = rec?.mtimeMs ?? null }

  // Unsaved typed text: Quay lại, Alt+← and the rail ask before dropping it (T-71 finding 3).
  let formDirty = $state(false)
  let privDirty = $state(false)
  const carried = carry && nfc(carry.arg) === nfc(arg) ? carry : null
  carry = null
  let privText = $state<string | null>(carried?.privText ?? null)
  let care = $state<CareDraft | null>(carried?.care ?? null) // an open Cần thăm form is carried too (T-283)
  // A name change whose file rename is not finished: its sentence and Thử lại stay until it is done (T-83 findings 1, 2).
  const pend = $derived(rec ? pendingRenames[nfc(rec.rel)] : undefined)
  // A new name that stopped part way in the roster (T-462): its sentence and Thử lại stay until it is done.
  const half = $derived(rec ? pendingRoster[nfc(rec.rel)] : undefined)
  const typed = $derived(mode === 'edit' ? formDirty : mode === 'status' ? !!(newStatus || since.trim())
    : mode === 'moc' ? [mLoai, mNgay, mTu, mDen, mNoi, mBoi].some(x => x.trim()) : mode === 'believe' && bDate !== isoToday)
  const dirty = $derived(typed || privDirty)
  let asking = $state<(() => void) | null>(null)
  let askClose = $state(false) // the question is for Huỷ or Escape in a form, not for leaving the page
  $effect(() => holdLeave(() => dirty, proceed => { askClose = false; asking = proceed }))
  // Huỷ and Escape in Sửa ask first when text was typed, as Quay lại does (T-84 findings 3, 4).
  async function closeEdit(at = opened) { if (at !== opened) return; mode = ''; formDirty = false; error = null; await tick(); refocus(opener, actionsEl) }
  const cancelEdit = () => { if (typed) { askClose = true; asking = closeEdit } else closeEdit() }
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelEdit() } }
  const stay = () => { asking = null }
  const drop = () => { const go = asking; asking = null; mode = ''; formDirty = false; if (!askClose) privDirty = false; go?.() } // Huỷ in Sửa keeps the private note's text on screen
  const focus = (el: HTMLElement) => el.focus()
  // Sửa puts the keyboard in its first field, as Thêm người does, so Escape closes it at once (T-99 finding 4).
  const focusFirst = (el: HTMLElement) => { el.querySelector('input')?.focus() }

  async function write(data: Record<string, unknown>, body: string, logText: string): Promise<boolean> {
    if (!rec) return false
    busy = true; error = null
    // Đổi trạng thái, Thêm mốc and Tin Chúa build from the copy on screen at Lưu, so they send its mtimeMs.
    try { await saveNote(rec.rel, data, body, logText, mode === 'edit' ? base : rec.mtimeMs); base = rec?.mtimeMs ?? null; return true } // own write: a Lưu after a stopped rename is not refused
    catch (e) { error = plainError(e, mode === 'edit' ? 'edit' : 'note'); if (changed(e)) base = rec?.mtimeMs ?? null; return false } // only after the outside-edit warning does the next Lưu save over the copy now read
    finally { busy = false }
  }

  // Sửa. A new name renames the file too (docs/plans/plan-3.md decision 8): save first, then rename; every [[link]] and the private note follow.
  let askTag = $state(false)
  let tag = $state('')
  async function saveEdit(data: Record<string, unknown>, body: string) {
    const r = rec, at = opened
    if (!r) return
    const name = str(data, 'ho_ten')
    if (!name) { error = { text: 'Hãy gõ họ tên.', retry: false }; return }
    const t = tag.normalize('NFC').trim()
    if (/[/\\]/.test(name + t)) { error = { text: 'Họ tên và chữ phân biệt không được có dấu / hoặc \\. Hãy sửa rồi bấm Lưu lại.', retry: false }; return }
    const ten = rosterName({ data, name: r.name })
    if (half && ten !== half.ten) { error = { text: `Lịch phục vụ đang đổi dở sang tên "${half.ten}". Hãy bấm Thử lại để làm nốt, rồi mới sửa tên lần nữa.`, retry: false }; return }
    let file = r.name
    if (half && nfc(name) === nfc(str(half.names, 'ho_ten'))) file = half.file
    else if (nfc(name) !== nfc(str(r.data, 'ho_ten')) || askTag || pend) {
      // Characters a file name or a [[link]] cannot hold: refused before anything is saved, so no rename stops part-way.
      const bad = personNameError(name) ?? (askTag && t ? personNameError(`${name} (${t})`) : null)
      if (bad) { error = PERSON_NAME[bad]; return }
      const taken = new Set(notes.list.filter(x => x.rel !== r.rel).map(x => x.name))
      if (askTag) {
        if (!t) { error = { text: 'Hãy gõ một chữ ngắn để phân biệt, ví dụ tên chi phái hoặc nơi ở.', retry: false }; return }
        file = personFileName(`${name} (${t})`, 'unknown', taken) ?? ''
      } else {
        const birth = parsePartialDate(str(data, 'ngay_sinh'))
        file = personFileName(name, typeof birth === 'object' && 'error' in birth ? 'unknown' : birth, taken) ?? ''
      }
      if (!file) {
        error = { text: askTag ? `Đã có “${name} (${t})”. Hãy chọn chữ khác.` : `Đã có người tên “${name}”. Hãy thêm một chữ ngắn để phân biệt.`, retry: false }
        askTag = true
        return
      }
    }
    if (ten === rosterName(r)) return save(r, data, body, file, at, null)
    // The roster uses another name for this person from now on: count what follows and ask before anything is written (T-462).
    busy = true; error = null
    let plan: RenamePlan | null
    try {
      const [roster, people] = await Promise.all([window.church.notes(ROSTER_DIR), window.church.notes('Người')])
      plan = renamePlan(roster, people, r, ten, file)
    } catch (e) { error = plainError(e, 'note'); return }
    finally { busy = false }
    if (at !== opened) return
    if (plan && badRosterName(ten)) { error = ROSTER_PERSON_NAME; return }
    if (!plan || half) return save(r, data, body, file, at, half || plan ? { plan, ten } : null) // a Thử lại was answered the first time
    follow = { plan, go: () => save(r, data, body, file, at, { plan, ten }) }
  }
  let follow = $state<{ plan: RenamePlan; go: () => Promise<void> } | null>(null)
  const followYes = () => { const f = follow; follow = null; f?.go() }

  /** The save itself: the person (with the roster files that follow a new name, `roster`), then the file rename. */
  async function save(r: NoteRec, data: Record<string, unknown>, body: string, file: string, at: number, roster: { plan: RenamePlan | null; ten: string } | null) {
    renaming = file !== r.name
    if (!(roster ? await writeBoth(r, data, body, file, roster) : await write(data, body, `Sửa người ${r.name}`))) { renaming = false; return }
    if (file !== r.name) { await rename(r.rel, `Người/${file}.md`, at); return }
    if (pend && nfc(pend.from) === nfc(r.rel)) delete pendingRenames[nfc(r.rel)] // the name went back to the file's name
    closeEdit(at)
  }

  async function writeBoth(r: NoteRec, data: Record<string, unknown>, body: string, file: string, { plan, ten }: { plan: RenamePlan | null; ten: string }): Promise<boolean> {
    const key = nfc(r.rel), was = half, copied = was?.copied ?? {}, total = (plan?.items.length ?? 0) + 1
    busy = true; error = null
    try {
      await saveRename({ trashRoster: window.church.trashRoster, saveMany }, plan,
        { rel: r.rel, data, body, mtimeMs: mode === 'edit' ? base : r.mtimeMs }, `Sửa người ${r.name}, đổi tên trong lịch phục vụ`, copied)
      delete pendingRoster[key]
      base = rec?.mtimeMs ?? null
      return true
    } catch (e) {
      const left = manyLeft(e), mine = left.length > 0 && nfc(left[0]) === key
      if (was || (left.length && left.length < total)) {
        // Some files have the new name already: never say nothing changed. The person is the last one written, so it is left too.
        const p = left.length ? plainManyError(e, Math.max(total, left.length + 1)) : plainError(e, 'roster')
        const text = left.length ? p.text : `Đã lưu một phần. Phần còn lại chưa được lưu: ${p.text}`
        pendingRoster[key] = { ten, names: { ho_ten: data.ho_ten, ...('ten_goi' in data ? { ten_goi: data.ten_goi } : {}) }, file, copied,
          error: { text: `${text} Cho tới khi làm xong, hồ sơ vẫn mang tên cũ.`, retry: true } }
      } else error = mine && changed(e) ? plainError(new Error('cm:note_changed'), mode === 'edit' ? 'edit' : 'note') : left.length ? plainManyError(e, total, 'Lưu') : plainError(e, 'roster')
      if (mine && changed(e)) base = rec?.mtimeMs ?? null
      return false
    } finally { busy = false }
  }
  // Thử lại for the roster: from Sửa it saves what the form holds (its other boxes too), else only the name.
  const retryRoster = () => {
    const form = document.querySelector<HTMLFormElement>('.person-fields')
    if (mode === 'edit' && form) form.requestSubmit()
    else if (rec && half) saveEdit({ ...rec.data, ...$state.snapshot(half.names) }, rec.body)
  }

  // The file rename, from Lưu or Thử lại. Main moves the file, fixes every [[link]] and moves the private note; run again, it finishes.
  // The same move as a family or Chi phái (rename-group.ts, T-268); ho_ten is saved either way, so the sentence says `Họ tên`.
  async function rename(from: string, to: string, at = opened) {
    busy = renaming = true; error = null
    const err = await moveGroupFile({ renameNote }, pendingRenames, rec ? rec.rel : from, from, to, 'Họ tên').finally(() => { busy = renaming = false })
    if (err) return // the form stays open; Lưu or Thử lại tries again
    closeEdit(at)
    const name = noteName(to)
    if (nfc(name) === nfc(arg) || !replaceArg('person', arg, noteName(from), name)) return
    carry = { arg: name, privText: privDirty ? privText : null, care }
    await tick()
    refocus(opener, document.querySelector('.person-actions')) // the page drawn again under the new name
  }
  // Thử lại draws the page again: typed text in an open form asks first (T-282 finding 1). Sửa waits while Cần thăm is open.
  const retry = () => { const p = pend; if (!p) return; const go = () => rename(p.from, p.to); if (typed) { askClose = true; asking = go } else go() }

  // Đổi trạng thái: the old entry gets an end date, nothing is deleted.
  let newStatus = $state('')
  let since = $state('')
  async function changeStatus(e: SubmitEvent) {
    e.preventDefault()
    if (!rec) return
    if (!newStatus) { error = { text: 'Hãy chọn một trạng thái.', retry: false }; return }
    if (since.trim() && !realDate(since.trim())) { error = badDate(); return }
    const at = opened
    if (await write(setStatus(rec.data, newStatus, since, new Date()), rec.body, `Đổi trạng thái ${rec.name}: ${newStatus}`)) closeEdit(at)
  }

  // Thêm mốc. Kỷ luật has only from/to dates; its reason goes in the private note.
  let mLoai = $state('')
  let mNgay = $state('')
  let mTu = $state('')
  let mDen = $state('')
  let mNoi = $state('')
  let mBoi = $state('')
  async function addMilestone(e: SubmitEvent) {
    e.preventDefault()
    if (!rec) return
    const loai = mLoai.normalize('NFC').trim()
    if (!loai) { error = { text: 'Hãy chọn hoặc gõ loại mốc.', retry: false }; return }
    const discipline = loai === 'Kỷ luật'
    const dates = discipline ? [mTu, mDen] : [mNgay]
    if (dates.some(d => d.trim() && !realDate(d.trim()))) { error = badDate('2026-11-28'); return }
    const m: Record<string, string> = { loai }
    const put = (k: string, v: string) => { if (v.trim()) m[k] = v.normalize('NFC').trim() }
    if (discipline) { put('tu', mTu); put('den', mDen) } else { put('ngay', mNgay); put('noi', mNoi); put('boi', mBoi) }
    const at = opened
    if (await write({ ...rec.data, moc: [...arr(rec.data, 'moc'), m] }, rec.body, `Thêm mốc ${loai}: ${rec.name}`)) closeEdit(at)
  }

  // Tin Chúa: only offered for a Thân hữu; core refuses anyone else too.
  let bDate = $state('')
  async function doBelieve(e: SubmitEvent) {
    e.preventDefault()
    if (!rec) return
    if (!realDate(bDate.trim())) { error = { text: 'Hãy chọn ngày tin Chúa.', retry: false }; return }
    const next = believe(rec.data, bDate, new Date())
    if (next === rec.data) { error = { text: 'Không có gì thay đổi: người này đã có mốc Tin Chúa hoặc không còn là Thân hữu.', retry: false }; return }
    const at = opened
    if (await write(next, rec.body, `Tin Chúa: ${rec.name}`)) closeEdit(at)
  }

  // Liên kết đến đây: every note that links to this person; read again whenever the people list changes.
  let links = $state<string[]>([])
  $effect(() => {
    const r = rec
    if (!r) return
    void notes.list; void fams.list
    window.church.backlinks(r.name).then(l => { links = l.filter(x => x !== r.rel) }, () => { links = [] })
  })

  const t = (x: unknown) => (x == null || typeof x === 'object' ? '' : String(x).trim())
  const phones = $derived(rec ? arr<unknown>(rec.data, 'dien_thoai').map(x => (x && typeof x === 'object' ? x as Record<string, unknown> : {})).map(x => (t(x.nhan) ? `${t(x.nhan)}: ${t(x.so)}` : t(x.so))).filter(Boolean) : [])
  const days = $derived(rec ? arr<unknown>(rec.data, 'ngay_rieng').map(x => (x && typeof x === 'object' ? x as Record<string, unknown> : {})).map(x => `${t(x.ten)}${t(x.ngay) ? `: ${t(x.ngay)}` : ''}`).filter(Boolean) : [])
  // A broken family note cannot be read, but its raw text still links here: name it instead of saying "no family".
  const brokenFams = $derived(fams.list.filter(r => r.error && links.some(l => nfc(l) === nfc(r.rel))))
  const pastRows = $derived(rec ? famOf.past.flatMap(f => f.past.filter(m => m.person === nfc(rec.name)).map(m => ({ f: f.name, text: ` · ${m.role}${m.since ? ` · từ ${m.since}` : ''} · đến ${m.until}` }))) : [])
  const link = (k: string) => (rec ? linkName(rec.data[k]) : null)
  // Tin Chúa is offered once: not when the milestone is already there (T-83 finding 8).
  const believed = $derived(rec ? arr<unknown>(rec.data, 'moc').some(m => !!m && typeof m === 'object' && nfc(String((m as Record<string, unknown>).loai ?? '')).trim() === 'Tin Chúa') : false)
</script>


<!-- A new name that stopped part way in the roster files (T-462): in Sửa it stands next to Lưu, as the form's own errors do. -->
{#snippet halfDone()}
  {#if half}
    <div class="half-done wide">
      <div role="alert" class="alert">{half.error.text}</div>
      <button type="button" onclick={retryRoster} disabled={busy || broken || (!!mode && mode !== 'edit')}>Thử lại</button>
    </div>
  {/if}
{/snippet}

{#snippet rows(items: [string, string | string[]][])}
  <dl class="person-facts">
    {#each items.filter(([, v]) => (Array.isArray(v) ? v.length : v)) as [label, v] (label)}
      <dt>{label}</dt><dd>{#if Array.isArray(v)}{#each v as x, i (i)}<div>{x}</div>{/each}{:else}{v}{/if}</dd>
    {/each}
  </dl>
{/snippet}

{#if !rec}
  <p>{notes.loading ? 'Đang đọc…' : 'Không tìm thấy người này. Có thể ghi chú đã được đổi tên hoặc xoá bên ngoài ứng dụng.'}</p>
{:else if rec.error}
  <section class="person" aria-label={rec.name}>
    <h3>{rec.name}</h3>
    <div role="alert" class="alert">Ghi chú này có lỗi, hãy sửa trong Obsidian</div>
    <PrivateNote rel={rec.rel} onDirty={d => (privDirty = d)} bind:text={privText} />
  </section>
{:else if p}
  <section class="person" aria-label={p.name}>
    <header class="person-head">
      {#if photo}<img class="person-initials person-photo" src={photo} alt="" onerror={() => (failed = anh)} />{:else}<div class="person-initials" aria-hidden="true">{initials}</div>{/if}
      <div>
        <h3>{p.prefix ? `${p.prefix} ` : ''}{p.name}</h3>
        <p class="person-sub">
          <!-- Spaces at the edge of a block are dropped by Svelte, so they are written as text (T-84 finding 1). -->
          {#if ag?.grade}{`${ag.grade} · `}{/if}{#if ag?.age !== null && ag?.age !== undefined}{`${ag.age} tuổi · `}{/if}<span class="person-status">{p.status ?? 'Chưa có trạng thái'}</span>{#if p.statusSince}{` từ ${p.statusSince}`}{/if}
        </p>
        {#if isDeacon}<p class="person-deacon">Chấp sự ({dc.term?.name})</p>{:else if wasDeacon}<p class="person-deacon-former"><small>Từng là Chấp sự</small></p>{/if}
      </div>
    </header>

    {#if mode === ''}
      <div class="person-actions" bind:this={actionsEl}>
        <button onclick={e => open(e, 'edit')} disabled={renaming || flagOpen}>Sửa</button>
        <button onclick={e => open(e, 'status')} disabled={renaming}>Đổi trạng thái</button>
        <button onclick={e => open(e, 'moc')} disabled={renaming}>Thêm mốc</button>
        {#if p.status === 'Thân hữu' && !believed}<button class="primary" onclick={e => open(e, 'believe')} disabled={renaming}>Tin Chúa</button>{/if}
      </div>
    {/if}
    <!-- In Sửa the form shows its own error next to Lưu (T-138); a stopped rename's sentence stays here. -->
    {#if (mode === 'edit' ? null : error) ?? pend?.error}<div role="alert" class="alert">{((mode === 'edit' ? null : error) ?? pend?.error)!.text}</div>{/if}
    {#if mode !== 'edit'}{@render halfDone()}{/if}
    {#if pend?.error.retry && !error}<div class="form-actions"><button onclick={retry} disabled={busy}>Thử lại</button></div>{/if}
    {#if broken && mode !== 'edit'}<div role="alert" class="alert">{UNREADABLE_NOW.text}</div>{/if}
    {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}

    {#if mode === 'edit'}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
      <section class="people-add" aria-label="Sửa thông tin" use:focusFirst onkeydown={escape}>
        <PersonForm data={rec.data} body={rec.body} busy={busy || broken} family={current[0]} onSave={saveEdit} onCancel={cancelEdit} onDirty={d => (formDirty = d)} {error}>
          {#if askTag}
            <label class="wide">
              <span>Chữ ngắn để phân biệt</span>
              <input bind:value={tag} use:focus placeholder="Ví dụ: Q7, chi phái Bình Thạnh" />
            </label>
          {/if}
          {@render halfDone()}
          {#if broken}<div role="alert" class="alert wide">{UNREADABLE_NOW.text}</div>{/if}
        </PersonForm>
      </section>
    {:else if mode === 'status'}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
      <form class="person-form people-add" onkeydown={escape} onsubmit={changeStatus} aria-label="Đổi trạng thái">
        <label><span>Trạng thái mới</span>
          <select bind:value={newStatus} use:focus>
            <option value="">Chọn trạng thái</option>
            {#each GROUPS as g (g)}
              <optgroup label={GROUP_LABEL[g]}>
                {#each status.groups[g].filter(s => s !== p.status && !status.hidden.includes(s)) as s (s)}<option value={s}>{s}</option>{/each}
              </optgroup>
            {/each}
          </select>
        </label>
        <label><span>Từ ngày</span><input bind:value={since} placeholder="Để trống là tháng này" /></label>
        <div class="form-actions"><button class="primary" type="submit" disabled={busy || broken}>Lưu</button><button type="button" onclick={cancelEdit}>Huỷ</button></div>
      </form>
    {:else if mode === 'moc'}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
      <form class="person-form people-add" onkeydown={escape} onsubmit={addMilestone} aria-label="Thêm mốc">
        <label><span>Loại mốc</span><input bind:value={mLoai} list="person-milestones" use:focus placeholder="Chọn hoặc gõ" /></label>
        <datalist id="person-milestones">{#each MILESTONES as m (m)}<option value={m}></option>{/each}</datalist>
        {#if mLoai.trim() === 'Kỷ luật'}
          <label><span>Từ ngày</span><input bind:value={mTu} /></label>
          <label><span>Đến ngày</span><input bind:value={mDen} placeholder="Để trống nếu chưa hết" /></label>
          <p class="wide muted">Lý do kỷ luật không ghi ở đây. Hãy ghi trong Ghi chú riêng bên dưới (chỉ lưu trong Hub).</p>
        {:else}
          <label><span>Ngày</span><input bind:value={mNgay} placeholder="Năm, năm-tháng hoặc năm-tháng-ngày" /></label>
          <label><span>Nơi</span><input bind:value={mNoi} /></label>
          <label><span>Bởi</span><input bind:value={mBoi} /></label>
        {/if}
        <div class="form-actions"><button class="primary" type="submit" disabled={busy || broken}>Lưu</button><button type="button" onclick={cancelEdit}>Huỷ</button></div>
      </form>
    {:else if mode === 'believe'}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
      <form class="person-form people-add" onkeydown={escape} onsubmit={doBelieve} aria-label="Tin Chúa">
        <label><span>Ngày tin Chúa</span><input type="date" bind:value={bDate} use:focus /></label>
        <p class="wide muted">Trạng thái sẽ thành Tân tín hữu{#if p.responsible}, và {p.responsible} (người phụ trách) sẽ là người chăm sóc{/if}.</p>
        <div class="form-actions"><button class="primary" type="submit" disabled={busy || broken}>Lưu</button><button type="button" onclick={cancelEdit}>Huỷ</button></div>
      </form>
    {/if}

    <!-- Look only: cards in reading order, most used first; every fact is a label over its value. -->
    <div class="person-sections">
      <section><h4>Cơ bản</h4>{@render rows([['Tên gọi', p.nickname], ['Giới tính', p.gender], ['Ngày sinh', str(rec.data, 'ngay_sinh')], ['Ngày đáng nhớ khác', days]])}</section>
      <section>
        <h4>Hội Thánh</h4>
        <dl class="person-facts">
          {#if str(rec.data, 'chuc_vu')}<dt>Chức vụ</dt><dd>{str(rec.data, 'chuc_vu')}</dd>{/if}
          {#if link('nguoi_phu_trach')}<dt>Người phụ trách</dt><dd><PersonName name={link('nguoi_phu_trach')!} /></dd>{/if}
          {#if link('nguoi_cham_soc')}<dt>Người chăm sóc</dt><dd><PersonName name={link('nguoi_cham_soc')!} /></dd>{/if}
          {#if str(rec.data, 'cach_gap')}<dt>Cách gặp</dt><dd>{str(rec.data, 'cach_gap')}</dd>{/if}
        </dl>
      </section>
      <section class="person-ministries" aria-label="Ban ngành">
        <h4>Ban ngành</h4>
        {#if curMin.length}
          <ul>{#each curMin as c (c.ministry)}<li>{#if kindOf(c.ministry)}<button class="ministry-name" onclick={() => go('ministry', c.ministry)}>{c.ministry}</button>{:else}{c.ministry}<span class="muted">{' (chưa có ghi chú)'}</span>{/if}{` · ${c.role}${c.since ? ` · từ ${c.since}` : ''}`}</li>{/each}</ul>
        {:else}<p class="muted">Chưa ở ban nào.</p>{/if}
        {#if sugg.length}
          <p class="person-suggest">{`Gợi ý: ${sugg.map(m => m.name).join(', ')}`}</p>
          <div class="person-suggest-actions">
            {#if sugg.length === 1}<button onclick={() => addTo(sugg[0])} disabled={busy || broken}>Thêm vào ban</button>
            {:else}{#each sugg as m (m.rec.rel)}<button onclick={() => addTo(m)} disabled={busy || broken}>{`Thêm vào ${m.name}`}</button>{/each}{/if}
          </div>
        {/if}
        {#if suggG.length}
          <p class="person-suggest">{`Gợi ý: ${suggG.map(m => m.name).join(', ')}`}</p>
          <div class="person-suggest-actions">{#each suggG as m (m.rec.rel)}<button onclick={() => addTo(m)} disabled={busy || broken}>{`Thêm vào ${m.name}`}</button>{/each}</div>
        {/if}
      </section>
      <section><h4>Liên hệ</h4>{@render rows([['Điện thoại', phones], ['Email', arr<unknown>(rec.data, 'email').map(t).filter(Boolean)], ['Địa chỉ', current[0]?.address || str(rec.data, 'dia_chi')], ['Zalo', str(rec.data, 'zalo')], ['Facebook', str(rec.data, 'facebook')]])}</section>
      <section class="person-families" aria-label="Gia đình">
        <h4>Gia đình</h4>
        {#if current.length > 1}
          <p role="alert" class="alert">{`Đang ở ${current.length} gia đình: `}{#each current as f, i (f.rec.rel)}{i ? ', ' : ''}<button class="family-name" onclick={() => go('family', f.name)}>{f.name}</button>{/each}</p>
        {:else if current.length}
          <p><button class="family-name" onclick={() => go('family', current[0].name)}>{current[0].name}</button></p>
        {/if}
        {#each brokenFams as r (r.rel)}<p class="person-family-broken">{'Gia đình: ghi chú có lỗi '}<button class="family-name" onclick={() => go('family', r.name)}>{r.name}</button></p>{/each}
        {#if !current.length && !brokenFams.length}<p class="muted">Chưa có gia đình.</p>{/if}
      </section>
      <section><h4>Công việc</h4>{@render rows([['Công ty', str(rec.data, 'cong_ty')], ['Chức danh', str(rec.data, 'chuc_danh')], ['Phòng ban', str(rec.data, 'phong_ban')]])}</section>
      <section class="person-families-past" aria-label="Gia đình trước đây">
        <h4>Gia đình trước đây</h4>
        {#if pastRows.length}
          <ul>{#each pastRows as row, i (i)}<li><button class="family-name" onclick={() => go('family', row.f)}>{row.f}</button>{row.text}</li>{/each}</ul>
        {:else}<p class="muted">Chưa có.</p>{/if}
      </section>
      <!-- Thăm viếng (plan 6 decision 8): the flag, and visits to the person or a current family, newest first. -->
      <section class="person-care" aria-label="Cần thăm"><h4>Cần thăm</h4><CareFlag {rec} off={broken || renaming} bind:open={flagOpen} bind:draft={care} onSaved={ownSave} /></section>
      <section class="wide person-visits" aria-label="Các lần thăm">
        <h4>Các lần thăm</h4>
        <div class="form-actions"><button onclick={() => go('care', rec.name)}>Ghi lần thăm</button></div>
        <VisitList names={[rec.name, ...current.map(f => f.name)]} />
      </section>
      <section class="half person-timeline"><h4>Dòng thời gian</h4><Timeline items={timeline(p)} /></section>
      <section class="half"><h4>Ghi chú</h4>{#if rec.body.trim()}<p class="person-body">{rec.body}</p>{:else}<p class="muted">Chưa có ghi chú.</p>{/if}</section>
      <section class="half"><PrivateNote rel={rec.rel} onDirty={d => (privDirty = d)} bind:text={privText} /></section>
      <section class="wide">
        <h4>Liên kết đến đây</h4>
        {#if links.length}
          <ul class="person-links">{#each links as l (l)}<li>{#if l.normalize('NFC').startsWith('Người/')}<PersonName name={noteName(l)} />{:else}{noteName(l)}{/if}</li>{/each}</ul>
        {:else}<p class="muted">Chưa có ghi chú nào liên kết đến người này.</p>{/if}
      </section>
    </div>
  </section>
{/if}

{#if follow}
  <Ask title={follow.plan.title} text={follow.plan.text} safe="Chưa lưu" act={follow.plan.act} onSafe={() => (follow = null)} onAct={followYes} />
{/if}

{#if asking}
  <Ask title="Bỏ chữ chưa lưu?" text="Bạn đã gõ nhưng chưa bấm Lưu. {askClose ? mode !== 'edit' ? 'Nếu đóng ô này, chữ vừa gõ sẽ mất.' : 'Nếu đóng ô Sửa, chữ vừa gõ sẽ mất.' : 'Nếu rời trang này, chữ vừa gõ sẽ mất.'}"
    safe="Ở lại" act={askClose ? 'Bỏ chữ đã gõ' : 'Bỏ và rời đi'} onSafe={stay} onAct={drop} />
{/if}
