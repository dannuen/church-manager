<script lang="ts">
  // A family's fields (plan 4 Task 3; docs/plans/plan-4.md decision 4). New: name, Chi phái, address, first member with role and date.
  // Sửa: address and shared notes, plus an optional Chi phái picker for a family with none (empty keeps it with none, gop-y-1 decision 5). Keys the form does not show stay as they are.
  import { useNotes } from '../data.svelte'
  import { str } from '../../core/records'
  import { personNameError, nameTaken, isObj } from '../../core/people'
  import { parseFamily, personOf, addMember, moveChiPhai, entriesOf, endsBefore, lastChiPhaiDate } from '../../core/families'
  import { gatherChiPhai } from '../../core/chiphai'
  import { LISTS, readList } from '../../core/lists'
  import { realDate } from '../../core/dates'
  import { badDate, GROUP, GROUP_NAME, EARLY_MOVE_EDIT, type Plain } from '../../shared/errors'

  let { data, body, onSave, onCancel, onDirty, isNew = false, busy = false, error = null }: {
    data: Record<string, unknown>; body: string
    onSave(data: Record<string, unknown>, body: string): void; onCancel(): void
    /** Told whether the form holds typed text not yet saved (the page asks before dropping it). */
    onDirty?(dirty: boolean): void
    /** Lập gia đình mới (or một người, with `data` filled in). */
    isNew?: boolean
    /** A save is running: Lưu is off. */
    busy?: boolean
    /** The page's save error (shown in the same alert as the form's own checks). */
    error?: Plain | null
  } = $props()

  const fams = useNotes('Gia đình'), cps = useNotes('Chi phái'), people = useNotes('Người'), lists = useNotes('Danh sách')
  const cpNames = $derived(gatherChiPhai(cps.list, fams.list.map(parseFamily)).map(g => g.cp.name))
  const roles = $derived.by(() => {
    const l = readList(lists.list.find(r => r.rel.normalize('NFC') === LISTS.vai_tro.rel), LISTS.vai_tro.defaults)
    return l.items.filter(x => !l.hidden.includes(x))
  })
  const hasCp = parseFamily({ rel: '', name: '', data, body, mtimeMs: 0 }).chiPhai !== null
  const first = entriesOf(data, 'thanh_vien').filter(isObj)[0]

  let ten = $state(str(data, 'ten'))
  let address = $state(str(data, 'dia_chi'))
  let cp = $state('')
  let member = $state(first ? personOf(first.nguoi) : '')
  let role = $state(first ? str(first, 'vai') || 'Chủ hộ' : 'Chủ hộ')
  let since = $state('')
  let note = $state(body)
  // Untouched boxes take the file as it is now (it may hold an outside edit), as PersonForm does (T-132).
  const startAddress = address, startNote = body
  const typed = () => JSON.stringify([ten, address, cp, member, role, since, note])
  const start = typed()
  $effect(() => onDirty?.(typed() !== start))
  let own = $state<Plain | null>(null)

  const nfc = (s: string) => s.normalize('NFC').trim()

  // A first member whose only family note is broken may already have a family the app cannot read (T-120 risk): main's
  // backlinks still sees the broken note's [[links]], so the pick is refused while any family note is broken.
  let inBroken = $state<string | null>(null), checking = $state(false)
  $effect(() => {
    const who = nfc(member), bad = fams.list.filter(r => r.error)
    inBroken = null
    if (!isNew || !bad.length || !people.list.some(r => r.name === who)) { checking = false; return }
    if (fams.list.some(r => !r.error && parseFamily(r).members.some(m => m.person === who))) { checking = false; return }
    checking = true
    let stale = false
    window.church.backlinks(who).then(rels => {
      if (stale) return
      const hit = bad.find(r => rels.some(x => x.normalize('NFC') === r.rel.normalize('NFC')))
      inBroken = hit ? hit.name : null; checking = false
    }, () => { if (!stale) checking = false })
    return () => { stale = true }
  })
  const brokenMsg = $derived<Plain | null>(inBroken ? { text: `${nfc(member)} có trong ghi chú ${inBroken} đang bị lỗi, nên chưa biết người này đã có gia đình hay chưa. Hãy sửa ghi chú đó trong Obsidian trước, hoặc chọn người khác.`, retry: false } : null)
  const shown = $derived(own ?? error ?? brokenMsg)
  const ready = $derived(isNew ? !!(nfc(ten) && cp && nfc(member)) && !inBroken && !checking : true)

  const pad = (n: number) => String(n).padStart(2, '0')
  const now = new Date(), month = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
  // YYYY, YYYY-MM or YYYY-MM-DD that is a real date (the plan 3 rule on the person page).

  function save(e: SubmitEvent) {
    e.preventDefault()
    if (busy || !ready) return
    own = null
    const out: Record<string, unknown> = isNew ? { ten: nfc(ten), dia_chi: nfc(address) } : { ...data }
    if (isNew) {
      const name = nfc(ten)
      const bad = personNameError(name)
      if (bad) { own = GROUP_NAME[bad]; return }
      // A name another note (or a Chi phái link) already uses would be moved by a later rename (T-117 finding 2); main checks it too.
      if (nameTaken(name, [...fams.list, ...cps.list, ...people.list].map(r => r.name).concat(cpNames))) { own = GROUP.exists; return }
      const who = nfc(member)
      if (!people.list.some(r => !r.error && r.name === who)) { own = { text: 'Hãy chọn một người có trong danh sách Người cho ô Thành viên đầu tiên.', retry: false }; return }
      const d = nfc(since)
      if (d && !realDate(d)) { own = badDate(); return }
      // A blank date never reaches the core: it means this month (PLAN: dates typed in plan 4 forms).
      onSave(addMember(moveChiPhai(out, cp, d || month), who, role, d || month), note)
      return
    }
    if (nfc(address) !== nfc(startAddress)) out.dia_chi = nfc(address)
    // A family may have no Chi phái (gop-y-1 decision 5, after Bỏ khỏi Chi phái): Sửa saves the address and notes without one.
    // A Chi phái added here starts this month, never before the end of its last stay (decision 14).
    const last = lastChiPhaiDate(data)
    if (!hasCp && cp && endsBefore(month, last)) { own = EARLY_MOVE_EDIT(str(data, 'ten'), last); return }
    onSave(hasCp || !cp ? out : moveChiPhai(out, cp, month), note === startNote ? body : note)
  }

  const focus = (el: HTMLElement) => el.focus()
</script>

<form class="family-form family-fields" onsubmit={save}>
  {#if shown}<div role="alert" class="alert">{shown.text}</div>{/if}
  <!-- Look only: the shared four-column form grid (design/STYLE.md, Form layout), in sections. -->
  <fieldset class="form-section">
    <legend class="form-group">Gia đình</legend>
    {#if isNew}
      <label class="span-2"><span>Tên gia đình</span><input bind:value={ten} use:focus placeholder="Ví dụ: Gia đình Trần Văn Hùng" /></label>
    {/if}
    {#if isNew || !hasCp}
      <label class="span-2">
        <span>Chi phái</span>
        <select bind:value={cp}>
          <option value="" disabled={isNew}>{isNew ? 'Chọn Chi phái' : 'Chưa có Chi phái'}</option>
          {#each cpNames as n (n)}<option value={n}>{n}</option>{/each}
        </select>
      </label>
    {/if}
    <label class="wide"><span>Địa chỉ</span><input bind:value={address} /></label>
  </fieldset>
  {#if isNew}
    <fieldset class="form-section">
      <legend class="form-group">Thành viên đầu tiên</legend>
      <label class="wide">
        <span>Thành viên đầu tiên</span>
        <input bind:value={member} list="family-form-people" placeholder="Gõ tên rồi chọn trong danh sách" />
      </label>
      <datalist id="family-form-people">{#each people.list.filter(r => !r.error) as r (r.rel)}<option value={r.name}></option>{/each}</datalist>
      <label class="span-2">
        <span>Vai trò</span>
        <select bind:value={role}>
          {#if role && !roles.includes(role)}<option value={role}>{role}</option>{/if}
          {#each roles as x (x)}<option value={x}>{x}</option>{/each}
        </select>
      </label>
      <label class="span-2"><span>Từ ngày</span><input bind:value={since} placeholder={`Để trống là tháng này (${month})`} /></label>
    </fieldset>
  {/if}
  <fieldset class="form-section">
    <legend class="form-group">Ghi chú</legend>
    <label class="wide"><span>Ghi chú chung</span><textarea bind:value={note} rows="3"></textarea></label>
  </fieldset>
  <div class="form-actions">
    <button class="primary" type="submit" disabled={busy || !ready}>Lưu</button>
    <button type="button" onclick={onCancel}>Huỷ</button>
  </div>
</form>
