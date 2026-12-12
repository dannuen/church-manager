<script lang="ts">
  // One ministry (plan 5 Task 2, docs/plans/plan-5.md "Bridge and pages (plan 5)", decisions 4-10, 18): kind and range, Sửa độ tuổi,
  // the out-of-range alert with Chuyển, the member table with Đổi vai trò and Rời ban, Thêm người, notes (read only).
  // A gender ministry (decision 23) has Sửa giới tính and the wrong-gender alert (Rời ban only) instead.
  // Membership lives on the person (ban_nganh): every member action is one saveNote of that person's file, built from the
  // copy on screen at Lưu with its mtimeMs. Sửa độ tuổi is an edit form: it sends the mtimeMs from when it opened (decision 18).
  import { tick } from 'svelte'
  import { refocus } from '../refocus'
  import { clock, isoDay } from '../clock.svelte'
  import LeaveAsk from '../components/LeaveAsk.svelte'
  import Ask from '../components/Ask.svelte'
  import { useNotes, saveNote, saveMany } from '../data.svelte'
  import PersonName from '../components/PersonName.svelte'
  import { parseMinistry, membersOf, outOfRange, wrongGender, suggest, suggestedFor, joinOnce, earlyEnd, joinMinistry, leaveMinistry, moveMinistry, setRole, ROLES_AGE, ROLES_FUNCTIONAL, DEFAULT_ROLE, type Ministry } from '../../core/ministries'
  import { parsePerson, ageAndGrade, txt, type Person } from '../../core/people'
  import { LISTS, readStatusLists } from '../../core/lists'
  import { endsBefore } from '../../core/families'
  import { linkTo } from '../../core/records'
  import { realDate } from '../../core/dates'
  import { nfc } from '../../core/links'
  import { badDate, plainError, plainManyError, changed, EARLY_END, AGE_RANGE, MIN_AGE, NO_GENDER, GONE_FROM, type Plain } from '../../shared/errors'
  import { ageRange, minAge, GENDER_LABEL } from '../age-range'

  let { arg = '' }: { arg?: string } = $props()

  const bans = useNotes('Ban ngành'), people = useNotes('Người'), lists = useNotes('Danh sách')
  const status = $derived(readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel)))
  const persons = $derived(people.list.filter(r => !r.error).map(r => parsePerson(r, status)))
  const rec = $derived(bans.list.find(r => nfc(r.name) === nfc(arg)))
  const m = $derived(rec ? parseMinistry(rec) : null)
  const ministries = $derived(bans.list.filter(r => !r.error).map(parseMinistry))
  const today = $derived(clock.today)
  const ageOf = (p: Person) => ageAndGrade(p, today).age
  const members = $derived(m ? membersOf(m, persons).sort((a, b) => a.person.rec.name.localeCompare(b.person.rec.name, 'vi')) : [])
  const out = $derived(m ? outOfRange(m, persons, today) : [])
  const wrong = $derived(m ? wrongGender(m, persons) : [])
  const targets = (p: Person) => suggest(ageOf(p), ministries).filter(t => t.name !== m?.name)
  const roles = $derived([DEFAULT_ROLE, ...(m?.kind === 'chuc_nang' ? ROLES_FUNCTIONAL : ROLES_AGE)])
  const canSave = $derived(!!rec && !rec.error)

  const month = $derived(isoDay(today).slice(0, 7))

  type Mode = '' | 'range' | 'gender' | 'add' | 'role' | 'leave'
  let mode = $state<Mode>(''), who = $state(''), role = $state(DEFAULT_ROLE), date = $state(''), from = $state(''), to = $state('')
  let gender = $state<'' | 'nam' | 'nữ'>('')
  let choosing = $state('') // Chuyển with two or more fitting ministries: the person whose choice is open
  let error = $state<Plain | null>(null), busy = $state(false)
  let base: number | null = null // Sửa độ tuổi, Sửa giới tính: the copy the form opened on
  let opener: HTMLElement | null = null
  let actionsEl = $state<HTMLElement | null>(null), alertEl = $state<HTMLElement | null>(null)
  const focus = (el: HTMLElement) => el.focus()
  const first = (el: HTMLElement, i: number) => { if (i === 0) el.focus() } // the Chuyển sang … choice opens with focus in it
  // After Chuyển or its Huỷ: that person's Chuyển if still listed, else the next Chuyển in the alert, else Thêm người.
  async function focusMove(rel: string) {
    await tick()
    const again = alertEl?.querySelector<HTMLElement>(`[data-move="${CSS.escape(rel)}"]`) ?? alertEl?.querySelector<HTMLElement>('[data-move]')
    ;(again ?? actionsEl?.querySelector<HTMLElement>('button'))?.focus()
  }

  // Typed text in the open form: Huỷ, Escape, another form and leaving the page ask before dropping it.
  const boxes = () => JSON.stringify([who, role, date, from, to, gender])
  let start = $state('')
  const dirty = $derived(!!mode && boxes() !== start)
  let leaveAsk: LeaveAsk
  const cancel = () => leaveAsk.closing(close)
  function open(e: MouseEvent, md: Mode, name = '', cur = DEFAULT_ROLE) {
    const by = e.currentTarget as HTMLElement
    leaveAsk.closing(() => openNow(by, md, name, cur))
  }
  let opened = 0 // forms opened so far: a save that ends late closes only its own form, never one opened after it (T-279)
  function openNow(by: HTMLElement, md: Mode, name: string, cur: string) {
    opened++; opener = by
    mode = md; who = name; role = cur; date = ''; error = null; choosing = ''
    from = m?.kind === 'gioi_tinh' ? String(m.from) : txt(rec?.data.tuoi_tu); gender = m?.gender ?? ''; to = txt(rec?.data.tuoi_den); base = rec?.mtimeMs ?? null
    start = boxes()
  }
  // T-160: the person left (or was renamed) outside the app while the form was open: close it, save nothing, say why.
  async function gone() { const p = who; await close(); error = GONE_FROM(p, 'ban này') }
  async function close(at = opened) { if (at !== opened) return; mode = ''; error = null; choosing = ''; await tick(); refocus(opener, actionsEl) }

  // The person's copy now on screen (decision 5): a later Obsidian edit is in it, or main refuses with note_changed.
  const personRec = (name: string) => people.list.find(r => !r.error && nfc(r.name) === nfc(name))

  async function savePerson(name: string, change: (data: Record<string, unknown>) => Record<string, unknown>, logText: string): Promise<boolean> {
    const r = personRec(name)
    if (!r) { error = plainError(new Error('cm:not_found'), 'note'); return false }
    busy = true; error = null
    try { await saveNote(r.rel, change(r.data), r.body, logText, r.mtimeMs); return true }
    catch (e) { error = plainError(e, 'note'); return false }
    finally { busy = false }
  }

  // A blank date is this month; a typed one must be a real date and not before the open entry's start.
  function dateFor(since?: string): string | null {
    const d = date.normalize('NFC').trim()
    if (d && !realDate(d)) { error = badDate(); return null }
    if (since && endsBefore(d || month, since)) { error = EARLY_END(since); return null }
    return d || month
  }

  async function addPerson(e: SubmitEvent) {
    e.preventDefault()
    const at = opened
    if (!m) return
    const p = who.normalize('NFC').trim()
    if (!personRec(p)) { error = { text: 'Hãy chọn một người có trong danh sách Người.', retry: false }; return }
    if (members.some(x => x.person.rec.name === nfc(p))) { error = { text: `${p} đang ở trong ban này.`, retry: false }; return }
    const d = dateFor()
    if (d && await savePerson(p, data => joinMinistry(data, m.name, role, d), `Thêm ${linkTo(p)} vào ${linkTo(m.name)}`)) await close(at)
  }

  async function changeRole(e: SubmitEvent) {
    e.preventDefault()
    const at = opened
    const x = members.find(y => y.person.rec.name === who)
    if (!m) return
    if (!x) return gone()
    if (role === x.role) { error = { text: `${who} đang là ${role} trong ban này. Hãy chọn vai trò khác.`, retry: false }; return }
    const d = dateFor(x.since)
    if (d && await savePerson(who, data => setRole(data, m.name, role, d), `Đổi vai trò ${linkTo(who)} trong ${linkTo(m.name)}: ${role}`)) await close(at)
  }

  async function leave(e: SubmitEvent) {
    e.preventDefault()
    const at = opened
    const x = members.find(y => y.person.rec.name === who)
    if (!m) return
    if (!x) return gone()
    const d = dateFor(x.since)
    if (d && await savePerson(who, data => leaveMinistry(data, m.name, d), `${linkTo(who)} rời ${linkTo(m.name)}`)) await close(at)
  }

  // Chuyển (decision 7): this month, no date box; one target moves at once, two or more ask which.
  async function move(p: Person, t: Ministry) {
    if (!m) return
    const since = earlyEnd(p.rec.data, m.name, month) // a start date after this month (T-150 F1): refuse, write nothing
    if (since) { error = EARLY_END(since); return }
    if (await savePerson(p.rec.name, data => moveMinistry(data, m.name, t.name, month), `Chuyển ${linkTo(p.rec.name)} từ ${linkTo(m.name)} sang ${linkTo(t.name)}`)) { choosing = ''; await focusMove(p.rec.rel) }
  }
  function cancelMove(p: Person) { choosing = ''; error = null; focusMove(p.rec.rel) }
  const startMove = (p: Person) => leaveAsk.closing(() => moveNow(p))
  function moveNow(p: Person) {
    const ts = targets(p)
    error = null; mode = ''
    if (ts.length === 1) move(p, ts[0])
    else choosing = p.rec.name
  }

  async function saveRange(e: SubmitEvent) {
    e.preventDefault()
    const range = ageRange(from, to)
    if (!range) { error = AGE_RANGE; return }
    await saveBan({ tuoi_tu: range[0], tuoi_den: range[1] }, name => `Sửa độ tuổi ${linkTo(name)}: ${range[0]}–${range[1]}`)
  }

  async function saveGender(e: SubmitEvent) {
    e.preventDefault()
    const g = gender, min = minAge(from)
    if (!g) { error = NO_GENDER; return }
    if (min === null) { error = MIN_AGE; return }
    await saveBan({ gioi_tinh: g, tuoi_tu: min }, name => `Sửa giới tính ${linkTo(name)}: ${GENDER_LABEL[g]}, từ ${min} tuổi`)
  }

  // Gợi ý (gop-y-1 decisions 10-13): the person-page rule, so both pages agree. Broken ministry notes count as on the person page.
  const allMinis = $derived(bans.list.map(parseMinistry))
  const sug = $derived(m && canSave && ((m.kind === 'tuoi' && m.from !== undefined) || (m.kind === 'gioi_tinh' && m.gender)) ? suggestedFor(m, persons, allMinis, today) : [])
  const SHOWN = 10
  let showAll = $state(false)
  const shownSug = $derived(showAll ? sug : sug.slice(0, SHOWN))
  let sugError = $state<Plain | null>(null)
  let sugEl = $state<HTMLElement | null>(null)
  let askAll = $state(false)
  let batch = $state<{ names: string[]; month: string } | null>(null) // Thêm tất cả: fixed while its error shows (decision 13)
  const monthLabel = (mo: string) => `${Number(mo.slice(5, 7))}/${mo.slice(0, 4)}`
  const thisMinistry = $derived(m?.name ?? '')
  const focusAdd = () => actionsEl?.querySelector<HTMLElement>('button')?.focus()

  // Thêm (decision 12): saves at once as Ban viên from this month; focus to the next row's Thêm, else the one before, else Thêm người.
  async function addOne(p: Person, i: number) {
    if (!m) return
    const r = personRec(p.rec.name)
    if (!r) { sugError = plainError(new Error('cm:not_found'), 'note'); return }
    busy = true; sugError = null; batch = null // a row's own Thêm ends a stopped Thêm tất cả: Thử lại goes, Thêm tất cả comes back (T-345)
    try { await saveNote(r.rel, joinOnce(r.data, m.name, '', month), r.body, `Thêm ${linkTo(r.name)} vào ${linkTo(m.name)}`, r.mtimeMs) }
    catch (e) { sugError = plainError(e, 'note'); return }
    finally { busy = false }
    await tick()
    const adds = sugEl?.querySelectorAll<HTMLElement>('[data-add]')
    const next = adds?.[i] ?? adds?.[i - 1]
    if (next) next.focus(); else focusAdd()
  }

  // Thêm tất cả (decision 13): one saveMany of the fixed batch; Thử lại resends it the same way (joinOnce skips those done).
  async function runBatch() {
    const b = batch
    if (!m || !b) return
    const items = b.names.flatMap(n => { const r = personRec(n); return r ? [{ rel: r.rel, data: joinOnce(r.data, m.name, '', b.month), body: r.body, mtimeMs: r.mtimeMs }] : [] })
    busy = true; sugError = null
    try {
      await saveMany(items, `Thêm ${b.names.length} người vào ${linkTo(m.name)}: ${b.names.map(n => linkTo(n)).join(', ')}`)
      batch = null; busy = false
      await tick(); focusAdd()
    } catch (e) {
      sugError = plainManyError(e, items.length); busy = false
      await tick(); sugEl?.querySelector<HTMLElement>('[data-retry]')?.focus()
    }
  }
  function confirmAll() {
    askAll = false
    batch = { names: sug.map(p => p.rec.name), month }
    runBatch()
  }

  async function saveBan(change: Record<string, unknown>, log: (name: string) => string) {
    const r = rec, at = opened
    if (!r || !m) return
    busy = true; error = null
    try {
      await saveNote(r.rel, { ...r.data, ...change }, r.body, log(m.name), base)
      await close(at)
    } catch (e) { error = plainError(e, 'edit'); if (changed(e)) base = rec?.mtimeMs ?? null } // only after the outside-edit warning may the next Lưu save over the newer copy
    finally { busy = false }
  }
</script>

{#snippet actions()}
  {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
  <div class="form-actions"><button class="primary" type="submit" disabled={busy}>Lưu</button><button type="button" onclick={cancel}>Huỷ</button></div>
{/snippet}
{#snippet dateBox()}
  <label><span>Từ ngày</span><input bind:value={date} placeholder={`Để trống là tháng này (${month})`} /></label>
{/snippet}

<LeaveAsk {dirty} bind:this={leaveAsk} />
{#if !rec || !m}
  <p>{bans.loading ? 'Đang đọc…' : 'Không tìm thấy ban này. Có thể ghi chú đã được đổi tên hoặc xoá bên ngoài ứng dụng.'}</p>
{:else}
  <section class="ministry" aria-label={m.name}>
    <h3 class="ministry-title">{m.name}</h3>
    {#if rec.error}
      <!-- A broken note is read-only (decision 9): no form, no button that saves. -->
      <div role="alert" class="alert">Ghi chú có lỗi, hãy sửa trong Obsidian. Ứng dụng không ghi vào ghi chú này.</div>
    {:else}
      <p class="ministry-kind">{m.kind === 'tuoi' ? `Ban theo tuổi · ${m.from !== undefined ? `${m.from}–${m.to} tuổi` : 'Chưa có độ tuổi'}`
        : m.kind === 'gioi_tinh' ? `Ban theo giới tính · ${m.gender ? `${GENDER_LABEL[m.gender]}, từ ${m.from} tuổi` : 'Chưa có giới tính'}` : 'Ban chức năng'}</p>
    {/if}

    {#if canSave && mode === ''}
      <div class="ministry-actions" bind:this={actionsEl}>
        <button class="primary" onclick={e => open(e, 'add')}>Thêm người</button>
        {#if m.kind === 'tuoi'}<button onclick={e => open(e, 'range')}>Sửa độ tuổi</button>{/if}
        {#if m.kind === 'gioi_tinh'}<button onclick={e => open(e, 'gender')}>Sửa giới tính</button>{/if}
      </div>
      {#if error && !choosing}<div role="alert" class="alert">{error.text}</div>{/if}
    {/if}
    {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}

    <!-- svelte-ignore a11y_no_static_element_interactions (Escape bubbles up from the boxes inside the forms) -->
    <div class="ministry-mode" onkeydown={e => { if (e.key === 'Escape' && mode) { e.preventDefault(); cancel() } }}>
      {#if mode === 'range'}
        <form class="ministry-form" aria-label="Sửa độ tuổi" onsubmit={saveRange}>
          <label><span>Từ tuổi</span><input bind:value={from} use:focus inputmode="numeric" /></label>
          <label><span>Đến tuổi</span><input bind:value={to} inputmode="numeric" /></label>
          {@render actions()}
        </form>
      {:else if mode === 'gender'}
        <form class="ministry-form" aria-label="Sửa giới tính" onsubmit={saveGender}>
          <label><span>Giới tính</span><select bind:value={gender} use:focus><option value="">Chọn…</option><option value="nam">Nam</option><option value="nữ">Nữ</option></select></label>
          <label><span>Từ tuổi</span><input bind:value={from} inputmode="numeric" /></label>
          {@render actions()}
        </form>
      {:else if mode === 'add'}
        <form class="ministry-form" aria-label="Thêm người" onsubmit={addPerson}>
          <label class="span-2"><span>Người</span><input bind:value={who} list="ministry-people" use:focus placeholder="Gõ tên rồi chọn trong danh sách" /></label>
          <datalist id="ministry-people">{#each persons as p (p.rec.rel)}<option value={p.rec.name}></option>{/each}</datalist>
          <label><span>Vai trò</span><select bind:value={role}>{#each roles as r (r)}<option value={r}>{r}</option>{/each}</select></label>
          {@render dateBox()}
          {@render actions()}
        </form>
      {:else if mode === 'role'}
        <form class="ministry-form" aria-label="Đổi vai trò" onsubmit={changeRole}>
          <p class="span-2">{who}</p>
          <label><span>Vai trò mới</span><select bind:value={role} use:focus>{#each roles as r (r)}<option value={r}>{r}</option>{/each}</select></label>
          {@render dateBox()}
          <p class="muted">Vai trò cũ được giữ lại cùng ngày tháng.</p>
          {@render actions()}
        </form>
      {:else if mode === 'leave'}
        <form class="ministry-form" aria-label="Rời ban" onsubmit={leave}>
          <p class="span-2">{who}</p>
          <label><span>Đến ngày</span><input bind:value={date} use:focus placeholder={`Để trống là tháng này (${month})`} /></label>
          <p class="muted">Người này vẫn được ghi lại là từng ở trong ban.</p>
          {@render actions()}
        </form>
      {/if}
    </div>

    {#if out.length}
      <section class="ministry-alert" aria-label="Không còn trong độ tuổi" bind:this={alertEl}>
        <h4>{`${out.length} người không còn trong độ tuổi`}</h4>
        <ul>
          {#each out as p (p.rec.rel)}
            {@const ts = targets(p)}
            <li>
              <PersonName name={p.rec.name} />{` · ${ageOf(p)} tuổi`}
              {#if !canSave}
                <!-- read only -->
              {:else if !ts.length}
                <span class="muted">{' · Không có ban nào hợp tuổi'}</span>
              {:else if choosing === p.rec.name}
                <!-- svelte-ignore a11y_no_static_element_interactions (Escape bubbles up from the buttons inside) -->
                <span class="ministry-choose" onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); cancelMove(p) } }}>
                  {#each ts as t, i (t.rec.rel)}<button onclick={() => move(p, t)} disabled={busy} use:first={i}>{`Chuyển sang ${t.name}`}</button>{/each}
                  <button onclick={() => cancelMove(p)}>Huỷ</button>
                </span>
              {:else}
                <button data-move={p.rec.rel} onclick={() => startMove(p)} disabled={busy}>Chuyển</button>
              {/if}
            </li>
          {/each}
        </ul>
        {#if error && choosing}<p class="alert">{error.text}</p>{/if}
      </section>
    {/if}

    {#if wrong.length}
      <!-- No Chuyển: a wrong gender is a typing mistake on the person or the ministry, not a yearly move (decision 23). -->
      <section class="ministry-alert" aria-label="Không hợp giới tính">
        <h4>{`${wrong.length} người không hợp giới tính`}</h4>
        <ul>{#each wrong as p (p.rec.rel)}<li><PersonName name={p.rec.name} />{` · ${p.gender} `}<button onclick={e => open(e, 'leave', p.rec.name)}>Rời ban</button></li>{/each}</ul>
      </section>
    {/if}

    {#if sug.length || batch}
      {@const head = `${m.kind === 'tuoi' ? 'Người hợp tuổi' : 'Người hợp giới tính'} chưa vào ban (${sug.length})`}
      <section class="ministry-suggest" aria-labelledby="ministry-suggest-head" bind:this={sugEl}>
        <div class="ministry-suggest-head">
          <h4 id="ministry-suggest-head">{head}</h4>
          {#if sug.length && !batch}<button onclick={() => { sugError = null; askAll = true }} disabled={busy}>{`Thêm tất cả (${sug.length} người)`}</button>{/if}
        </div>
        {#if sugError}
          <div role="alert" class="alert">{sugError.text}{#if batch}{' '}<button data-retry onclick={runBatch} disabled={busy}>Thử lại</button>{/if}</div>
        {/if}
        {#if sug.length}
          <table class="ministry-suggest-table data-table">
            <thead><tr><th scope="col">Họ tên</th><th scope="col">Tuổi</th><th scope="col">Trạng thái</th><th scope="col">Việc</th></tr></thead>
            <tbody>
              {#each shownSug as p, i (p.rec.rel)}
                <tr>
                  <td><PersonName name={p.rec.name} /></td>
                  <td>{ageOf(p) ?? ''}</td>
                  <td>{p.status ?? '—'}</td>
                  <td><button data-add aria-label={`Thêm ${p.rec.name}`} onclick={() => addOne(p, i)} disabled={busy}>Thêm</button></td>
                </tr>
              {/each}
            </tbody>
          </table>
          {#if sug.length > SHOWN && !showAll}
            <button class="ministry-suggest-more" onclick={async () => { showAll = true; await tick(); sugEl?.querySelectorAll<HTMLElement>('[data-add]')[SHOWN]?.focus() }}>{`Xem hết (${sug.length} người)`}</button>
          {/if}
        {/if}
      </section>
    {/if}
    {#if askAll}
      <Ask title={`Thêm tất cả vào ${thisMinistry}?`}
        text={`${sug.length} người trong danh sách gợi ý sẽ vào ${thisMinistry} với vai trò Ban viên, từ tháng ${monthLabel(month)}.`}
        safe="Huỷ" act={`Thêm ${sug.length} người`} {busy} onSafe={() => { askAll = false }} onAct={confirmAll} />
    {/if}

    <p class="ministry-count">{`${members.length} người`}</p>
    <table class="ministry-members data-table">
      <thead><tr><th scope="col">Họ tên</th><th scope="col">Vai trò</th><th scope="col">Tuổi</th>{#if canSave}<th scope="col">Việc</th>{/if}</tr></thead>
      <tbody>
        {#each members as x (x.person.rec.rel)}
          {@const n = x.person.rec.name}
          <tr>
            <td><PersonName name={n} /></td>
            <td class="ministry-role">{x.role}</td>
            <td>{ageOf(x.person) ?? ''}</td>
            {#if canSave}
              <td class="row-actions">
                <button onclick={e => open(e, 'role', n, x.role)}>Đổi vai trò</button>
                <button onclick={e => open(e, 'leave', n)}>Rời ban</button>
              </td>
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
    {#if !members.length}<p class="muted">Chưa có ai trong ban này.</p>{/if}

    {#if !rec.error}
      <section class="ministry-notes"><h4>Ghi chú</h4>{#if rec.body.trim()}<p class="ministry-body">{rec.body}</p>{:else}<p class="muted">Chưa có ghi chú.</p>{/if}</section>
    {/if}
  </section>
{/if}
