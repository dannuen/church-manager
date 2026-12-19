<script lang="ts">
  // Step 4 `Danh sách` of Đặt lịch phục vụ (plan 10a; GOAL US4, checks 8 and 9; T-412). Per item: its people from `Người`,
  // the current Ban Chấp sự, a Ban ngành or a typed free name; how they are split (one list, `Nam và nữ` by the gender
  // field of the person note, `Nhóm tự đặt`); `Nghỉ` from a day and `Cho phục vụ lại`. It changes `setup` only (the draft,
  // or the page's working copy of a roster already made); the page writes it. The one write here is a person's gender,
  // asked when the note has none (never guessed from the name), saved on the person note with its own log line.
  import { useNotes, saveNote } from '../data.svelte'
  import { deacons } from '../deacons.svelte'
  import { nfc } from '../../core/links'
  import { linkName, str, type NoteRec } from '../../core/records'
  import { parseMinistry, membersOf } from '../../core/ministries'
  import { parsePerson } from '../../core/people'
  import { LISTS, readStatusLists } from '../../core/lists'
  import type { Item, ListPerson, RosterSetup, Service } from '../../core/roster'
  import type { Day } from '../../core/roster-dates'
  import { plainError } from '../../shared/errors'
  import { tick } from 'svelte'
  import MaxNote from './MaxNote.svelte'
  import {
    addPerson, removePerson, setSplit, splitOf, listsOfItem, partFor, setPart, addGroup, removeGroup, awayOn, openLeave,
    startLeave, endLeave, personEntry, matchPeople, genderIn, sameGroup, type Gender, type Split,
  } from '../roster-lists'

  // `waiting`: people waiting for "nam hay nữ?", per item. They are in no list until answered, so the page holds them (bound)
  // and stops Lưu and the other steps while someone waits (T-441: never dropped from the setup file).
  let { setup, services, today, waiting = $bindable({}) }: { setup: RosterSetup; services: Service[]; today: Day; waiting?: Record<string, ListPerson[]> } = $props()

  const people = useNotes('Người'), bans = useNotes('Ban ngành'), lists = useNotes('Danh sách')
  const ok = $derived(people.list.filter(r => !r.error))
  const status = $derived(readStatusLists(lists.list.find(r => nfc(r.rel) === LISTS.trang_thai.rel)))
  // Groups to add at once: the current Ban Chấp sự, then each Ban ngành with its members today.
  const groups = $derived.by(() => {
    const out: { key: string; label: string; source: string; recs: NoteRec[] }[] = []
    const term = deacons().term
    const byName = (n: string) => ok.find(r => nfc(r.name) === nfc(n))
    if (term) out.push({ key: `bcs:${term.name}`, label: `Ban Chấp sự (${term.name})`, source: term.name,
      recs: term.members.map(m => byName(m.person)).filter((r): r is NoteRec => !!r) })
    const persons = ok.map(r => parsePerson(r, status))
    for (const b of bans.list.filter(r => !r.error).sort((a, z) => a.name.localeCompare(z.name, 'vi')))
      out.push({ key: `ban:${b.name}`, label: b.name, source: b.name, recs: membersOf(parseMinistry(b), persons).map(m => m.person.rec) })
    return out
  })

  const shown = $derived(services.filter(s => !s.tu_nhap_het && s.tiet_muc.length))
  const SPLITS: [Split, string][] = [['one', 'Một danh sách'], ['gender', 'Nam và nữ'], ['groups', 'Nhóm tự đặt']]
  const fullDay = (d: Day) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`
  const gender = (p: ListPerson) => genderIn(p, ok)

  let typed = $state<Record<string, string>>({})
  let who = $state<{ at: string; text: string; recs: NoteRec[] } | null>(null)
  let told = $state<Record<string, string>>({})
  let leave = $state<{ list: string; i: number; kind: 'start' | 'end'; day: string; error: string } | null>(null)
  let error = $state('')

  /** Puts one person in the item: by gender on a `Nam và nữ` item (unknown: asked), else in `part` or the one list. */
  function place(t: Item, p: ListPerson, part?: string): boolean {
    if (splitOf(t) !== 'gender') return addPerson(setup, t.id, p, part)
    const g = gender(p)
    if (g) return addPerson(setup, t.id, p, partFor(t, g))
    const w = waiting[t.id] ?? []
    if (w.some(x => (x.nguoi ?? x.ten) === (p.nguoi ?? p.ten))) return false
    waiting[t.id] = [...w, p]
    return true
  }
  function add(t: Item, at: string, part?: string) {
    const text = (typed[at] ?? '').trim()
    if (!text) return
    const recs = matchPeople(text, ok)
    if (recs.length > 1) { who = { at, text, recs }; return } // two people with this name: ask, never pick
    told[at] = place(t, recs[0] ? personEntry(recs[0]) : { ten: nfc(text) }, part) ? '' : `${text} đã có trong danh sách này.`
    typed[at] = ''
  }
  function chose(t: Item, rec: NoteRec | null, part?: string) {
    if (!who) return
    told[who.at] = place(t, rec ? personEntry(rec) : { ten: nfc(who.text) }, part) ? '' : `${who.text} đã có trong danh sách này.`
    typed[who.at] = ''
    who = null
  }
  function addGroupOf(t: Item, at: string, key: string, part?: string) {
    const g = groups.find(x => x.key === key)
    if (!g) return
    const n = g.recs.filter(r => place(t, personEntry(r, g.source), part)).length
    told[at] = g.recs.length ? `Đã thêm ${n} người từ ${g.label}${n < g.recs.length ? `; ${g.recs.length - n} người đã có sẵn` : ''}.` : `${g.label} chưa có ai.`
  }
  function split(t: Item, kind: Split) {
    const back = waiting[t.id] ?? []
    delete waiting[t.id]
    const wait = setSplit(setup, t.id, kind, gender)
    for (const p of back) place(t, p) // people still waiting for an answer stay waiting (or go to the new lists)
    if (wait.length) waiting[t.id] = [...(waiting[t.id] ?? []), ...wait]
  }
  let answering = $state(false)
  /** The answer to "nam hay nữ?": saved on the person note (log `Sửa giới tính [[…]]: …`), then the person is placed. */
  async function answer(t: Item, p: ListPerson, g: Gender, from: HTMLElement) {
    error = ''
    const box = from.closest('.roster-list-item')
    const name = p.nguoi ? linkName(p.nguoi) : null
    const rec = name ? people.list.find(r => nfc(r.name) === nfc(name)) : undefined
    if (rec) {
      answering = true
      try {
        await saveNote(rec.rel, { ...$state.snapshot(rec.data), gioi_tinh: g }, rec.body, `Sửa giới tính [[${rec.name}]]: ${g}`, rec.mtimeMs)
      } catch (e) { error = plainError(e, 'note').text; return } finally { answering = false }
    }
    waiting[t.id] = (waiting[t.id] ?? []).filter(x => x !== p)
    addPerson(setup, t.id, p, partFor(t, g))
    // The question is gone: the focus goes to the next question of this item, else its name field, never the page top (T-440 finding 4).
    await tick()
    ;(box?.querySelector<HTMLElement>('.roster-ask button') ?? box?.querySelector<HTMLElement>('.roster-list-add input'))?.focus()
  }

  let opener: HTMLElement | null = null
  async function openForm(list: string, i: number, p: ListPerson, from: HTMLElement) {
    opener = from
    leave = { list, i, kind: openLeave(p) ? 'end' : 'start', day: today, error: '' }
    await tick()
    from.closest('li')?.querySelector<HTMLElement>('.roster-leave input')?.focus() // the form takes the focus, so Escape reaches it
  }
  /** Huỷ or Escape: the form goes, the focus back to the button that opened it (T-440 finding 5). */
  function closeForm() { leave = null; opener?.focus() }
  function saveLeave(p: ListPerson) {
    if (!leave) return
    if (!/^\d{4}-\d{2}-\d{2}$/.test(leave.day)) { leave.error = 'Hãy chọn một ngày.'; return }
    if (leave.kind === 'start') startLeave(p, leave.day)
    else { const e = endLeave(p, leave.day); if (e) { leave.error = e; return } }
    closeForm()
  }
  const detailOf = (p: ListPerson) => {
    const note = p.nguoi ? linkName(p.nguoi) : null
    const rec = note ? ok.find(r => nfc(r.name) === nfc(note)) : undefined
    const from = p.nguon ? linkName(p.nguon) : null
    return [note ? (rec ? (nfc(note) !== nfc(p.ten) ? `Hồ sơ: ${note}` : '') : `Không thấy hồ sơ ${note}`) : 'Tên tự do', from ? `từ ${from}` : ''].filter(Boolean).join(' · ')
  }
  const awayText = (p: ListPerson) => {
    const l = openLeave(p)
    if (l) return `Nghỉ từ ${fullDay(l.tu)}`
    return awayOn(p, today) ? 'Đang nghỉ' : ''
  }
</script>

{#snippet adder(t: Item, at: string, part?: string, label?: string)}
  <div class="roster-add roster-list-add">
    <input aria-label="Thêm người cho {label ?? t.ten}" placeholder="Tên người…" list="roster-people" maxlength="120" autocomplete="off" bind:value={typed[at]}
      onkeydown={e => { if (e.key === 'Enter') { e.preventDefault(); add(t, at, part) } }} />
    <button onclick={() => add(t, at, part)}>Thêm</button>
    <MaxNote value={typed[at]} max={120} />
    {#if groups.length}
      <select aria-label="Thêm cả nhóm cho {label ?? t.ten}" value="" onchange={e => { addGroupOf(t, at, e.currentTarget.value, part); e.currentTarget.value = '' }}>
        <option value="">Thêm cả nhóm…</option>
        {#each groups as g (g.key)}<option value={g.key}>{g.label}</option>{/each}
      </select>
    {/if}
  </div>
  {#if who?.at === at}
    <div class="roster-ask" role="group" aria-label="Đây là ai?">
      <p>Có {who.recs.length} người tên “{who.text}” trong Người. Đây là ai?</p>
      <div class="roster-chips">
        {#each who.recs as r (r.rel)}
          {@const born = /^\d{4}/.exec(str(r.data, 'ngay_sinh'))?.[0]}
          <button onclick={() => chose(t, r, part)}>{r.name}{born ? `, sinh ${born}` : ''}</button>
        {/each}
        <button class="roster-quiet" onclick={() => chose(t, null, part)}>Người khác, chỉ ghi chữ này</button>
        <button class="roster-quiet" onclick={() => (who = null)}>Huỷ</button>
      </div>
    </div>
  {/if}
  {#if told[at]}<p class="roster-note" role="status">{told[at]}</p>{/if}
{/snippet}

<datalist id="roster-people">
  {#each ok as r (r.rel)}<option value={r.name}>{str(r.data, 'ten_goi') && str(r.data, 'ten_goi') !== r.name ? str(r.data, 'ten_goi') : ''}</option>{/each}
</datalist>

{#if error}<div role="alert" class="alert">{error}</div>{/if}
{#if !shown.length}
  <p class="roster-note">Không có tiết mục nào cần danh sách: buổi “Tự nhập hết” không có danh sách, buổi chưa có tiết mục thì thêm ở bước Tiết mục.</p>
{/if}
{#each shown as s (s.id)}
  <section class="roster-service" aria-labelledby="h4-{s.id}">
    <h4 id="h4-{s.id}">{s.ten.trim() || 'Buổi chưa có tên'}</h4>
    {#each s.tiet_muc as t (t.id)}
      {@const kind = splitOf(t)}
      <div class="roster-list-item" role="group" aria-labelledby="li-{s.id}-{t.id}">
        <header class="roster-row">
          <b id="li-{s.id}-{t.id}" class="roster-sitting">{t.ten}</b>
          <div class="roster-switch" role="group" aria-label="Chia người {t.ten}">
            {#each SPLITS as [k, label] (k)}<button aria-pressed={kind === k} onclick={() => split(t, k)}>{label}</button>{/each}
          </div>
        </header>

        {#if kind === 'gender'}
          {@render adder(t, `${t.id}:`)}
          <p class="roster-note">Người có hồ sơ được xếp theo ô giới tính trong hồ sơ. Người chưa ghi thì app hỏi.</p>
          {#each waiting[t.id] ?? [] as p, i (`${i}:${p.nguoi ?? p.ten}`)}
            <div class="roster-ask" role="group" aria-label="Giới tính của {p.ten}">
              <p>{p.ten} {p.nguoi ? 'chưa ghi giới tính trong hồ sơ' : 'không có hồ sơ'}. Nam hay nữ?</p>
              <div class="roster-chips">
                <button disabled={answering} onclick={e => answer(t, p, 'nam', e.currentTarget)}>Nam</button>
                <button disabled={answering} onclick={e => answer(t, p, 'nữ', e.currentTarget)}>Nữ</button>
              </div>
            </div>
          {/each}
        {/if}

        <div class="roster-lists">
          {#each listsOfItem(setup, t) as x (x.part?.id ?? '*')}
            {@const label = x.part ? `${t.ten} · ${x.part.ten}` : t.ten}
            <div class="roster-list">
              {#if x.part}
                <div class="roster-row">
                  {#if kind === 'groups'}
                    <label>Tên nhóm<input value={x.part.ten} maxlength="60" autocomplete="off" aria-invalid={sameGroup(t, x.part)} aria-describedby={sameGroup(t, x.part) ? `same-${t.id}-${x.part.id}` : undefined}
                      oninput={e => setPart(setup, t.id, x.part!.id, { ten: e.currentTarget.value })} /></label>
                    <MaxNote value={x.part.ten} max={60} />
                    {#if sameGroup(t, x.part)}<span class="roster-max" id="same-{t.id}-{x.part.id}">Tên này trùng với một nhóm ở trên. Hãy đổi tên.</span>{/if}
                  {:else}
                    <b class="roster-sitting">{x.part.ten}</b>
                  {/if}
                  <span class="roster-num" role="group" aria-label="Số người {label} mỗi lần">
                    <button aria-label="Bớt một người" disabled={x.part.so_nguoi <= 1} onclick={() => setPart(setup, t.id, x.part!.id, { so_nguoi: x.part!.so_nguoi - 1 })}>−</button>
                    <output aria-live="polite">{x.part.so_nguoi}</output>
                    <button aria-label="Thêm một người" disabled={x.part.so_nguoi >= 50} onclick={() => setPart(setup, t.id, x.part!.id, { so_nguoi: x.part!.so_nguoi + 1 })}>+</button>
                  </span>
                  {#if kind === 'groups' && t.phan!.length > 1}<button class="roster-quiet end" onclick={() => removeGroup(setup, t.id, x.part!.id)}>Xoá nhóm</button>{/if}
                </div>
              {/if}
              {#if x.list?.nguoi.length}
                <ul class="roster-people" aria-label="Danh sách {label}">
                  {#each x.list.nguoi as p, i (`${i}:${p.nguoi ?? p.ten}`)}
                    {@const away = awayText(p)}
                    <li class:away={!!away}>
                      <span class="roster-person"><b>{p.ten}</b>{#if detailOf(p)}<small>{detailOf(p)}</small>{/if}</span>
                      {#if away}<span class="roster-away">{away}</span>{/if}
                      <span class="roster-person-acts">
                        <button class="roster-quiet" onclick={e => openForm(x.list!.id, i, p, e.currentTarget)}>{openLeave(p) ? 'Cho phục vụ lại' : 'Nghỉ'}</button>
                        <button class="roster-quiet" aria-label="Bỏ {p.ten} khỏi danh sách" onclick={() => { leave = null; removePerson(setup, x.list!.id, i) }}>Bỏ</button>
                      </span>
                      {#if leave && leave.list === x.list.id && leave.i === i}
                        <!-- svelte-ignore a11y_no_static_element_interactions -->
                        <div class="roster-leave" role="group" onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeForm() } }} aria-label={leave.kind === 'start' ? `Nghỉ: ${p.ten}` : `Cho phục vụ lại: ${p.ten}`}>
                          <label>{leave.kind === 'start' ? 'Nghỉ từ ngày' : 'Phục vụ lại từ ngày'}<input type="date" bind:value={leave.day} /></label>
                          <button class="primary" onclick={() => saveLeave(p)}>{leave.kind === 'start' ? 'Cho nghỉ' : 'Cho phục vụ lại'}</button>
                          <button class="roster-quiet" onclick={closeForm}>Huỷ</button>
                          {#if leave.error}<p class="roster-note" role="alert">{leave.error}</p>{/if}
                          {#if leave.kind === 'start'}<p class="roster-note">Từ ngày này {p.ten} không còn được gợi ý; tên đã có trong lịch vẫn giữ nguyên.</p>{/if}
                        </div>
                      {/if}
                    </li>
                  {/each}
                </ul>
              {:else}
                <p class="roster-note">{kind === 'gender' ? 'Chưa có ai bên này.' : 'Chưa có ai trong danh sách.'}</p>
              {/if}
              {#if kind !== 'gender'}{@render adder(t, `${t.id}:${x.part?.id ?? ''}`, x.part?.id, label)}{/if}            </div>
          {/each}
        </div>
        {#if kind === 'groups'}<button class="roster-quiet roster-add-group" onclick={() => addGroup(setup, t.id)}>Thêm nhóm</button>{/if}
      </div>
    {/each}
  </section>
{/each}
