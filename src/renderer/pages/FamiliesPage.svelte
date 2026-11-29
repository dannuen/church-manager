<script lang="ts">
  // Families list (plan 4 Task 3, PLAN "Bridge and pages (plan 4)"): count of current families, accent-free search,
  // Gia đình cũ, Chưa có gia đình with Lập gia đình một người, and Lập gia đình mới. Every write is createNote.
  import { useNotes, createNote } from '../data.svelte'
  import { go } from '../nav.svelte'
  import { tick } from 'svelte'
  import PersonName from '../components/PersonName.svelte'
  import FamilyForm from '../components/FamilyForm.svelte'
  import { parseFamily, withoutFamily } from '../../core/families'
  import { parsePerson } from '../../core/people'
  import { LISTS, readStatusLists } from '../../core/lists'
  import { linkTo, str } from '../../core/records'
  import { matches } from '../../core/text'
  import { plainError, type Plain } from '../../shared/errors'

  const notes = useNotes('Gia đình'), people = useNotes('Người'), lists = useNotes('Danh sách')
  const all = $derived(notes.list.map(parseFamily))
  const current = $derived(all.filter(f => !f.ended))
  const old = $derived(all.filter(f => f.ended))
  const alone = $derived.by(() => {
    const l = readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel))
    return withoutFamily(people.list.map(r => parsePerson(r, l)), all)
  })

  let query = $state('')
  const hit = (f: (typeof all)[number]) => !query.trim() || matches(query, f.name, f.address, ...f.members.map(m => m.person))
  const shown = $derived(current.filter(hit))
  const shownOld = $derived(old.filter(hit))

  // Lập gia đình mới, empty or filled in for one person (PLAN decisions 4, 5).
  let start = $state<Record<string, unknown> | null>(null)
  let busy = $state(false)
  let error = $state<Plain | null>(null)
  let from: HTMLElement | null = null
  function open(data: Record<string, unknown>, e: MouseEvent) { from = e.currentTarget as HTMLElement; error = null; start = data }
  async function close() { start = null; await tick(); from?.focus() }
  const forOne = (name: string, address: string) => ({ ten: `Gia đình ${name}`, dia_chi: address, thanh_vien: [{ nguoi: linkTo(name), vai: 'Chủ hộ' }] })

  async function add(data: Record<string, unknown>, body: string) {
    const name = str(data, 'ten')
    busy = true; error = null
    try {
      await createNote(`Gia đình/${name}.md`, data, body, `Lập gia đình: ${linkTo(name)}`)
      await close()
    } catch (e) {
      error = plainError(e, 'group') // a taken name: the form stays filled in to change it
    } finally { busy = false }
  }

  const loading = $derived(notes.loading && !notes.list.length)
</script>

<div class="families-bar">
  <input type="search" aria-label="Tìm gia đình" placeholder="Tìm theo tên gia đình, địa chỉ hoặc thành viên" bind:value={query} />
  {#if !start}<button class="primary" onclick={e => open({}, e)}>Lập gia đình mới</button>{/if}
</div>

{#if start}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
  <section class="families-add" aria-label="Lập gia đình mới" onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); close() } }}>
    <h3>Lập gia đình mới</h3>
    {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}
    {#key start}<FamilyForm data={start} body="" isNew {busy} {error} onSave={add} onCancel={close} />{/key}
  </section>
{/if}

<p class="families-count" aria-live="polite">{loading ? 'Đang đọc…' : `${current.length} gia đình`}</p>
{#if query.trim() && !shown.length && !loading}
  <p class="families-none">Không tìm thấy gia đình nào với “{query.trim()}”. Hãy gõ chữ khác.</p>
{/if}
<table class="families-table">
  <thead><tr><th scope="col">Gia đình</th><th scope="col">Chi phái</th><th scope="col">Thành viên</th><th scope="col">Địa chỉ</th></tr></thead>
  <tbody>
    {#each shown as f (f.rec.rel)}
      <tr>
        <td class="name"><button class="family-name" onclick={() => go('family', f.name)}>{f.name}</button></td>
        <td>{f.chiPhai ?? 'Chưa có Chi phái'}</td>
        <td>{f.members.map(m => m.person).join(', ')}</td>
        <td>{f.address}</td>
      </tr>
    {/each}
  </tbody>
</table>

<section class="families-none-section" aria-label="Chưa có gia đình">
  <h3>Chưa có gia đình</h3>
  {#if alone.length}
    <ul class="families-alone">
      {#each alone as p (p.rec.rel)}
        <li>
          <PersonName name={p.rec.name} />
          <button aria-label={`Lập gia đình một người cho ${p.rec.name}`} onclick={e => open(forOne(p.rec.name, str(p.rec.data, 'dia_chi')), e)}>Lập gia đình một người</button>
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
