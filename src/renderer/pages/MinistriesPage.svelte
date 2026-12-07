<script lang="ts">
  // Ministries (plan 5 Task 2, docs/plans/plan-5.md "Bridge and pages (plan 5)", decisions 3, 9, 11): Ban theo tuổi (range and count),
  // Ban theo giới tính (Nam or Nữ and count, decision 23), Ban chức năng (count), Ghi chú có lỗi (not counted), and Thêm ban (createNote; main refuses a taken name).
  import { tick } from 'svelte'
  import LeaveAsk from '../components/LeaveAsk.svelte'
  import { useNotes, createNote } from '../data.svelte'
  import { go } from '../nav.svelte'
  import { parseMinistry, membersOf, DEFAULT_MIN_AGE, type Ministry } from '../../core/ministries'
  import { parsePerson, personNameError } from '../../core/people'
  import { LISTS, readStatusLists } from '../../core/lists'
  import { linkTo } from '../../core/records'
  import { nfc } from '../../core/links'
  import { plainError, GROUP_NAME, AGE_RANGE, MIN_AGE, NO_GENDER, type Plain } from '../../shared/errors'
  import { ageRange, minAge, GENDER_LABEL } from '../age-range'

  const bans = useNotes('Ban ngành'), people = useNotes('Người'), lists = useNotes('Danh sách')
  const status = $derived(readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel)))
  const persons = $derived(people.list.filter(r => !r.error).map(r => parsePerson(r, status)))
  const ok = $derived(bans.list.filter(r => !r.error).map(parseMinistry))
  const broken = $derived(bans.list.filter(r => r.error))
  const count = (m: Ministry) => membersOf(m, persons).length
  // By tuoi_tu (no range last), then name.
  const byAge = $derived(ok.filter(m => m.kind === 'tuoi').sort((a, b) => (a.from ?? 999) - (b.from ?? 999) || a.name.localeCompare(b.name, 'vi')))
  const byName = (kind: Ministry['kind']) => ok.filter(m => m.kind === kind).sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  const byGender = $derived(byName('gioi_tinh'))
  const functional = $derived(byName('chuc_nang'))
  const rangeText = (m: Ministry) => (m.from !== undefined ? `${m.from}–${m.to} tuổi` : 'Chưa có độ tuổi')
  const genderText = (m: Ministry) => (m.gender ? GENDER_LABEL[m.gender] : 'Chưa có giới tính')
  const loading = $derived(bans.loading && !bans.list.length)

  let adding = $state(false), name = $state(''), kind = $state<Ministry['kind']>('tuoi'), from = $state(''), to = $state('')
  let gender = $state<'' | 'nam' | 'nữ'>(''), min = $state('')
  let busy = $state(false), error = $state<Plain | null>(null)
  let addBtn = $state<HTMLElement | null>(null) // drawn again when the form closes (T-150, WCAG 2.4.3), so focus the new one
  const focus = (el: HTMLElement) => el.focus()
  let opened = 0 // forms opened so far: a save that ends late closes only its own form, never one opened after it (T-279)
  function open() { opened++; name = ''; kind = 'tuoi'; from = ''; to = ''; gender = ''; min = String(DEFAULT_MIN_AGE); error = null; adding = true }
  async function close(at = opened) { if (at !== opened) return; adding = false; error = null; await tick(); addBtn?.focus() }

  const dirty = $derived(adding && !!(name.trim() || from.trim() || to.trim() || gender || min !== String(DEFAULT_MIN_AGE)))
  let leaveAsk: LeaveAsk
  const cancel = () => leaveAsk.closing(close)

  async function add(e: SubmitEvent) {
    e.preventDefault()
    const n = name.normalize('NFC').trim()
    if (!n) { error = { text: 'Hãy gõ tên ban.', retry: false }; return }
    const bad = /[/\\]/.test(n) ? 'bad_name' : personNameError(n)
    if (bad) { error = GROUP_NAME[bad]; return }
    const range = kind === 'tuoi' ? ageRange(from, to) : null
    if (kind === 'tuoi' && !range) { error = AGE_RANGE; return }
    const youngest = minAge(min)
    if (kind === 'gioi_tinh' && !gender) { error = NO_GENDER; return }
    if (kind === 'gioi_tinh' && youngest === null) { error = MIN_AGE; return }
    // The page's own check (decision 11); main checks every note in the vault too.
    const low = nfc(n).toLowerCase()
    if ([...bans.list, ...people.list].some(r => nfc(r.name).toLowerCase() === low)) { error = plainError(new Error('cm:exists'), 'ministry'); return }
    const at = opened
    busy = true; error = null
    try {
      await createNote(`Ban ngành/${n}.md`, { ten: n, loai: kind, ...(range ? { tuoi_tu: range[0], tuoi_den: range[1] } : {}), ...(kind === 'gioi_tinh' ? { gioi_tinh: gender, tuoi_tu: youngest } : {}) }, '', `Thêm ban: ${linkTo(n)}`)
      await close(at)
    } catch (err) { error = plainError(err, 'ministry') }
    finally { busy = false }
  }
</script>

{#snippet table(label: string, list: Ministry[], col = '', text: (m: Ministry) => string = () => '')}
  <section class="ministries-group" aria-label={label}>
    <h3>{label}</h3>
    <table class="ministries-table data-table">
      <thead><tr><th scope="col">Ban</th>{#if col}<th scope="col">{col}</th>{/if}<th scope="col">Số người</th></tr></thead>
      <tbody>
        {#each list as m (m.rec.rel)}
          <tr>
            <td><button class="ministry-name" onclick={() => go('ministry', m.name)}>{m.name}</button></td>
            {#if col}<td class="ministry-range">{text(m)}</td>{/if}
            <td class="ministry-count">{count(m)}</td>
          </tr>
        {/each}
      </tbody>
      {#if !list.length}<tfoot><tr class="data-empty"><td colspan={col ? 3 : 2}><p class="muted">Chưa có ban nào.</p></td></tr></tfoot>{/if}
    </table>
  </section>
{/snippet}

<LeaveAsk {dirty} bind:this={leaveAsk} />
<div class="ministries-bar">
  {#if !adding}<button class="primary" onclick={open} bind:this={addBtn}>Thêm ban</button>{/if}
</div>

{#if adding}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape bubbles up from the boxes inside the form) -->
  <form class="ministries-add" aria-label="Thêm ban" onsubmit={add} onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); cancel() } }}>
    <h3>Thêm ban</h3>
    <label class="span-2"><span>Tên ban</span><input bind:value={name} use:focus placeholder="Ví dụ: Thiếu niên" /></label>
    <label class="span-2"><span>Loại ban</span>
      <select bind:value={kind}><option value="tuoi">Theo tuổi</option><option value="gioi_tinh">Theo giới tính</option><option value="chuc_nang">Chức năng</option></select>
    </label>
    {#if kind === 'tuoi'}
      <label><span>Từ tuổi</span><input bind:value={from} inputmode="numeric" placeholder="Ví dụ: 12" /></label>
      <label><span>Đến tuổi</span><input bind:value={to} inputmode="numeric" placeholder="Ví dụ: 17" /></label>
    {:else if kind === 'gioi_tinh'}
      <label><span>Giới tính</span><select bind:value={gender}><option value="">Chọn…</option><option value="nam">Nam</option><option value="nữ">Nữ</option></select></label>
      <label><span>Từ tuổi</span><input bind:value={min} inputmode="numeric" /></label>
    {/if}
    {#if busy}<p aria-live="polite">Đang lưu…</p>{/if}
    {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
    <div class="form-actions"><button class="primary" type="submit" disabled={busy}>Lưu</button><button type="button" onclick={cancel}>Huỷ</button></div>
  </form>
{/if}

{#if loading}<p aria-live="polite">Đang đọc…</p>{/if}
{@render table('Ban theo tuổi', byAge, 'Độ tuổi', rangeText)}
{@render table('Ban theo giới tính', byGender, 'Giới tính', genderText)}
{@render table('Ban chức năng', functional)}
{#if broken.length}
  <section class="ministries-broken" aria-label="Ghi chú có lỗi">
    <h3>Ghi chú có lỗi</h3>
    <p class="muted">Những ban này có lỗi trong ghi chú nên không được đếm. Hãy sửa trong Obsidian.</p>
    <ul>{#each broken as r (r.rel)}<li><button class="ministry-name" onclick={() => go('ministry', r.name)}>{r.name}</button></li>{/each}</ul>
  </section>
{/if}
