<script lang="ts">
  import type { Snippet } from 'svelte'
  import { modules } from './modules/registry'
  import Icon from './Icon.svelte'
  import Ask from './components/Ask.svelte'
  import { clock } from './clock.svelte'
  import { nav, go, back, leave, unsaved } from './nav.svelte'

  let { name, dirty = false, onLeave, children }: { name: string; dirty?: boolean; onLeave: () => void; children: Snippet } = $props()

  let asking = $state(false)
  const today = $derived(clock.today.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
</script>

<!-- Alt+← = Quay lại, everywhere. -->
<!-- Closing the window or Ctrl+R with anything unsaved: main asks (will-prevent-unload). -->
<svelte:window onbeforeunload={e => { if (dirty || unsaved()) e.preventDefault() }} onkeydown={e => {
  if (e.altKey && e.key === 'ArrowLeft' && nav.page !== 'home') { e.preventDefault(); back() }
}} />

<div class="bg" aria-hidden="true"></div>
<div class="frame">
  <nav class="rail" aria-label="Các mục">
    {#each [{ id: 'home', title: 'Trang chủ' }, ...modules.filter(m => m.rail !== false)] as m (m.id)}
      {@const active = nav.page === m.id || (m.id === 'people' && nav.page === 'person') || (m.id === 'families' && nav.page === 'family') || (m.id === 'chiphai-list' && nav.page === 'chiphai') || (m.id === 'ministries' && nav.page === 'ministry') || (m.id === 'bcs' && nav.page === 'bcs-history') || (m.id === 'money' && nav.page === 'money-report') || (m.id === 'documents' && (nav.page === 'bienban' || nav.page === 'decisions')) || (m.id === 'photos' && nav.page === 'album') || (m.id === 'roster' && (nav.page === 'roster-setup' || nav.page === 'roster-import'))}
      <button class="rail-item" class:active data-module={m.id} aria-label={m.title} aria-current={active ? 'page' : undefined}
        onclick={() => go(m.id)}><Icon name={m.id} size={24} /><span class="rail-label" aria-hidden="true">{m.title}</span></button>
    {/each}
  </nav>
  <header class="band">
    <div class="titles">
      <h1 title="Hội Thánh {name}">Hội Thánh {name}</h1>
      <p class="today">{today}</p>
    </div>
    <!-- Only goes back to the start screen: nothing on disk changes. Unsaved layout edits ask first. -->
    <button class="leave" aria-expanded={asking} onclick={() => (dirty ? (asking = true) : leave(onLeave))}><Icon name="swap" size={18} />Đổi Hội Thánh</button>
    {#if asking}
      <!-- The page behind is locked while it is open, so Xong and Hoàn tác cannot change `dirty` under it. -->
      <Ask title="Bỏ thay đổi bố cục?" text="Bạn chưa bấm Xong, nên bố cục mới chưa được lưu. Nếu rời đi, bố cục trở lại như lần lưu trước."
        safe="Ở lại" act="Bỏ và rời đi" onSafe={() => (asking = false)} onAct={() => { asking = false; leave(onLeave) }} />
    {/if}
  </header>
  <main class="body">{@render children()}</main>
</div>
