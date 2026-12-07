<script lang="ts">
  // Asks before a move inside the app drops typed text not yet saved (closing the window asks in main, see src/main/index.ts).
  import { holdLeave } from '../nav.svelte'

  let { dirty }: { dirty: boolean } = $props()
  const id = $props.id()
  let asking = $state<(() => void) | null>(null)
  let from: HTMLElement | null = null
  $effect(() => holdLeave(() => dirty, proceed => { from = document.activeElement as HTMLElement | null; asking = proceed }))
  const stay = () => { asking = null; from?.focus() }
  const drop = () => { const go = asking; asking = null; go?.() }
  const focus = (el: HTMLElement) => el.focus()
</script>

<svelte:window onkeydown={e => { if (asking && e.key === 'Escape') { e.preventDefault(); stay() } }} />

{#if asking}
  <div class="ask-scrim" aria-hidden="true"></div>
  <div class="ask" role="alertdialog" aria-labelledby="{id}-title" aria-describedby="{id}-text" tabindex="-1">
    <h2 id="{id}-title">Bỏ chữ chưa lưu?</h2>
    <p id="{id}-text">Bạn đã gõ nhưng chưa bấm Lưu. Nếu rời trang này, chữ vừa gõ sẽ mất.</p>
    <div class="ask-actions">
      <button class="safe" use:focus onclick={stay}>Ở lại</button>
      <button class="drop" onclick={drop}>Bỏ và rời đi</button>
    </div>
  </div>
{/if}
