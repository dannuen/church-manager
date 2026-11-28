<script lang="ts">
  // A person's fields (plan 3 Task 5; Task 6 reuses it on the person page). Keys the form does not show
  // stay as they are and in their place: the form edits a copy of `data` and hands it back.
  import { useNotes } from '../data.svelte'
  import { str, linkName, linkTo } from '../../core/records'
  import { setStatus, parsePerson } from '../../core/people'
  import { GROUPS, GROUP_LABEL, LISTS, readStatusLists, readList } from '../../core/lists'
  import type { Snippet } from 'svelte'

  let { data, body, onSave, onCancel, onDirty, readOnly = false, children }: {
    data: Record<string, unknown>; body: string
    onSave(data: Record<string, unknown>, body: string): void; onCancel(): void
    /** Told whether the form holds typed text not yet saved (the person page asks before dropping it). */
    onDirty?(dirty: boolean): void
    readOnly?: boolean; children?: Snippet
  } = $props()

  const lists = useNotes('Danh sách')
  const people = useNotes('Người')
  const status = $derived(readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel)))
  const roles = $derived(readList(lists.list.find(r => r.rel.normalize('NFC') === LISTS.chuc_vu.rel), LISTS.chuc_vu.defaults))

  type Entry = Record<string, unknown>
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
  const HINT: Record<string, string> = {
    ngay_sinh: 'Năm, năm-tháng hoặc năm-tháng-ngày',
    anh: 'Ví dụ: Người/Nguyễn Văn An.jpg',
    dien_thoai: 'Mỗi dòng một số, ví dụ: Nhà: 0901 234 567',
    email: 'Mỗi dòng một địa chỉ',
    ngay_rieng: 'Mỗi dòng một ngày, ví dụ: Ngày cưới: 2010-05-20',
  }
  const isObj = (x: unknown): x is Entry => typeof x === 'object' && x !== null && !Array.isArray(x)
  const t = (x: unknown) => (x == null || typeof x === 'object' ? '' : String(x).trim())
  const pair = (a: unknown, b: unknown) => (t(a) ? `${t(a)}: ${t(b)}` : t(b))
  const split = (val: string) => val.split('\n').map(l => l.trim()).filter(Boolean)

  const clean = (s: string) => s.normalize('NFC').split('\n').map(l => l.trim()).join('\n').trim()

  // List boxes (T-83 finding 4). An item the box can show as one line is "known"; anything else (a plain-text phone,
  // an email not in a list, a nested value) is "other": shown as text under the box and always written back as it was.
  const PAIR: Partial<Record<Kind, [a: string, b: string]>> = { phones: ['nhan', 'so'], dates: ['ten', 'ngay'] }
  const isList = (kind: Kind) => kind === 'phones' || kind === 'emails' || kind === 'dates'
  const scalar = (x: unknown) => x == null || typeof x === 'string' || typeof x === 'number'
  function lineOf(x: unknown, kind: Kind): string | null {
    const ab = PAIR[kind]
    if (!ab) return typeof x === 'string' && x.trim() ? x.trim() : null
    return isObj(x) && scalar(x[ab[0]]) && scalar(x[ab[1]]) && (t(x[ab[0]]) || t(x[ab[1]])) ? pair(x[ab[0]], x[ab[1]]) : null
  }
  const items = (k: string): unknown[] => (Array.isArray(data[k]) ? data[k] as unknown[] : [])
  // A value that is not a list (`email: a@b.c`) is one "other" item.
  const others = (k: string, kind: Kind) => (Array.isArray(data[k]) ? items(k).filter(x => x != null && lineOf(x, kind) === null) : data[k] == null ? [] : [data[k]])
  const otherText = (x: unknown) => (scalar(x) ? String(x) : JSON.stringify(x))

  function show(k: string, kind: Kind): string {
    if (isList(kind)) return items(k).map(x => lineOf(x, kind)).filter(x => x !== null).join('\n')
    if (kind === 'link') return linkName(data[k]) ?? str(data, k)
    return str(data, k)
  }

  // A line that reads the same as an old item reuses that item exactly (its other keys, a number's own text);
  // any other line is a new item. Phones split at the first colon, dates at the last (a date's name may hold one).
  function lines(val: string, k: string, kind: Kind): unknown[] {
    const old = items(k).filter(x => lineOf(x, kind) !== null)
    const used = new Set<number>()
    const box = split(val).map(l => {
      const j = old.findIndex((x, i) => !used.has(i) && clean(lineOf(x, kind)!) === l)
      if (j >= 0) { used.add(j); return old[j] }
      const ab = PAIR[kind]
      if (!ab) return l
      const m = (kind === 'dates' ? /^(.*):\s*(.+)$/ : /^(.*?):\s*(.+)$/).exec(l)
      const [x, y] = m ? [m[1].trim(), m[2].trim()] : kind === 'dates' ? [l, ''] : ['', l]
      const o: Entry = {}
      if (x) o[ab[0]] = x
      if (y) o[ab[1]] = y
      return o
    })
    return [...others(k, kind), ...box]
  }

  function value(val: string, k: string, kind: Kind): unknown {
    if (isList(kind)) return lines(val, k, kind)
    if (kind === 'link') { const n = val.replace(/^\[\[|\]\]$/g, '').trim(); return n ? linkTo(n) : '' }
    return val // a cleared field keeps its key and place
  }

  const start = Object.fromEntries(FIELDS.map(([k, , kind]) => [k, show(k, kind)]))
  let v = $state({ ...start })
  let note = $state(body)
  const startNote = body
  // A new person (an empty form) starts as Khách (PLAN decision 11). A person with no status gets one only when the select changes (T-83 finding 5).
  const was = parsePerson({ rel: '', name: '', data, body, mtimeMs: 0 }, readStatusLists(undefined)).status ?? ''
  const isNew = !Object.keys(data).length
  const st0 = was || 'Khách'
  let st = $state(st0)
  // Cleaned text on both sides: an untouched NFD value is not typed text (T-83 finding 6).
  $effect(() => { onDirty?.(FIELDS.some(([k]) => clean(v[k] ?? '') !== clean(start[k])) || note !== startNote || st !== st0) })

  function save(e: SubmitEvent) {
    e.preventDefault()
    let out: Record<string, unknown> = { ...data }
    for (const [k, , kind] of FIELDS) {
      const val = clean(v[k] ?? '')
      if (val === clean(start[k])) continue // untouched: keep the value exactly as the file has it (rule 12)
      out[k] = value(val, k, kind)
    }
    if (st !== st0 || (isNew && !was)) out = setStatus(out, st, '', new Date())
    onSave(out, note === startNote ? body : note) // untouched notes: the current body, which may hold an outside edit
  }
</script>

<form class="person-form" onsubmit={save}>
  {#each FIELDS as [k, label, kind] (k)}
    <label>
      <span>{label}</span>
      {#if kind === 'gender'}
        <select bind:value={v[k]} disabled={readOnly}>
          <option value="">Chưa rõ</option><option value="nam">nam</option><option value="nữ">nữ</option>
        </select>
      {:else if kind === 'phones' || kind === 'emails' || kind === 'dates'}
        <textarea bind:value={v[k]} readonly={readOnly} rows="2" placeholder={HINT[k]}></textarea>
        {#if others(k, kind).length}
          <small class="muted">Ứng dụng giữ nguyên các mục này như trong tệp (sửa trong Obsidian nếu cần): {others(k, kind).map(otherText).join('; ')}</small>
        {/if}
      {:else}
        <input bind:value={v[k]} readonly={readOnly} placeholder={HINT[k] ?? ''}
          list={kind === 'link' ? 'person-form-people' : k === 'chuc_vu' ? 'person-form-roles' : undefined} />
      {/if}
    </label>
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
    {#if !readOnly}<button class="primary" type="submit">Lưu</button>{/if}
    <button type="button" onclick={onCancel}>Huỷ</button>
  </div>
</form>
