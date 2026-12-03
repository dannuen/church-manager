<script lang="ts">
  // Ghi lần thăm (plan 6 decisions 2, 4, 5, 8): one saveMany writes the new visit and, when the target note is flagged and
  // Giữ đánh dấu is not ticked, the target without `can_tham`; one log line. After the save, a private note for the visit
  // (kept in the Hub only) and Xong.
  import { useNotes, saveMany } from '../data.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import PrivateNote from './PrivateNote.svelte'
  import { flagOf, logVisitChanges } from '../../core/care'
  import { LISTS, readList } from '../../core/lists'
  import { linkTo } from '../../core/records'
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
  $effect(() => { if (!kind && kinds.length) kind = kinds[0] })

  const targetRec = $derived(choices.find(r => nfc(r.name) === nfc(who.trim())))
  const flagged = $derived(!!targetRec && !!flagOf(targetRec.data))
  const focus = (el: HTMLElement) => el.focus()

  const realDay = (s: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
    const [y, m, d] = s.split('-').map(Number), t = new Date(y, m - 1, d)
    return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d
  }

  function addGoer() {
    const n = nfc(withName.trim())
    if (!people.list.some(r => !r.error && nfc(r.name) === n)) { error = { text: 'Hãy chọn một người có trong danh sách Người.', retry: false }; return }
    error = null
    if (!goers.includes(n) && n !== nfc(who.trim())) goers = [...goers, n]
    withName = ''
  }

  /** `Thăm viếng/<ngay> <tên>.md`, else ` (2)`, ` (3)`… (letter case ignored, NFC; PLAN decision 2). */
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
    if ([...note].length > 500) { error = { text: 'Ghi chú ngắn chỉ được dài tối đa 500 chữ cái. Điều riêng tư hãy ghi trong Ghi chú riêng sau khi lưu.', retry: false }; return }
    const ch = logVisitChanges({ date: d, target: rec.name, with: goers, kind, note: note.normalize('NFC').trim(), keepFlag: flagged && keep }, rec)
    const visit = { ...ch.visit, rel: freeRel(ch.visit.rel), mtimeMs: null }
    const items: NoteItem[] = [visit, ...(ch.target ? [{ ...ch.target, mtimeMs: rec.mtimeMs }] : [])]
    busy = true; error = null
    try { await saveMany(items, `Ghi lần thăm ${linkTo(rec.name)}`); saved = visit.rel }
    catch (e) { error = plainManyError(e, items.length) } // a file that appeared meanwhile: Lưu again picks the next number
    finally { busy = false }
  }
</script>

{#if saved}
  <section class="people-add visit-done" aria-label="Đã ghi lần thăm">
    <p role="status">Đã ghi lần thăm.</p>
    <PrivateNote rel={saved} />
    <div class="form-actions"><button class="primary" use:focus onclick={onDone}>Xong</button></div>
  </section>
{:else}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
  <form class="people-add person-form visit-form" aria-label="Ghi lần thăm" onsubmit={save}
    onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); onDone() } }}>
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
      <button type="button" onclick={addGoer}>Thêm</button>
      {#if goers.length}
        <ul class="visit-goers">{#each goers as g (g)}<li>{g} <button type="button" aria-label={`Bỏ ${g}`} onclick={() => (goers = goers.filter(x => x !== g))}>Bỏ</button></li>{/each}</ul>
      {/if}
    </div>
    <label class="wide"><span>Ghi chú ngắn</span><textarea bind:value={note} rows="3" maxlength="500"></textarea></label>
    <p class="wide muted">Ghi chú ngắn nằm trong thư mục Hội Thánh. Điều riêng tư hãy ghi trong Ghi chú riêng sau khi lưu.</p>
    {#if flagged}<label class="wide visit-keep"><input type="checkbox" bind:checked={keep} /><span>Giữ đánh dấu</span></label>{/if}
    {#if error}<div role="alert" class="alert wide">{error.text}</div>{/if}
    <div class="form-actions"><button class="primary" type="submit" disabled={busy}>Lưu</button><button type="button" onclick={onDone}>Huỷ</button></div>
  </form>
{/if}
