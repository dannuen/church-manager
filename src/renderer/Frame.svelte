<script lang="ts">
  import type { Snippet } from 'svelte'
  import { modules } from './modules/registry'
  import Icon from './Icon.svelte'

  let { name, dirty = false, onLeave, children }: { name: string; dirty?: boolean; onLeave: () => void; children: Snippet } = $props()

  let asking = $state(false)
  let leaveBtn: HTMLButtonElement
  const stay = () => { asking = false; leaveBtn.focus() }
  // The safe choice gets the focus.
  const focus = (el: HTMLElement) => { el.focus() }
  // Saved (Xong) or undone to the start: nothing unsaved, so the question would say something false.
  $effect(() => { if (!dirty) asking = false })
  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
</script>

<!-- Escape = stay wherever the focus is, while the question is open. -->
<svelte:window onkeydown={e => { if (asking && e.key === 'Escape') { e.preventDefault(); stay() } }} />

<div class="bg" aria-hidden="true"></div>
<div class="frame">
  <!-- Inert for now: the module pages come in later plans. -->
  <nav class="rail" aria-label="Các mục">
    <span class="rail-item active" data-module="home"><Icon name="home" size={24} /><span class="rail-label">Trang chủ</span></span>
    {#each modules as m (m.id)}<span class="rail-item" data-module={m.id}><Icon name={m.id} size={24} /><span class="rail-label">{m.title}</span></span>{/each}
  </nav>
  <header class="band">
    <div class="titles">
      <h1 title="Hội Thánh {name}">Hội Thánh {name}</h1>
      <p class="today">{today}</p>
    </div>
    <!-- Only goes back to the start screen: nothing on disk changes. Unsaved layout edits ask first. -->
    <button class="leave" bind:this={leaveBtn} aria-expanded={asking} onclick={() => (dirty ? (asking = true) : onLeave())}><Icon name="swap" size={18} />Đổi Hội Thánh</button>
    {#if asking}
      <div class="ask-scrim" aria-hidden="true"></div>
      <div class="ask" role="alertdialog" aria-labelledby="ask-title" aria-describedby="ask-text" tabindex="-1">
        <h2 id="ask-title">Bỏ thay đổi bố cục?</h2>
        <p id="ask-text">Bạn chưa bấm Xong, nên bố cục mới chưa được lưu. Nếu rời đi, bố cục trở lại như lần lưu trước.</p>
        <div class="ask-actions">
          <button class="safe" use:focus onclick={stay}>Ở lại</button>
          <button class="drop" onclick={() => { asking = false; onLeave() }}>Bỏ và rời đi</button>
        </div>
      </div>
    {/if}
  </header>
  <main class="body">{@render children()}</main>
</div>
