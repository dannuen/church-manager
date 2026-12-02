<script lang="ts">
  // A person's fields (plan 3 Task 5; Task 6 reuses it on the person page). Keys the form does not show
  // stay as they are and in their place: the form edits a copy of `data` and hands it back.
  import { useNotes } from '../data.svelte'
  import { str, linkName, linkTo } from '../../core/records'
  import { setStatus, parsePerson, boxText, boxOthers, boxValue, type BoxKind } from '../../core/people'
  import { GROUPS, GROUP_LABEL, LISTS, readStatusLists, readList } from '../../core/lists'
  import { plainError, type Plain } from '../../shared/errors'
  import type { Snippet } from 'svelte'

  let { data, body, onSave, onCancel, onDirty, readOnly = false, busy = false, isNew = false, family, error = null, children }: {
    data: Record<string, unknown>; body: string
    /** The first current family: its address shows instead of the person's own box, which stays untouched in the file (PLAN decision 8). */
    family?: { name: string; address: string }
    /** Thêm người: a new person starts as Khách. A note with an empty top part is not new (T-99 finding 3). */
    isNew?: boolean
    onSave(data: Record<string, unknown>, body: string): void; onCancel(): void
    /** Told whether the form holds typed text not yet saved (the person page asks before dropping it). */
    onDirty?(dirty: boolean): void
    readOnly?: boolean; children?: Snippet
    /** A save is running: Lưu is off, so a double click saves once (T-84 finding 2). */
    busy?: boolean
    /** The page's save error: shown right under Lưu, where the pastor is looking (T-138). */
    error?: Plain | null
  } = $props()

  const lists = useNotes('Danh sách')
  const people = useNotes('Người')
  const status = $derived(readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel)))
  const roles = $derived(readList(lists.list.find(r => r.rel.normalize('NFC') === LISTS.chuc_vu.rel), LISTS.chuc_vu.defaults))

  type Kind = 'text' | 'gender' | 'link' | 'phones' | 'emails' | 'dates'
  // Every spec §6.2 field, in the order a new file gets them (PLAN: person keys). Lists are one item per line.
  const FIELDS: [key: string, label: string, kind: Kind][] = [
    ['ho_ten', 'Họ tên', 'text'], ['danh_xung', 'Danh xưng', 'text'], ['ten_goi', 'Tên gọi', 'text'], ['gioi_tinh', 'Giới tính', 'gender'],
    ['ngay_sinh', 'Ngày sinh', 'text'], ['anh', 'Ảnh (tệp trong thư mục ảnh)', 'text'],
    ['dien_thoai', 'Điện thoại', 'phones'], ['email', 'Email', 'emails'], ['dia_chi', 'Địa chỉ', 'text'], ['zalo', 'Zalo', 'text'], ['facebook', 'Facebook', 'text'],
    ['cong_ty', 'Công ty', 'text'], ['chuc_danh', 'Chức danh', 'text'], ['phong_ban', 'Phòng ban', 'text'],
    ['ngay_rieng', 'Ngày đáng nhớ khác', 'dates'],
    ['chuc_vu', 'Chức vụ', 'text'], ['nguoi_phu_trach', 'Người phụ trách', 'link'], ['nguoi_cham_soc', 'Người chăm sóc', 'link'], ['cach_gap', 'Cách gặp', 'text'],
  ]
  // Look only (design step D2): a small heading before the first field of each group.
  const GROUP_HEADS: Record<string, string> = { ho_ten: 'Cơ bản', dien_thoai: 'Liên hệ', cong_ty: 'Công việc', chuc_vu: 'Hội Thánh' }
  const HINT: Record<string, string> = {
    ngay_sinh: 'Năm, năm-tháng hoặc năm-tháng-ngày',
    anh: 'Ví dụ: Người/Nguyễn Văn An.jpg',
    dien_thoai: 'Mỗi dòng một số, ví dụ: Nhà: 0901 234 567',
    email: 'Mỗi dòng một địa chỉ',
    ngay_rieng: 'Mỗi dòng một ngày, ví dụ: Ngày cưới: 2010-05-20',
  }
  const clean = (s: string) => s.normalize('NFC').split('\n').map(l => l.trim()).join('\n').trim()

  // List boxes: core `boxValue` diffs per item, so only what the pastor typed changes (T-83 finding 4, T-86 findings 1, 2).
  const isList = (kind: Kind): kind is BoxKind => kind === 'phones' || kind === 'emails' || kind === 'dates'
  const otherText = (x: unknown) => (x == null || typeof x !== 'object' ? String(x) : JSON.stringify(x))

  function show(k: string, kind: Kind): string {
    if (isList(kind)) return boxText(data[k], kind)
    if (kind === 'link') return linkName(data[k]) ?? str(data, k)
    return str(data, k)
  }

  function value(val: string, k: string, kind: Kind): unknown {
    if (isList(kind)) return boxValue(data[k], kind, val)
    if (kind === 'link') { const n = val.replace(/^\[\[|\]\]$/g, '').trim(); return n ? linkTo(n) : '' }
    return val // a cleared field keeps its key and place
  }

  const start = Object.fromEntries(FIELDS.map(([k, , kind]) => [k, show(k, kind)]))
  let v = $state({ ...start })
  let note = $state(body)
  const startNote = body
  // A new person (an empty form) starts as Khách (PLAN decision 11). A person with no status gets one only when the select changes (T-83 finding 5).
  const was = parsePerson({ rel: '', name: '', data, body, mtimeMs: 0 }, readStatusLists(undefined)).status ?? ''
  const st0 = was || 'Khách'
  let st = $state(st0)
  // Cleaned text on both sides: an untouched NFD value is not typed text (T-83 finding 6).
  // Text that is in the file now (saved, e.g. before a rename stopped part-way) is not unsaved text either, so Huỷ does not ask.
  // While a family is set the own `dia_chi` box is hidden: its typed text is neither unsaved text nor saved (T-123 finding 1).
  const hidden = (k: string) => k === 'dia_chi' && !!family
  const differs = (from: Record<string, string>, b: string, s: string) => FIELDS.some(([k]) => !hidden(k) && clean(v[k] ?? '') !== clean(from[k])) || note !== b || st !== s
  $effect(() => {
    const now = Object.fromEntries(FIELDS.map(([k, , kind]) => [k, show(k, kind)]))
    const stNow = parsePerson({ rel: '', name: '', data, body, mtimeMs: 0 }, readStatusLists(undefined)).status || 'Khách'
    onDirty?.(differs(start, startNote, st0) && differs(now, body, stNow))
  })

  // Chọn ảnh… (PLAN decision 12): a picked path replaces the box text; cancel changes nothing; Lưu saves it as usual.
  let photoError = $state<Plain | null>(null)
  async function pickPhoto() {
    try {
      const p = await window.church.pickPhoto()
      photoError = null
      if (p !== null) v.anh = p
    } catch (e) { photoError = plainError(e) }
  }

  const near = (el: HTMLElement) => el.scrollIntoView({ block: 'nearest' })

  function save(e: SubmitEvent) {
    e.preventDefault()
    if (busy) return
    let out: Record<string, unknown> = { ...data }
    for (const [k, , kind] of FIELDS) {
      const val = clean(v[k] ?? '')
      if (hidden(k) || val === clean(start[k])) continue // untouched: keep the value exactly as the file has it (rule 12)
      out[k] = value(val, k, kind)
    }
    if (st !== st0 || (isNew && !was)) out = setStatus(out, st, '', new Date())
    onSave(out, note === startNote ? body : note) // untouched notes: the current body, which may hold an outside edit
  }
</script>

<form class="person-form" onsubmit={save}>
  {#each FIELDS as [k, label, kind] (k)}
    {#if GROUP_HEADS[k]}<h4 class="form-group">{GROUP_HEADS[k]}</h4>{/if}
    {#if k === 'dia_chi' && family}
      <p class="wide muted person-form-family">{`Địa chỉ của ${family.name}: ${family.address || 'chưa có'}. Hãy sửa địa chỉ ở trang của gia đình.`}</p>
    {:else if k === 'anh'}
    <!-- The button sits outside the label, so the label names only the box. -->
    <div class="photo-field">
      <label>
        <span>{label}</span>
        <input bind:value={v[k]} readonly={readOnly} placeholder={HINT[k]} />
      </label>
      {#if !readOnly}<button type="button" onclick={pickPhoto}>Chọn ảnh…</button>{/if}
    </div>
    {#if photoError}<div role="alert" class="alert wide">{photoError.text}</div>{/if}
    {:else}
    <label>
      <span>{label}</span>
      {#if kind === 'gender'}
        <select bind:value={v[k]} disabled={readOnly}>
          <option value="">Chưa rõ</option><option value="nam">nam</option><option value="nữ">nữ</option>
        </select>
      {:else if isList(kind)}
        <textarea bind:value={v[k]} readonly={readOnly} rows="2" placeholder={HINT[k]}></textarea>
        {#if boxOthers(data[k], kind).length}
          <small class="muted">Ứng dụng giữ nguyên các mục này như trong tệp (sửa trong Obsidian nếu cần): {boxOthers(data[k], kind).map(otherText).join('; ')}</small>
        {/if}
      {:else}
        <input bind:value={v[k]} readonly={readOnly} placeholder={HINT[k] ?? ''}
          list={kind === 'link' ? 'person-form-people' : k === 'chuc_vu' ? 'person-form-roles' : undefined} />
      {/if}
    </label>
    {/if}
  {/each}
  <datalist id="person-form-people">{#each people.list as r (r.rel)}<option value={r.name}></option>{/each}</datalist>
  <datalist id="person-form-roles">{#each roles.items.filter(x => !roles.hidden.includes(x)) as x (x)}<option value={x}></option>{/each}</datalist>
  <label>
    <span>Trạng thái</span>
    <select bind:value={st} disabled={readOnly}>
      {#if was && !GROUPS.some(g => status.groups[g].includes(was))}<option value={was}>{was}</option>{/if}
      {#each GROUPS as g (g)}
        <optgroup label={GROUP_LABEL[g]}>
          {#each status.groups[g].filter(s => s === was || !status.hidden.includes(s)) as s (s)}<option value={s}>{s}</option>{/each}
        </optgroup>
      {/each}
    </select>
  </label>
  <label class="wide">
    <span>Ghi chú chung</span>
    <textarea bind:value={note} readonly={readOnly} rows="4"></textarea>
  </label>
  {@render children?.()}
  <div class="form-actions">
    {#if !readOnly}<button class="primary" type="submit" disabled={busy}>Lưu</button>{/if}
    <button type="button" onclick={onCancel}>Huỷ</button>
  </div>
  <!-- Under Lưu, and brought into the window when Lưu sits at its bottom edge (T-134 finding 1). -->
  {#if error}<div role="alert" class="alert wide" use:near>{error.text}</div>{/if}
</form>
