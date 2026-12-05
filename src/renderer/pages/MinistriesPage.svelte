<script lang="ts">
  // Ministries (plan 5 Task 2, docs/plans/plan-5.md "Bridge and pages (plan 5)", decisions 3, 9, 11): Ban theo tuổi (range and count),
  // Ban chức năng (count), Ghi chú có lỗi (not counted), and Thêm ban (createNote; main refuses a taken name).
  import { tick } from 'svelte'
  import { useNotes, createNote } from '../data.svelte'
  import { go } from '../nav.svelte'
  import { parseMinistry, membersOf, type Ministry } from '../../core/ministries'
  import { parsePerson, personNameError } from '../../core/people'
  import { LISTS, readStatusLists } from '../../core/lists'
  import { linkTo } from '../../core/records'
  import { nfc } from '../../core/links'
  import { plainError, GROUP_NAME, AGE_RANGE, type Plain } from '../../shared/errors'
  import { ageRange } from '../age-range'

  const bans = useNotes('Ban ngành'), people = useNotes('Người'), lists = useNotes('Danh sách')
  const status = $derived(readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel)))
  const persons = $derived(people.list.filter(r => !r.error).map(r => parsePerson(r, status)))
  const ok = $derived(bans.list.filter(r => !r.error).map(parseMinistry))
  const broken = $derived(bans.list.filter(r => r.error))
  const count = (m: Ministry) => membersOf(m, persons).length
  // By tuoi_tu (no range last), then name.
  const byAge = $derived(ok.filter(m => m.kind === 'tuoi').sort((a, b) => (a.from ?? 999) - (b.from ?? 999) || a.name.localeCompare(b.name, 'vi')))
  const functional = $derived(ok.filter(m => m.kind === 'chuc_nang').sort((a, b) => a.name.localeCompare(b.name, 'vi')))
  const loading = $derived(bans.loading && !bans.list.length)

  let adding = $state(false), name = $state(''), kind = $state<'tuoi' | 'chuc_nang'>('tuoi'), from = $state(''), to = $state('')
  let busy = $state(false), error = $state<Plain | null>(null)
  let addBtn = $state<HTMLElement | null>(null) // drawn again when the form closes (T-150, WCAG 2.4.3), so focus the new one
  const focus = (el: HTMLElement) => el.focus()
  function open() { name = ''; kind = 'tuoi'; from = ''; to = ''; error = null; adding = true }
  async function close() { adding = false; error = null; await tick(); addBtn?.focus() }

  async function add(e: SubmitEvent) {
    e.preventDefault()
    const n = name.normalize('NFC').trim()
    if (!n) { error = { text: 'Hãy gõ tên ban.', retry: false }; return }
    const bad = /[/\\]/.test(n) ? 'bad_name' : personNameError(n)
    if (bad) { error = GROUP_NAME[bad]; return }
    const range = kind === 'tuoi' ? ageRange(from, to) : null
    if (kind === 'tuoi' && !range) { error = AGE_RANGE; return }
    // The page's own check (decision 11); main checks every note in the vault too.
    const low = nfc(n).toLowerCase()
    if ([...bans.list, ...people.list].some(r => nfc(r.name).toLowerCase() === low)) { error = plainError(new Error('cm:exists'), 'ministry'); return }
    busy = true; error = null
    try {
      await createNote(`Ban ngành/${n}.md`, { ten: n, loai: kind, ...(range ? { tuoi_tu: range[0], tuoi_den: range[1] } : {}) }, '', `Thêm ban: ${linkTo(n)}`)
      await close()
    } catch (err) { error = plainError(err, 'ministry') }
    finally { busy = false }
  }
</script>

{#snippet table(label: string, list: Ministry[], age: boolean)}
  <section class="ministries-group" aria-label={label}>
    <h3>{label}</h3>
    <table class="ministries-table data-table">
      <thead><tr><th scope="col">Ban</th>{#if age}<th scope="col">Độ tuổi</th>{/if}<th scope="col">Số người</th></tr></thead>
      <tbody>
        {#each list as m (m.rec.rel)}
          <tr>
            <td><button class="ministry-name" onclick={() => go('ministry', m.name)}>{m.name}</button></td>
            {#if age}<td class="ministry-range">{m.from !== undefined ? `${m.from}–${m.to} tuổi` : 'Chưa có độ tuổi'}</td>{/if}
            <td class="ministry-count">{count(m)}</td>
          </tr>
        {/each}
      </tbody>
      {#if !list.length}<tfoot><tr class="data-empty"><td colspan={age ? 3 : 2}><p class="muted">Chưa có ban nào.</p></td></tr></tfoot>{/if}
    </table>
  </section>
{/snippet}

<div class="ministries-bar">
  {#if !adding}<button class="primary" onclick={open} bind:this={addBtn}>Thêm ban</button>{/if}
</div>

{#if adding}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
  <form class="ministries-add" aria-label="Thêm ban" onsubmit={add} onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); close() } }}>
    <h3>Thêm ban</h3>
    <label class="span-2"><span>Tên ban</span><input bind:value={name} use:focus placeholder="Ví dụ: Thiếu niên" /></label>
    <label class="span-2"><span>Loại ban</span>
      <select bind:value={kind}><option value="tuoi">Theo tuổi</option><option value="chuc_nang">Chức năng</option></select>
    </label>
    {#if kind === 'tuoi'}
      <label><span>Từ tuổi</span><input bind:value={from} inputmode="numeric" placeholder="Ví dụ: 12" /></label>
      <label><span>Đến tuổi</span><input bind:value={to} inputmode="numeric" placeholder="Ví dụ: 17" /></label>
    {/if}
    {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}
    {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
    <div class="form-actions"><button class="primary" type="submit" disabled={busy}>Lưu</button><button type="button" onclick={close}>Huỷ</button></div>
  </form>
{/if}

{#if loading}<p aria-live="polite">Đang đọc…</p>{/if}
{@render table('Ban theo tuổi', byAge, true)}
{@render table('Ban chức năng', functional, false)}
{#if broken.length}
  <section class="ministries-broken" aria-label="Ghi chú có lỗi">
    <h3>Ghi chú có lỗi</h3>
    <p class="muted">Những ban này có lỗi trong ghi chú nên không được đếm. Hãy sửa trong Obsidian.</p>
    <ul>{#each broken as r (r.rel)}<li><button class="ministry-name" onclick={() => go('ministry', r.name)}>{r.name}</button></li>{/each}</ul>
  </section>
{/if}
