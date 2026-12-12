<script lang="ts">
  // Tài liệu (docs/plans/plan-8.md decisions 6 to 11): every file under Tài liệu/ as cards or a table, accent-free search,
  // one chip per group, open in its usual program, drag files in or Thêm tệp…, Xoá to the Windows Recycle Bin after a question.
  import { onDestroy } from 'svelte'
  import { settingsStore } from '../churchSettings.svelte'
  import { matches } from '../../core/text'
  import { isBienBanFile } from '../../core/bienban'
  import { plainError, type Plain } from '../../shared/errors'
  import type { DocFile } from '../../shared/api'
  import Ask from '../components/Ask.svelte'
  import { go } from '../nav.svelte'

  const DOCS = 'Tài liệu'
  let files = $state<DocFile[]>([])
  let loading = $state(true)
  let error = $state<Plain | null>(null)
  let notice = $state('')

  async function load() {
    try { files = await window.church.files(DOCS) } catch (e) { error = plainError(e) } finally { loading = false }
  }
  void load()
  // Files changed outside the app (or by another page) show at once.
  const stop = window.church.onVaultChange(d => {
    if ([...d.added, ...d.changed, ...d.removed].some(r => r.normalize('NFC').startsWith(DOCS + '/'))) void load()
  })
  onDestroy(stop)

  // Dạng thẻ / Dạng bảng, remembered for this church in the Hub (decision 11; anything else reads as cards).
  $effect(() => { void settingsStore.load() })
  let pending = $state<'the' | 'bang' | null>(null)
  const saved = $derived.by(() => { const v = settingsStore.get<unknown>('documents', null); return v && typeof v === 'object' && (v as any).view === 'bang' ? 'bang' : 'the' })
  const view = $derived(pending ?? saved)
  async function setView(v: 'the' | 'bang') {
    pending = v
    try { await settingsStore.set('documents', { view: v }) } catch (e) { error = plainError(e) } finally { pending = null }
  }

  let query = $state('')
  let group = $state<string | null>(null) // null: Tất cả
  const groups = $derived([...new Set(files.map(f => f.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')))
  $effect(() => { if (group !== null && !groups.includes(group) && !loading) group = null })

  type Col = 'name' | 'ext' | 'group' | 'size' | 'mtimeMs'
  const COLS: [Col, string][] = [['name', 'Tên'], ['ext', 'Loại'], ['group', 'Nhóm'], ['size', 'Dung lượng'], ['mtimeMs', 'Ngày sửa']]
  let col = $state<Col>('name')
  let up = $state(true)
  function sortBy(c: Col) { if (col === c) up = !up; else { col = c; up = true } }
  const shown = $derived.by(() => {
    const list = files.filter(f => (group === null || f.group === group) && (!query.trim() || matches(query, f.name)))
    const by = (a: DocFile, b: DocFile) => typeof a[col] === 'number' ? (a[col] as number) - (b[col] as number) : String(a[col]).localeCompare(String(b[col]), 'vi')
    return list.sort((a, b) => (up ? 1 : -1) * (by(a, b) || a.name.localeCompare(b.name, 'vi')))
  })

  const type = (f: DocFile) => f.ext ? f.ext.toUpperCase() : 'TỆP'
  const day = (ms: number) => new Date(ms).toLocaleDateString('vi-VN')
  const size = (n: number) => n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${(n / 1024).toFixed(1).replace('.', ',')} KB`

  // Thumbnails: asked only for cards on screen, at most 4 at a time; none (or a broken one) shows the type instead, never again.
  const thumbs: Record<string, string | null> = $state({})
  const key = (f: DocFile) => `${f.rel}|${f.mtimeMs}|${f.size}`
  const queue: DocFile[] = []
  const asked = new Set<string>() // queued or on its way: a re-read list gives new objects for the same file (review T-301 finding 5)
  let running = 0
  function pump() {
    while (running < 4 && queue.length) {
      const f = queue.shift()!, k = key(f)
      running++
      window.church.thumb(f.rel).then(u => { thumbs[k] = u }, () => { thumbs[k] = null }).finally(() => { asked.delete(k); running--; pump() })
    }
  }
  function seen(el: HTMLElement, f: DocFile) {
    let file = f
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting) && !(key(file) in thumbs) && !asked.has(key(file))) { asked.add(key(file)); queue.push(file); pump() }
    }, { rootMargin: '200px' })
    io.observe(el)
    return { update(n: DocFile) { file = n; io.unobserve(el); io.observe(el) }, destroy() { io.disconnect(); const i = queue.indexOf(file); if (i >= 0) { queue.splice(i, 1); asked.delete(key(file)) } } }
  }

  async function open(f: DocFile) {
    error = null; notice = ''
    try { await window.church.openFile(f.rel) } catch (e) { error = plainError(e, 'doc'); void load() } // not_found says the list was re-read
  }

  // Xoá: one ordinary file, after the question (decision 9). Biên bản files have no Xoá here.
  let asking = $state<DocFile | null>(null)
  let busy = $state(false)
  async function trash() {
    const f = asking
    if (!f) return
    busy = true; error = null; notice = ''
    try {
      await window.church.trashDocument(f.rel)
      notice = `Đã chuyển ${f.name} vào Thùng rác.`
    } catch (e) { error = plainError(e, 'doc') } finally { busy = false; asking = null; void load() }
  }

  // Two ways in (decision 8), both through copyIn into the group that is on (Tất cả: Tài liệu itself).
  async function add(paths: string[]) {
    if (!paths.length) return
    error = null; notice = ''
    try {
      const added = await window.church.copyIn(paths, group ?? '')
      notice = `Đã chép ${added.length} tệp vào ${group ?? DOCS}: ${added.map(r => r.split('/').at(-1)).join(', ')}.`
    } catch (e) { error = plainError(e, 'doc') } finally { void load() }
  }

  // Thêm tệp…: the keyboard way to add (CONSTITUTION 5); the Windows dialog, then exactly the paths it gave. Focus comes back.
  let addBtn = $state<HTMLButtonElement>()
  let picking = false // not `disabled`: a disabled button drops the focus, and it must come back here
  async function pick() {
    if (picking) return
    picking = true
    try { await add(await window.church.pickDocuments()) } catch (e) { error = plainError(e, 'doc') } finally { picking = false; addBtn?.focus() }
  }

  // Drag in: the whole page takes files.
  let dragging = $state(false)
  const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files')
  async function drop(e: DragEvent) {
    if (!hasFiles(e)) return
    e.preventDefault(); dragging = false
    await add([...(e.dataTransfer?.files ?? [])].map(f => window.church.pathForFile(f)).filter(Boolean))
  }
</script>

<svelte:window
  ondragover={e => { if (hasFiles(e)) { e.preventDefault(); dragging = true } }}
  ondragleave={e => { if (!e.relatedTarget) dragging = false }}
  ondrop={drop} />

<div class="docs" class:dragging>
  <div class="people-bar docs-bar">
    <input type="search" aria-label="Tìm tài liệu" placeholder="Tìm theo tên tệp" bind:value={query} />
    <div class="people-filters" role="group" aria-label="Cách xem">
      <button aria-pressed={view === 'the'} onclick={() => setView('the')}>Dạng thẻ</button>
      <button aria-pressed={view === 'bang'} onclick={() => setView('bang')}>Dạng bảng</button>
    </div>
    <button class="primary" bind:this={addBtn} onclick={pick}>Thêm tệp…</button>
    <button onclick={() => go('bienban')}>Biên bản</button>
    <button onclick={() => go('decisions')}>Quyết định lớn</button>
  </div>
  {#if groups.length}
    <div class="people-filters docs-groups" role="group" aria-label="Nhóm">
      <button aria-pressed={group === null} onclick={() => (group = null)}>Tất cả</button>
      {#each groups as g (g)}<button aria-pressed={group === g} onclick={() => (group = g)}>{g}</button>{/each}
    </div>
  {/if}

  {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
  <p class="docs-status" aria-live="polite">
    {#if notice}{notice}{:else if loading}Đang đọc…{:else}{shown.length} tệp · Bấm Thêm tệp… hoặc kéo tệp vào trang này để chép vào {group ?? DOCS}.{/if}
  </p>

  {#if !loading && !files.length}
    <p class="people-none">Chưa có tài liệu nào. Hãy kéo tệp vào đây.</p>
  {:else if !loading && !shown.length}
    <p class="people-none">Không có tệp nào khớp.</p>
  {:else if view === 'the'}
    <ul class="docs-cards" aria-label="Tài liệu">
      {#each shown as f (f.rel)}
        {@const url = thumbs[key(f)]}
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions (double-click is a shortcut; Mở is the keyboard way) -->
        <li class="doc-card" use:seen={f} ondblclick={e => { if (!(e.target as Element).closest('button')) open(f) }}>
          <div class="doc-thumb">
            {#if url}<img src={url} alt="" onerror={() => { thumbs[key(f)] = null }} />{:else}<span class="doc-type">{type(f)}</span>{/if}
          </div>
          <div class="doc-text">
            <p class="doc-name">{f.name}</p>
            <p class="doc-date">{day(f.mtimeMs)}{#if f.group}<span aria-hidden="true">&nbsp;·&nbsp;</span>{f.group}{/if}</p>
          </div>
          <div class="doc-actions">
            <button class="primary" onclick={() => open(f)} aria-label="Mở {f.name}">Mở</button>
            {#if !isBienBanFile(f.rel)}<button class="doc-trash" onclick={() => (asking = f)} aria-label="Xoá {f.name}">Xoá</button>{:else}<span class="doc-bb-hint">Xoá ở trang Biên bản</span>{/if}
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <table class="data-table docs-table">
      <thead><tr>
        {#each COLS as [c, label] (c)}
          <th scope="col" aria-sort={col === c ? (up ? 'ascending' : 'descending') : 'none'}><button onclick={() => sortBy(c)}>{label}</button></th>
        {/each}
        <th scope="col"><span class="docs-hidden">Việc</span></th>
      </tr></thead>
      <tbody>
        {#each shown as f (f.rel)}
          <tr ondblclick={e => { if (!(e.target as Element).closest('button')) open(f) }}>
            <td class="doc-name">{f.name}</td>
            <td>{type(f)}</td>
            <td>{f.group || '—'}</td>
            <td>{size(f.size)}</td>
            <td>{day(f.mtimeMs)}</td>
            <td class="doc-actions">
              <button class="primary" onclick={() => open(f)} aria-label="Mở {f.name}">Mở</button>
              {#if !isBienBanFile(f.rel)}<button class="doc-trash" onclick={() => (asking = f)} aria-label="Xoá {f.name}">Xoá</button>{:else}<span class="doc-bb-hint">Xoá ở trang Biên bản</span>{/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</div>

{#if asking}
  <Ask title="Xoá tài liệu?" text="Tệp {asking.name} sẽ được chuyển vào Thùng rác của Windows. Bạn lấy lại được từ Thùng rác nếu cần."
    safe="Huỷ" act="Xoá" {busy} onSafe={() => (asking = null)} onAct={trash} />
{/if}
