<script lang="ts">
  // Asks before Huỷ, Escape or another form (`closing`) and before a move inside the app drops typed text not yet saved (closing the window asks in main, see src/main/index.ts).
  import { holdLeave } from '../nav.svelte'

  let { dirty }: { dirty: boolean } = $props()
  const id = $props.id()
  let asking = $state<(() => void) | null>(null)
  let form = $state(false) // the question is for closing a form, not for leaving the page
  let from: HTMLElement | null = null
  $effect(() => holdLeave(() => dirty, proceed => { from = document.activeElement as HTMLElement | null; form = false; asking = proceed }))
  /** Runs `fn` (it drops the open form), after the question when the form holds typed text. */
  export function closing(fn: () => void, typed = dirty) {
    if (!typed) return fn()
    from = document.activeElement as HTMLElement | null; form = true; asking = fn
  }
  const stay = () => { asking = null; from?.focus() }
  const drop = () => { const go = asking; asking = null; go?.() }
  const focus = (el: HTMLElement) => el.focus()
</script>

<svelte:window onkeydown={e => { if (asking && e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); stay() } }} />

{#if asking}
  <div class="ask-scrim" aria-hidden="true"></div>
  <div class="ask" role="alertdialog" aria-labelledby="{id}-title" aria-describedby="{id}-text" tabindex="-1">
    <h2 id="{id}-title">Bỏ chữ chưa lưu?</h2>
    <p id="{id}-text">Bạn đã gõ nhưng chưa bấm Lưu. {form ? 'Nếu đóng ô này, chữ vừa gõ sẽ mất.' : 'Nếu rời trang này, chữ vừa gõ sẽ mất.'}</p>
    <div class="ask-actions">
      <button class="safe" use:focus onclick={stay}>Ở lại</button>
      <button class="drop" onclick={drop}>{form ? 'Bỏ chữ đã gõ' : 'Bỏ và rời đi'}</button>
    </div>
  </div>
{/if}
