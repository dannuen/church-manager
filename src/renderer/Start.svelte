<script lang="ts">
  import type { ChurchInfo, HubChurch } from '../shared/api'
  import { plainError, type Plain } from '../shared/errors'
  import Icon from './Icon.svelte'
  import Art from './Art.svelte'

  const SCENES = ['sea', 'leaf', 'night', 'dunes'] as const

  let { onOpen }: { onOpen: (c: ChurchInfo) => void } = $props()

  let hub = $state<string | null>(null)
  let churches = $state<HubChurch[]>([])
  let name = $state('')
  let busy = $state(false)
  let error = $state<Plain | null>(null)
  let retry: (() => void) | null = null

  // One action at a time; the buttons are disabled while it runs, so a double click does nothing more.
  async function run(fn: () => Promise<void>) {
    if (busy) return
    busy = true
    error = null
    try { await fn() } catch (e) { error = plainError(e); retry = () => run(fn) } finally { busy = false }
  }

  const loadList = async () => { churches = (await window.church.listChurches()).filter(c => !c.archived) }
  const open = async (id: string) => onOpen((await window.church.openChurch(id)).info)

  run(async () => {
    hub = (await window.church.settings()).hubDir
    if (hub) await loadList()
  })

  const pickHub = () => run(async () => {
    const dir = await window.church.pickHub()
    if (dir) { hub = dir; churches = []; await loadList() }
  })
  const create = () => run(async () => {
    const c = await window.church.createChurch(name)
    if (c) await open(c.id)
  })
</script>

<div class="bg" aria-hidden="true"></div>
<main class="start">
  <header class="start-head">
    <span class="mark" aria-hidden="true"><Icon name="church" size={22} /></span>
    <h1>Church Manager</h1>
    <p class="today">Chọn Hội Thánh để bắt đầu</p>
    <Art scene="shore" class="start-art" />
  </header>

  <div class="start-panel">

  <section>
    <h2>Thư mục Hub</h2>
    <p class="path">{hub ?? 'Chưa chọn thư mục Hub. Hub là thư mục giữ danh sách Hội Thánh và bố cục của bạn.'}</p>
    <button onclick={pickHub} disabled={busy}><Icon name="folder" size={18} />Chọn thư mục Hub</button>
  </section>

  {#if error}
    <div role="alert" class="alert">
      {error.text}
      {#if error.retry}<button onclick={() => retry?.()} disabled={busy}>Thử lại</button>{/if}
    </div>
  {/if}

  {#if hub}
    <section>
      <h2>Hội Thánh</h2>
      {#if churches.length}
        <ul class="list">
          {#each churches as c (c.id)}
            <li><button class="church" onclick={() => run(() => open(c.id))} disabled={busy}><Art scene={SCENES[churches.indexOf(c) % 4]} class="thumb" /><span class="church-name">{c.name}</span><Icon name="chevron" size={18} /></button></li>
          {/each}
        </ul>
      {:else}
        <p>Chưa có Hội Thánh nào trong Hub này.</p>
      {/if}
    </section>

    <section>
      <h2>Tạo Hội Thánh mới</h2>
      <form onsubmit={e => { e.preventDefault(); create() }}>
        <label>Tên Hội Thánh mới <input bind:value={name} placeholder="Ví dụ: Thử Nghiệm" /></label>
        <button class="primary" type="submit" disabled={busy || !name.trim()}><Icon name="plus" size={18} />Tạo Hội Thánh mới</button>
      </form>
      <p class="hint">Sau đó chọn nơi đặt thư mục (ngoài OneDrive).</p>
    </section>
  {/if}
  </div>
</main>
