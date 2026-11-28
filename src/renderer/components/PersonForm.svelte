<script lang="ts">
  // A person's fields (plan 3 Task 5; Task 6 reuses it on the person page). Keys the form does not show
  // stay as they are and in their place: the form edits a copy of `data` and hands it back.
  import { useNotes } from '../data.svelte'
  import { str, arr } from '../../core/records'
  import { setStatus, parsePerson } from '../../core/people'
  import { GROUPS, GROUP_LABEL, LISTS, readStatusLists } from '../../core/lists'
  import type { Snippet } from 'svelte'

  let { data, body, onSave, onCancel, readOnly = false, children }: {
    data: Record<string, unknown>; body: string
    onSave(data: Record<string, unknown>, body: string): void; onCancel(): void
    readOnly?: boolean; children?: Snippet
  } = $props()

  const lists = useNotes('Danh sách')
  const status = $derived(readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel)))

  type Phone = { nhan?: string; so?: string }
  // Text fields in the order a new file gets them (PLAN: person keys).
  const FIELDS: [key: string, label: string][] = [
    ['ho_ten', 'Họ tên'], ['danh_xung', 'Danh xưng'], ['ten_goi', 'Tên gọi'], ['gioi_tinh', 'Giới tính'], ['ngay_sinh', 'Ngày sinh'],
    ['dien_thoai', 'Điện thoại'], ['dia_chi', 'Địa chỉ'],
  ]
  const start = Object.fromEntries(FIELDS.map(([k]) => [k, k === 'dien_thoai' ? String(arr<Phone>(data, k)[0]?.so ?? '').trim() : str(data, k)]))
  let v = $state({ ...start })
  let note = $state(body)
  // A new person starts as Khách (PLAN decision 11).
  const was = parsePerson({ rel: '', name: '', data, body, mtimeMs: 0 }, readStatusLists(undefined)).status ?? ''
  let st = $state(was || 'Khách')

  function save(e: SubmitEvent) {
    e.preventDefault()
    let out: Record<string, unknown> = { ...data }
    for (const [k] of FIELDS) {
      const val = (v[k] ?? '').normalize('NFC').trim()
      if (val === start[k]) continue // untouched: keep the value exactly as the file has it (rule 12)
      if (k === 'dien_thoai') {
        const old = arr<Phone>(data, k)
        out[k] = val ? [{ ...old[0], so: val }, ...old.slice(1)] : old.slice(1)
      } else out[k] = val // a cleared field keeps its key and place
    }
    if (st !== was) out = setStatus(out, st, '', new Date())
    onSave(out, note)
  }
</script>

<form class="person-form" onsubmit={save}>
  {#each FIELDS as [k, label] (k)}
    <label>
      <span>{label}</span>
      {#if k === 'gioi_tinh'}
        <select bind:value={v[k]} disabled={readOnly}>
          <option value="">Chưa rõ</option><option value="nam">nam</option><option value="nữ">nữ</option>
        </select>
      {:else}
        <input bind:value={v[k]} readonly={readOnly} placeholder={k === 'ngay_sinh' ? 'Năm, năm-tháng hoặc năm-tháng-ngày' : ''} />
      {/if}
    </label>
  {/each}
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
