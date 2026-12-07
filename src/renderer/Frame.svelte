<script lang="ts">
  import type { Snippet } from 'svelte'
  import { modules } from './modules/registry'
  import Icon from './Icon.svelte'
  import { clock } from './clock.svelte'
  import { nav, go, back, leave, unsaved } from './nav.svelte'

  let { name, dirty = false, onLeave, children }: { name: string; dirty?: boolean; onLeave: () => void; children: Snippet } = $props()

  let asking = $state(false)
  let leaveBtn: HTMLButtonElement
  const stay = () => { asking = false; leaveBtn.focus() }
  // The safe choice gets the focus.
  const focus = (el: HTMLElement) => { el.focus() }
  // Saved (Xong) or undone to the start: nothing unsaved, so the question would say something false.
  $effect(() => { if (!dirty) asking = false })
  const today = $derived(clock.today.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
</script>

<!-- Escape = stay wherever the focus is, while the question is open. -->
<!-- Alt+← = Quay lại, everywhere. -->
<!-- Closing the window or Ctrl+R with anything unsaved: main asks (will-prevent-unload). -->
<svelte:window onbeforeunload={e => { if (dirty || unsaved()) e.preventDefault() }} onkeydown={e => {
  if (asking && e.key === 'Escape') { e.preventDefault(); stay() }
  else if (e.altKey && e.key === 'ArrowLeft' && nav.page !== 'home') { e.preventDefault(); back() }
}} />

<div class="bg" aria-hidden="true"></div>
<div class="frame">
  <nav class="rail" aria-label="Các mục">
    {#each [{ id: 'home', title: 'Trang chủ' }, ...modules.filter(m => m.rail !== false)] as m (m.id)}
      {@const active = nav.page === m.id || (m.id === 'people' && nav.page === 'person') || (m.id === 'families' && nav.page === 'family') || (m.id === 'chiphai-list' && nav.page === 'chiphai') || (m.id === 'ministries' && nav.page === 'ministry') || (m.id === 'bcs' && nav.page === 'bcs-history') || (m.id === 'money' && nav.page === 'money-report')}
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
    <button class="leave" bind:this={leaveBtn} aria-expanded={asking} onclick={() => (dirty ? (asking = true) : leave(onLeave))}><Icon name="swap" size={18} />Đổi Hội Thánh</button>
    {#if asking}
      <div class="ask-scrim" aria-hidden="true"></div>
      <div class="ask" role="alertdialog" aria-labelledby="ask-title" aria-describedby="ask-text" tabindex="-1">
        <h2 id="ask-title">Bỏ thay đổi bố cục?</h2>
        <p id="ask-text">Bạn chưa bấm Xong, nên bố cục mới chưa được lưu. Nếu rời đi, bố cục trở lại như lần lưu trước.</p>
        <div class="ask-actions">
          <button class="safe" use:focus onclick={stay}>Ở lại</button>
          <button class="drop" onclick={() => { asking = false; leave(onLeave) }}>Bỏ và rời đi</button>
        </div>
      </div>
    {/if}
  </header>
  <main class="body">{@render children()}</main>
</div>
