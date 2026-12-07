<script lang="ts">
  // Families list (plan 4 Task 3, docs/plans/plan-4.md "Bridge and pages (plan 4)"): count of current families, accent-free search,
  // Gia đình cũ, Chưa có gia đình with Lập gia đình một người, and Lập gia đình mới. Every write is createNote.
  import { useNotes, createNote } from '../data.svelte'
  import { go } from '../nav.svelte'
  import { tick } from 'svelte'
  import { refocus } from '../refocus'
  import PersonName from '../components/PersonName.svelte'
  import LeaveAsk from '../components/LeaveAsk.svelte'
  import FamilyForm from '../components/FamilyForm.svelte'
  import { familyGroups, type Family } from '../../core/families'
  import { parsePerson } from '../../core/people'
  import { LISTS, readStatusLists } from '../../core/lists'
  import { linkTo, str } from '../../core/records'
  import { matches } from '../../core/text'
  import { plainError, type Plain } from '../../shared/errors'

  const notes = useNotes('Gia đình'), people = useNotes('Người'), lists = useNotes('Danh sách')
  // A broken family note is in none of the lists; while one is broken, nobody is offered a one-person family (T-119).
  const groups = $derived.by(() => {
    const l = readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel))
    return familyGroups(notes.list, people.list.map(r => parsePerson(r, l)))
  })
  const current = $derived(groups.current), old = $derived(groups.old), broken = $derived(groups.broken), alone = $derived(groups.alone)

  let query = $state('')
  const hit = (f: Family) => !query.trim() || matches(query, f.name, f.address, ...f.members.map(m => m.person))
  const shown = $derived(current.filter(hit))
  const shownOld = $derived(old.filter(hit))

  // Lập gia đình mới, empty or filled in for one person (docs/plans/plan-4.md decisions 4, 5).
  let start = $state<Record<string, unknown> | null>(null)
  let formDirty = $state(false)
  let busy = $state(false)
  let error = $state<Plain | null>(null)
  let from: HTMLElement | null = null, bar: HTMLElement
  let opened = 0 // forms opened so far: a save that ends late closes only its own form, never one opened after it (T-279)
  function open(data: Record<string, unknown>, e: MouseEvent) { opened++; from = e.currentTarget as HTMLElement; error = null; start = data }
  async function close(at = opened) { if (at !== opened) return; start = null; await tick(); refocus(from, bar) }
  let leaveAsk: LeaveAsk
  const cancel = () => leaveAsk.closing(close)
  const forOne = (name: string, address: string) => ({ ten: `Gia đình ${name}`, dia_chi: address, thanh_vien: [{ nguoi: linkTo(name), vai: 'Chủ hộ' }] })

  async function add(data: Record<string, unknown>, body: string) {
    const name = str(data, 'ten'), at = opened
    busy = true; error = null
    try {
      await createNote(`Gia đình/${name}.md`, data, body, `Lập gia đình: ${linkTo(name)}`)
      await close(at)
    } catch (e) {
      error = plainError(e, 'group') // a taken name: the form stays filled in to change it
    } finally { busy = false }
  }

  const loading = $derived(notes.loading && !notes.list.length)
</script>

<LeaveAsk dirty={!!start && formDirty} bind:this={leaveAsk} />
<div class="families-bar" bind:this={bar}>
  <input type="search" aria-label="Tìm gia đình" placeholder="Tìm theo tên gia đình, địa chỉ hoặc thành viên" bind:value={query} />
  {#if !start}<button class="primary" onclick={e => open({}, e)}>Lập gia đình mới</button>{/if}
</div>

{#if start}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
  <section class="families-add" aria-label="Lập gia đình mới" onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); cancel() } }}>
    <h3>Lập gia đình mới</h3>
    {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}
    {#key start}<FamilyForm data={start} body="" isNew {busy} {error} onSave={add} onCancel={cancel} onDirty={d => (formDirty = d)} />{/key}
  </section>
{/if}

<p class="families-count" aria-live="polite">{loading ? 'Đang đọc…' : `${current.length} gia đình`}</p>
<table class="families-table data-table">
  <thead><tr><th scope="col">Gia đình</th><th scope="col">Chi phái</th><th scope="col">Thành viên</th><th scope="col">Địa chỉ</th></tr></thead>
  <tbody>
    {#each shown as f (f.rec.rel)}
      <tr>
        <td class="name"><button class="family-name" onclick={() => go('family', f.name)}>{f.name}</button></td>
        <td>{f.chiPhai ?? 'Chưa có Chi phái'}</td>
        <td class="families-members">{#each f.members as m, i (`${m.person}|${i}`)}{i ? ', ' : ''}<PersonName name={m.person} />{/each}</td>
        <td>{f.address}</td>
      </tr>
    {/each}
  </tbody>
  <!-- Look only: the empty and no-match sentences sit inside the table, under its head. -->
  {#if !shown.length && !loading}
    <tfoot><tr class="data-empty"><td colspan="4">
      {#if query.trim()}<p class="families-none">Không tìm thấy gia đình nào với “{query.trim()}”. Hãy gõ chữ khác.</p>
      {:else}<p class="muted">Chưa có gia đình nào. Bấm Lập gia đình mới để thêm.</p>{/if}
    </td></tr></tfoot>
  {/if}
</table>
<div class="families-more">

{#if broken.length}
  <section class="families-broken-section" aria-label="Ghi chú có lỗi">
    <h3>Ghi chú có lỗi</h3>
    <p>Các ghi chú gia đình này có lỗi nên ứng dụng chưa đọc được và không ghi vào. Hãy mở và sửa chúng trong Obsidian.</p>
    <ul>{#each broken as r (r.rel)}<li><button class="family-name" onclick={() => go('family', r.name)}>{r.name}</button> <span class="families-broken">Ghi chú có lỗi</span></li>{/each}</ul>
  </section>
{/if}

<section class="families-none-section" aria-label="Chưa có gia đình">
  <h3>Chưa có gia đình</h3>
  {#if broken.length}
    <p class="muted">Chưa biết ai chưa có gia đình, vì có ghi chú gia đình bị lỗi (xem phần Ghi chú có lỗi). Hãy sửa các ghi chú đó trong Obsidian trước.</p>
  {:else if alone.length}
    <ul class="families-alone">
      {#each alone as p (p.rec.rel)}
        <li>
          <PersonName name={p.rec.name} />
          <button aria-label={`Lập gia đình một người cho ${p.rec.name}`} disabled={!!start && formDirty} onclick={e => open(forOne(p.rec.name, str(p.rec.data, 'dia_chi')), e)}>Lập gia đình một người</button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="muted">Mọi người trong Hội Thánh đều đã có gia đình.</p>
  {/if}
</section>

<section class="families-old" aria-label="Gia đình cũ">
  <h3>Gia đình cũ</h3>
  {#if shownOld.length}
    <ul>{#each shownOld as f (f.rec.rel)}<li><button class="family-name" onclick={() => go('family', f.name)}>{f.name}</button></li>{/each}</ul>
  {:else}
    <p class="muted">Chưa có gia đình nào mà mọi thành viên đã rời đi.</p>
  {/if}
</section>
</div>
