<script lang="ts">
  // People list (plan 3 Task 5): accent-free search, status group filter, Thêm người.
  import { clock } from '../clock.svelte'
  import { useNotes, createNote } from '../data.svelte'
  import PersonName from '../components/PersonName.svelte'
  import PersonForm from '../components/PersonForm.svelte'
  import { tick } from 'svelte'
  import { parsePerson, ageAndGrade, personFileName, personNameError } from '../../core/people'
  import { GROUP_LABEL, LISTS, readStatusLists, type StatusGroup } from '../../core/lists'
  import { parsePartialDate } from '../../core/dates'
  import { arr, str } from '../../core/records'
  import { matches } from '../../core/text'
  import { nfc } from '../../core/links'
  import { parseFamily } from '../../core/families'
  import { gatherChiPhai, peopleChiPhai } from '../../core/chiphai'
  import { kept, holdLeave } from '../nav.svelte' // filter and search outlive this page (plan 6 decision 16b)
  import { plainError, PERSON_NAME, type Plain } from '../../shared/errors'
  import Ask from '../components/Ask.svelte'

  const notes = useNotes('Người')
  const lists = useNotes('Danh sách')
  const today = $derived(clock.today)
  const people = $derived.by(() => {
    const l = readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel))
    return notes.list.map(r => {
      const p = parsePerson(r, l)
      const ag = ageAndGrade(p, today)
      const phone = arr<{ so?: unknown }>(r.data, 'dien_thoai')[0]?.so
      return { p, age: ag.grade ?? (ag.age === null ? '' : String(ag.age)), phone: phone == null ? '' : String(phone) }
    })
  })

  const FILTERS: StatusGroup[] = ['trong', 'ngoai', 'dang_den', 'ket_thuc'] // Trong first: it is the default

  // Chi phái filter (gop-y-1 decisions 1-3): broken family notes are left out, as on the Chi phái page.
  const fams = useNotes('Gia đình'), cps = useNotes('Chi phái')
  const families = $derived(fams.list.filter(r => !r.error).map(parseFamily))
  const brokenFams = $derived(fams.list.filter(r => r.error).length)
  const cpNames = $derived(gatherChiPhai(cps.list, families).map(g => g.cp.name))
  const inCp = $derived(peopleChiPhai(families))
  // No Chi phái name at all: no row, and the filter counts as Mọi Chi phái.
  const cpPick = $derived(cpNames.length ? kept.peopleChiPhai : { pick: 'all' as const, name: '' })
  // The chosen name is gone (renamed, deleted): back to Mọi Chi phái once both folders are read, never an empty page.
  $effect(() => {
    if (fams.loading || cps.loading) return
    const k = kept.peopleChiPhai
    if (k.pick === 'one' && !cpNames.includes(k.name)) kept.peopleChiPhai = { pick: 'all', name: '' }
  })
  const cpOk = (rec: { name: string }) => {
    if (cpPick.pick === 'all') return true
    const s = inCp.get(nfc(rec.name))
    return cpPick.pick === 'none' ? !s?.size : !!s?.has(cpPick.name)
  }
  const shown = $derived(people.filter(({ p, phone }) => (kept.peopleGroup === 'all' || p.group === kept.peopleGroup) && cpOk(p.rec) && (!kept.peopleQuery.trim() || matches(kept.peopleQuery, p.name, p.rec.name, p.nickname, phone))))
  // Nobody matches with a Chi phái filter on: name only the filters that are on (decision 3).
  const ways = $derived([kept.peopleGroup === 'all' ? '' : 'bấm Tất cả', 'bấm Mọi Chi phái', kept.peopleQuery.trim() ? 'xoá chữ trong ô tìm' : ''].filter(Boolean))
  const waysText = $derived(ways.length > 1 ? `${ways.slice(0, -1).join(', ')} hoặc ${ways[ways.length - 1]}` : ways[0])

  // Thêm người. A taken name gets ` (YYYY)`; when that is taken too (or no year), ask for a short tag.
  let adding = $state(false)
  let askTag = $state(false)
  let tag = $state('')
  let busy = $state(false)
  let error = $state<Plain | null>(null)

  let addBtn = $state<HTMLButtonElement>()
  const open = () => { adding = true; askTag = false; tag = ''; error = null }
  // Keyboard (T-81 finding 5): the name box gets focus on open; Escape or Huỷ closes and gives focus back to Thêm người.
  async function close() { adding = false; asking = null; formDirty = false; await tick(); addBtn?.focus() }
  const focusFirst = (el: HTMLElement) => { el.querySelector('input')?.focus() }
  // Escape, Huỷ or leaving the page with typed text asks first, as on the person page (T-86 finding 6, T-92).
  let formDirty = $state(false)
  let asking = $state<(() => void) | null>(null)
  $effect(() => holdLeave(() => adding && formDirty, proceed => { asking = proceed }))
  const drop = () => { const go = asking; asking = null; formDirty = false; go?.() }
  const escape = () => { if (formDirty) asking = close; else close() }
  // Ask gives the cursor back to where it was (T-273, T-272 finding 1); moving it here sent it to Họ tên.
  const stay = () => { asking = null }

  async function add(data: Record<string, unknown>, body: string) {
    const name = str(data, 'ho_ten')
    if (!name) { error = { text: 'Hãy gõ họ tên.', retry: false }; return }
    const t = tag.normalize('NFC').trim()
    // A name is a file name, never a path: `../x` or `a/b` would save outside Người/ (T-80 finding 2). Core refuses it too.
    if (/[/\\]/.test(name + t)) { error = { text: 'Họ tên và chữ phân biệt không được có dấu / hoặc \\. Hãy sửa rồi bấm Lưu lại.', retry: false }; return }
    // Characters, names and lengths a Windows file name cannot have (T-81 findings 1-3). Core and the bridge refuse them too.
    const bad = personNameError(name) ?? (askTag && t ? personNameError(`${name} (${t})`) : null)
    if (bad) { error = PERSON_NAME[bad]; return }
    let file: string | null
    if (askTag) {
      if (!t) { error = { text: 'Hãy gõ một chữ ngắn để phân biệt, ví dụ tên chi phái hoặc nơi ở.', retry: false }; return }
      file = personFileName(`${name} (${t})`, 'unknown', new Set(notes.list.map(r => r.name)))
    } else {
      const birth = parsePartialDate(str(data, 'ngay_sinh'))
      file = personFileName(name, typeof birth === 'object' && 'error' in birth ? 'unknown' : birth, new Set(notes.list.map(r => r.name)))
    }
    if (!file) {
      error = { text: askTag ? `Đã có “${name} (${t})”. Hãy chọn chữ khác.` : `Đã có người tên “${name}”. Hãy thêm một chữ ngắn để phân biệt.`, retry: false }
      askTag = true
      return
    }
    busy = true; error = null
    try {
      await createNote(`Người/${file}.md`, data, body, `Thêm người ${file}`)
      await close()
    } catch (e) {
      error = plainError(e, 'create')
      // The file appeared meanwhile (outside the app): ask for a tag instead of overwriting.
      if (/cm:exists/.test(e instanceof Error ? e.message : '')) askTag = true
    } finally { busy = false }
  }

  const focus = (el: HTMLElement) => el.focus()
</script>

<div class="people-bar">
  <input type="search" aria-label="Tìm người" placeholder="Tìm theo tên hoặc số điện thoại" bind:value={kept.peopleQuery} />
  <div class="people-filters" role="group" aria-label="Lọc theo nhóm trạng thái">
    {#each FILTERS as g (g)}<button aria-pressed={kept.peopleGroup === g} onclick={() => (kept.peopleGroup = g)}>{GROUP_LABEL[g]}</button>{/each}
    <button aria-pressed={kept.peopleGroup === 'all'} onclick={() => (kept.peopleGroup = 'all')}>Tất cả</button>
  </div>
  {#if !adding}<button class="primary" bind:this={addBtn} onclick={open}>Thêm người</button>{/if}
</div>
{#if cpNames.length}
  <div class="people-filters people-cp" role="group" aria-label="Lọc theo Chi phái">
    <button aria-pressed={cpPick.pick === 'all'} onclick={() => (kept.peopleChiPhai = { pick: 'all', name: '' })}>Mọi Chi phái</button>
    {#each cpNames as n (n)}<button aria-pressed={cpPick.pick === 'one' && cpPick.name === n} onclick={() => (kept.peopleChiPhai = { pick: 'one', name: n })}>{n}</button>{/each}
    <button aria-pressed={cpPick.pick === 'none'} onclick={() => (kept.peopleChiPhai = { pick: 'none', name: '' })}>Chưa có Chi phái</button>
  </div>
  {#if brokenFams && cpPick.pick !== 'all'}<p class="people-cp-note">{brokenFams} ghi chú gia đình bị lỗi nên người trong đó có thể không đúng Chi phái. Hãy sửa trong Obsidian.</p>{/if}
{/if}

{#if adding}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
  <section class="people-add" aria-label="Thêm người" use:focusFirst onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); escape() } }}>
    <h3>Thêm người</h3>
    {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
    {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}
    <PersonForm data={{}} body="" isNew {busy} onSave={add} onCancel={escape} onDirty={d => (formDirty = d)}>
      {#if askTag}
        <label class="wide">
          <span>Chữ ngắn để phân biệt</span>
          <input bind:value={tag} use:focus placeholder="Ví dụ: Q7, chi phái Bình Thạnh" />
        </label>
      {/if}
    </PersonForm>
  </section>
{/if}

{#if asking}
  <Ask title="Bỏ chữ chưa lưu?" text="Bạn đã gõ nhưng chưa bấm Lưu. Nếu đóng ô Thêm người, chữ vừa gõ sẽ mất."
    safe="Ở lại" act="Bỏ chữ đã gõ" onSafe={stay} onAct={drop} />
{/if}

<p class="people-count" aria-live="polite">{notes.loading && !notes.list.length ? 'Đang đọc…' : `${shown.length} người`}</p>
{#if !shown.length && !(notes.loading && !notes.list.length)}
  <p class="people-none">{cpPick.pick !== 'all' ? `Không có ai khớp các lựa chọn lọc. Hãy ${waysText}.` : kept.peopleQuery.trim() ? `Không tìm thấy ai với “${kept.peopleQuery.trim()}”${kept.peopleGroup === 'all' ? '' : ' trong nhóm này'}. Hãy gõ chữ khác hoặc bấm Tất cả.` : 'Chưa có ai trong nhóm này. Hãy chọn nhóm khác hoặc bấm Tất cả.'}</p>
{/if}
<table class="people-table data-table">
  <thead><tr><th scope="col">Họ tên</th><th scope="col">Tuổi / Lớp</th><th scope="col">Trạng thái</th><th scope="col">Điện thoại</th></tr></thead>
  <tbody>
    {#each shown as { p, age, phone } (p.rec.rel)}
      <tr data-group={p.group}>
        <td class="name"><span class="row-initials" aria-hidden="true">{p.rec.name.split(/\s+/).filter(Boolean).slice(-2).map(w => w[0]).join('').toUpperCase()}</span><PersonName name={p.rec.name} /></td>
        <td>{age}</td>
        <td class="status">{#if p.rec.error}<span class="people-broken">Ghi chú có lỗi</span>{:else}{p.status ?? ''}{/if}</td>
        <td>{phone}</td>
      </tr>
    {/each}
  </tbody>
</table>
