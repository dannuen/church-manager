<script lang="ts">
  // Ghi lần thăm (plan 6 decisions 2, 4, 5, 8, 18): one saveMany writes the new visit and, unless Giữ đánh dấu is ticked,
  // every note whose mark the visit takes off (the target, a person's current families, and in family mode a family's
  // current members) without `can_tham`; the form lists them first; one log line names them. After the save, a private note for the visit
  // (kept in the Hub only) and Xong; Xong or leaving the page with that note typed and not saved asks first (T-179 finding 3).
  // A half-typed form asks the same way before the rail, Quay lại, Huỷ or Escape drops it, as the person edit form does (T-183).
  import { useNotes, saveMany } from '../data.svelte'
  import { holdLeave } from '../nav.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import PrivateNote from './PrivateNote.svelte'
  import { careSettings, logVisitChanges, marksOff } from '../../core/care'
  import { parseFamily } from '../../core/families'
  import { settingsStore } from '../churchSettings.svelte'
  import { LISTS, readList } from '../../core/lists'
  import { nfc } from '../../core/links'
  import { plainManyError, VISIT_DATE, VISIT_FUTURE, type Plain } from '../../shared/errors'
  import type { NoteItem } from '../../shared/api'

  let { target = '', onDone }: { target?: string; onDone(): void } = $props()

  const people = useNotes('Người'), fams = useNotes('Gia đình'), visits = useNotes('Thăm viếng'), lists = useNotes('Danh sách')
  const kinds = $derived.by(() => {
    const l = readList(lists.list.find(r => nfc(r.rel) === LISTS.loai_tham.rel), LISTS.loai_tham.defaults)
    return l.items.filter(x => !l.hidden.includes(x))
  })
  const choices = $derived([...people.list, ...fams.list].filter(r => !r.error))

  // svelte-ignore state_referenced_locally (the form starts from the target it was opened for)
  let who = $state(target)
  let date = $state(isoDay(clock.now))
  let withName = $state(''), goers = $state<string[]>([])
  let kind = $state(''), note = $state(''), keep = $state(false)
  let error = $state<Plain | null>(null), busy = $state(false)
  let saved = $state<string | null>(null) // the new visit's rel
  // After a part-way stop the marks already taken off no longer show, so Lưu again keeps the first try's log line: main
  // writes it once per batch, and it still names every mark that came off.
  let partLog: { rel: string; log: string } | null = null
  let privDirty = $state(false), asking = $state<(() => void) | null>(null), askClose = $state(false), dropped = $state(false)
  // svelte-ignore state_referenced_locally (typed means changed from what the form opened with)
  const start = { who, date }
  const formDirty = $derived(!saved && !dropped && (who !== start.who || date !== start.date || !!withName.trim() || goers.length > 0 || !!note.trim() || keep))
  $effect(() => holdLeave(proceed => { if (!privDirty && !formDirty) return false; askClose = false; asking = proceed; return true }))
  const done = () => { if (privDirty) asking = onDone; else onDone() }
  const cancel = () => { if (formDirty) { askClose = true; asking = onDone } else onDone() }
  const drop = () => { const go = asking; asking = null; privDirty = false; dropped = true; go?.() }
  $effect(() => { if (!kind && kinds.length) kind = kinds[0] })

  const targetRec = $derived(choices.find(r => nfc(r.name) === nfc(who.trim())))
  $effect(() => { void settingsStore.load() })
  const mode = $derived(careSettings(settingsStore.get('care', null)).mode)
  const off = $derived(targetRec ? marksOff(targetRec, people.list, fams.list.map(parseFamily), mode) : [])
  const offText = $derived(off.map(o => `${o.rec.name} (${o.flag.reason})`).join(', '))
  const focus = (el: HTMLElement) => el.focus()

  const realDay = (s: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
    const [y, m, d] = s.split('-').map(Number), t = new Date(y, m - 1, d)
    return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d
  }

  function addGoer(unknown = 'Hãy chọn một người có trong danh sách Người.'): boolean {
    const n = nfc(withName.trim())
    if (!people.list.some(r => !r.error && nfc(r.name) === n)) { error = { text: unknown, retry: false }; return false }
    error = null
    if (!goers.includes(n) && n !== nfc(who.trim())) goers = [...goers, n]
    withName = ''
    return true
  }

  /** `Thăm viếng/<ngay> <tên>.md`, else ` (2)`, ` (3)`… (letter case ignored, NFC; docs/plans/plan-6.md decision 2). */
  function freeRel(base: string): string {
    const taken = new Set(visits.list.map(r => nfc(r.rel).toLowerCase()))
    let rel = base
    for (let k = 2; taken.has(nfc(rel).toLowerCase()); k++) rel = base.replace(/\.md$/, ` (${k}).md`)
    return rel
  }

  async function save(e: SubmitEvent) {
    e.preventDefault()
    if (busy) return
    const d = date.trim()
    if (!realDay(d)) { error = VISIT_DATE; return }
    if (d > isoDay(clock.now)) { error = VISIT_FUTURE; return }
    const rec = targetRec
    if (!rec) { error = { text: 'Hãy chọn một người hoặc một gia đình có trong danh sách.', retry: false }; return }
    if (!kind) { error = { text: 'Chưa có Loại thăm nào để chọn. Hãy hiện ít nhất một loại trong trang Danh sách rồi bấm Lưu.', retry: false }; return }
    // A name typed in Đi cùng without Thêm is added, never dropped; an unknown one stops the save (T-180 finding 1).
    if (withName.trim() && !addGoer('Tên trong ô Đi cùng không có trong danh sách Người. Hãy chọn một người trong danh sách, hoặc xoá tên đó, rồi bấm Lưu.')) return
    if ([...note].length > 500) { error = { text: 'Ghi chú ngắn chỉ được dài tối đa 500 chữ cái. Điều riêng tư hãy ghi trong Ghi chú riêng sau khi lưu.', retry: false }; return }
    await settingsStore.load() // the counting mode decides whose marks come off
    const marks = off
    const ch = logVisitChanges({ date: d, target: rec.name, with: goers, kind, note: note.normalize('NFC').trim(), keepFlag: keep }, marks)
    const visit = { ...ch.visit, rel: freeRel(ch.visit.rel), mtimeMs: null }
    // The target first: a file another program holds stops the save before the visit is written, so Lưu again never
    // makes a second visit file (T-179 finding 1). The new visit is last, which keeps its log line its own in main.
    const items: NoteItem[] = [...ch.cleared.map((c, i) => ({ ...c, mtimeMs: marks[i].rec.mtimeMs })), visit]
    busy = true; error = null
    const logText = partLog?.rel === visit.rel ? partLog.log : ch.log
    try { await saveMany(items, logText); saved = visit.rel }
    catch (e) {
      error = plainManyError(e, items.length, 'Lưu')
      if (error.text.startsWith('Đã lưu một phần')) partLog = { rel: visit.rel, log: logText }
    } // a file that appeared meanwhile: Lưu again picks the next number
    finally { busy = false }
  }
</script>

<svelte:window onkeydown={e => { if (asking && e.key === 'Escape') { e.preventDefault(); asking = null } }} />

{#if saved}
  <section class="people-add visit-done" aria-label="Đã ghi lần thăm">
    <p role="status">Đã ghi lần thăm.</p>
    <PrivateNote rel={saved} onDirty={d => (privDirty = d)} />
    <div class="form-actions"><button class="primary" use:focus onclick={done}>Xong</button></div>
  </section>
{:else}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
  <form class="people-add person-form visit-form" aria-label="Ghi lần thăm" onsubmit={save}
    onkeydown={e => { if (e.key === 'Escape' && !asking) { e.preventDefault(); e.stopPropagation(); cancel() } }}>
    <h3 class="wide">Ghi lần thăm</h3>
    <label><span>Ngày</span><input bind:value={date} use:focus placeholder="Năm-tháng-ngày" /></label>
    <label><span>Thăm ai</span><input bind:value={who} list="visit-targets" placeholder="Gõ tên rồi chọn trong danh sách" /></label>
    <datalist id="visit-targets">
      {#each choices as r (r.rel)}<option value={r.name} label={r.rel.startsWith('Gia đình/') ? `${r.name} (Gia đình)` : r.name}></option>{/each}
    </datalist>
    <label><span>Loại</span><select bind:value={kind}>{#each kinds as k (k)}<option value={k}>{k}</option>{/each}</select></label>
    <div class="visit-with">
      <label><span>Đi cùng</span><input bind:value={withName} list="visit-goers" placeholder="Gõ tên rồi bấm Thêm"
        onkeydown={e => { if (e.key === 'Enter') { e.preventDefault(); addGoer() } }} /></label>
      <datalist id="visit-goers">{#each people.list.filter(r => !r.error && nfc(r.name) !== nfc(who.trim())) as r (r.rel)}<option value={r.name}></option>{/each}</datalist>
      <button type="button" onclick={() => addGoer()}>Thêm</button>
      {#if goers.length}
        <ul class="visit-goers">{#each goers as g (g)}<li>{g} <button type="button" aria-label={`Bỏ ${g}`} onclick={() => (goers = goers.filter(x => x !== g))}>Bỏ</button></li>{/each}</ul>
      {/if}
    </div>
    <label class="wide"><span>Ghi chú ngắn</span><textarea bind:value={note} rows="3" maxlength="500"></textarea></label>
    <p class="wide muted">Ghi chú ngắn nằm trong thư mục Hội Thánh. Điều riêng tư hãy ghi trong Ghi chú riêng sau khi lưu.</p>
    {#if off.length}
      <p class="wide visit-marks" id="visit-marks" aria-live="polite">{keep ? `Đánh dấu cần thăm được giữ: ${offText}.` : `Lưu sẽ bỏ đánh dấu cần thăm: ${offText}.`}</p>
      <label class="wide visit-keep"><input type="checkbox" bind:checked={keep} aria-describedby="visit-marks" /><span>Giữ đánh dấu</span></label>
    {/if}
    {#if error}<div role="alert" class="alert wide">{error.text}</div>{/if}
    <div class="form-actions"><button class="primary" type="submit" disabled={busy}>Lưu</button><button type="button" onclick={cancel}>Huỷ</button></div>
  </form>
{/if}

{#if asking}
  <div class="ask-scrim" aria-hidden="true"></div>
  <div class="ask" role="alertdialog" aria-labelledby="visit-ask-title" aria-describedby="visit-ask-text" tabindex="-1">
    <h2 id="visit-ask-title">Bỏ chữ chưa lưu?</h2>
    {#if saved}
      <p id="visit-ask-text">Bạn đã gõ Ghi chú riêng nhưng chưa bấm Lưu ghi chú riêng. Nếu đóng, chữ vừa gõ sẽ mất.</p>
    {:else}
      <p id="visit-ask-text">Bạn đã gõ nhưng chưa bấm Lưu. {askClose ? 'Nếu đóng ô Ghi lần thăm, chữ vừa gõ sẽ mất.' : 'Nếu rời trang này, chữ vừa gõ sẽ mất.'}</p>
    {/if}
    <div class="ask-actions">
      <button class="safe" use:focus onclick={() => (asking = null)}>Ở lại</button>
      <button class="drop" onclick={drop}>{saved || askClose ? 'Bỏ chữ đã gõ' : 'Bỏ và rời đi'}</button>
    </div>
  </div>
{/if}
