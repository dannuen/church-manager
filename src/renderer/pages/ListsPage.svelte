<script lang="ts">
  // The 4 lists in Danh sách/ (plan 3 Task 4). Add, rename, hide/show; statuses also move up/down within their group.
  // A rename rewrites the list file and every person (and family, for Vai trò gia đình) who uses the old name in one saveMany (one log line).
  import LeaveAsk from '../components/LeaveAsk.svelte'
  import { useNotes, saveNote, saveMany } from '../data.svelte'
  import { FIXED_STATUS, GROUPS, GROUP_LABEL, LISTS, readStatusLists, readList, statusData, listData, renameItem, type ListKind, type StatusGroup, type StatusLists, type List } from '../../core/lists'
  import { plainError, plainManyError, type Plain } from '../../shared/errors'

  const notes = useNotes('Danh sách')
  const people = useNotes('Người')
  const fams = useNotes('Gia đình') // a Vai trò gia đình rename rewrites family files too (docs/plans/plan-4.md decision 6)
  const KINDS = Object.keys(LISTS) as ListKind[]
  const recOf = (k: ListKind) => notes.list.find(r => r.rel.normalize('NFC') === LISTS[k].rel)
  const status = $derived(readStatusLists(recOf('trang_thai')))
  const plain = (k: ListKind): List => readList(recOf(k), LISTS[k].defaults)
  const names = (k: ListKind) => (k === 'trang_thai' ? GROUPS.flatMap(g => status.groups[g]) : plain(k).items)

  let busy = $state(false)
  let error = $state<Plain | null>(null)
  let retry = $state.raw<(() => void) | null>(null)
  let editing = $state<string | null>(null) // `${kind}|${name}` being renamed
  let newName = $state('')
  let adding = $state<Record<string, string>>({})
  const ready = $derived(!notes.loading && !people.loading && !fams.loading && !busy)

  async function run(work: () => Promise<unknown>, again: () => void, total = 0) {
    busy = true; error = null
    try { await work(); retry = null }
    catch (e) { error = total ? plainManyError(e, total) : plainError(e, 'note'); retry = error.retry ? again : null }
    finally { busy = false }
  }

  /** A plain sentence for an empty or taken name; null when the name is fine. */
  function refuse(k: ListKind, name: string, from?: string): boolean {
    if (!name) error = { text: 'Hãy gõ một tên.', retry: false }
    else if (name !== from && names(k).includes(name)) error = { text: `Đã có “${name}” trong danh sách ${LISTS[k].label}. Hãy chọn tên khác.`, retry: false }
    else return false
    return true
  }

  // The cached copy's mtimeMs goes along: a file edited in Obsidian since is refused (note_changed), never written over.
  const saveStatus = (next: StatusLists, log: string) => { const r = recOf('trang_thai'); return saveNote(LISTS.trang_thai.rel, statusData(r, next), r?.body ?? '', log, r?.mtimeMs ?? null) }
  const saveList = (k: ListKind, next: List, log: string) => { const r = recOf(k); return saveNote(LISTS[k].rel, listData(r, next), r?.body ?? '', log, r?.mtimeMs ?? null) }

  function add(k: ListKind, group?: StatusGroup) {
    const key = group ?? k
    const name = (adding[key] ?? '').normalize('NFC').trim()
    if (refuse(k, name)) return
    const log = `Thêm ${LISTS[k].label} ${name}`
    const again = () => add(k, group)
    if (group) run(() => saveStatus({ ...status, groups: { ...status.groups, [group]: [...status.groups[group], name] } }, log).then(() => { adding[key] = '' }), again)
    else { const l = plain(k); run(() => saveList(k, { ...l, items: [...l.items, name] }, log).then(() => { adding[key] = '' }), again) }
  }

  function toggle(k: ListKind, name: string) {
    const hidden = k === 'trang_thai' ? status.hidden : plain(k).hidden
    const show = hidden.includes(name)
    const next = show ? hidden.filter(x => x !== name) : [...hidden, name]
    const log = `${show ? 'Hiện' : 'Ẩn'} ${LISTS[k].label} ${name}`
    run(() => (k === 'trang_thai' ? saveStatus({ ...status, hidden: next }, log) : saveList(k, { ...plain(k), hidden: next }, log)), () => toggle(k, name))
  }

  function move(g: StatusGroup, i: number, by: -1 | 1) {
    const a = [...status.groups[g]]
    ;[a[i], a[i + by]] = [a[i + by], a[i]]
    run(() => saveStatus({ ...status, groups: { ...status.groups, [g]: a } }, `Đổi thứ tự trạng thái nhóm ${GROUP_LABEL[g]}`), () => move(g, i, by))
  }

  function rename(k: ListKind, from: string) {
    const to = newName.normalize('NFC').trim()
    if (to === from) { editing = null; return }
    if (refuse(k, to, from)) return
    // Built fresh on each try: after a part-way stop the people already renamed are left out, the list file (last) is not.
    let plan: ReturnType<typeof renameItem>
    try { plan = renameItem(k, recOf(k), [...people.list, ...fams.list], from, to) } catch (e) { error = plainError(e, 'note'); return } // refuse() above already catches these
    run(() => saveMany(plan.items, plan.logText).then(() => { editing = null }), () => rename(k, from), plan.items.length)
  }

  const renaming = $derived(editing !== null && newName !== editing.slice(editing.indexOf('|') + 1))
  const dirty = $derived(renaming || Object.values(adding).some(x => x.trim()))
  let leaveAsk: LeaveAsk
  const startRename = (k: ListKind, name: string) => leaveAsk.closing(() => { editing = `${k}|${name}`; newName = name; error = null }, renaming)
  const cancelRename = () => leaveAsk.closing(() => { editing = null; error = null }, renaming)
  const focus = (el: HTMLInputElement) => { el.focus(); el.select() }
  // A group keeps at least one visible status.
  const lastVisible = (g: StatusGroup, name: string) => !status.hidden.includes(name) && status.groups[g].filter(x => !status.hidden.includes(x)).length <= 1
</script>

{#snippet row(k: ListKind, name: string, hidden: boolean, extra?: { g: StatusGroup; i: number; n: number })}
  <li class="list-row" class:hidden>
    {#if editing === `${k}|${name}`}
      <form onsubmit={e => { e.preventDefault(); rename(k, name) }}>
        <input aria-label="Tên mới cho {name}" bind:value={newName} use:focus onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); cancelRename() } }} />
        <button class="primary" type="submit" disabled={!ready}>Lưu</button>
        <button type="button" onclick={cancelRename}>Huỷ</button>
      </form>
    {:else}
      <span class="list-name">{name}</span>
      {#if hidden}<span class="list-tag">đang ẩn</span>{/if}
      <span class="list-actions">
        {#if extra}
          <button aria-label="Lên {name}" disabled={!ready || extra.i === 0} onclick={() => move(extra.g, extra.i, -1)}>Lên</button>
          <button aria-label="Xuống {name}" disabled={!ready || extra.i === extra.n - 1} onclick={() => move(extra.g, extra.i, 1)}>Xuống</button>
        {/if}
        <button aria-label="Đổi tên {name}" disabled={!ready || (k === 'trang_thai' && FIXED_STATUS.includes(name))} onclick={() => startRename(k, name)}>Đổi tên</button>
        <button aria-label="{hidden ? 'Hiện' : 'Ẩn'} {name}" disabled={!ready || (extra && lastVisible(extra.g, name))} onclick={() => toggle(k, name)}>{hidden ? 'Hiện' : 'Ẩn'}</button>
      </span>
    {/if}
  </li>
{/snippet}

{#snippet adder(k: ListKind, key: string, label: string)}
  <form class="list-add" onsubmit={e => { e.preventDefault(); add(k, k === 'trang_thai' ? key as StatusGroup : undefined) }}>
    <input aria-label={label} placeholder="Tên mới" bind:value={adding[key]} />
    <button type="submit" disabled={!ready}>Thêm</button>
  </form>
{/snippet}

<LeaveAsk {dirty} bind:this={leaveAsk} />
<p class="list-intro">Tên bị ẩn vẫn đúng trên hồ sơ cũ, nhưng không còn hiện để chọn. Đổi tên sẽ sửa luôn mọi hồ sơ đang dùng tên cũ, trừ các lần thăm đã ghi. Riêng {FIXED_STATUS.join(' và ')} không đổi tên được, vì nút Tin Chúa và danh sách thăm dùng hai tên này.</p>

{#if error}
  <div role="alert" class="alert">
    {error.text}
    {#if error.retry && retry}<button onclick={() => retry?.()} disabled={busy}>Thử lại</button>{/if}
  </div>
{/if}
{#if busy}<p class="list-busy" aria-live="polite">Đang lưu…</p>{/if}

{#each KINDS as k (k)}
  {@const rec = recOf(k)}
  <section class="list-section">
    <h3>{LISTS[k].title}</h3>
    {#if rec?.error}
      <p class="alert">Ghi chú này có lỗi, hãy sửa trong Obsidian.</p>
    {:else if k === 'trang_thai'}
      {#each GROUPS as g (g)}
        <h4>{GROUP_LABEL[g]}</h4>
        <ul class="list-items">
          {#each status.groups[g] as name, i}{@render row(k, name, status.hidden.includes(name), { g, i, n: status.groups[g].length })}{/each}
        </ul>
        {@render adder(k, g, `Thêm trạng thái vào nhóm ${GROUP_LABEL[g]}`)}
      {/each}
    {:else}
      {@const l = plain(k)}
      <ul class="list-items">
        {#each l.items as name}{@render row(k, name, l.hidden.includes(name))}{/each}
      </ul>
      {@render adder(k, k, `Thêm ${LISTS[k].label}`)}
    {/if}
  </section>
{/each}
