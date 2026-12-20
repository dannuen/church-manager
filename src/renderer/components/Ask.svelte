<script lang="ts">
  // The one question box (keyboard asks Goal, PLAN "Asks, form focus and the date check"). Open while the caller draws it.
  // showModal() keeps Tab inside and locks the page behind; Escape is the safe choice and goes no further.
  import { onMount, type Snippet } from 'svelte'

  // `back`: where focus goes after the safe choice when the element that had it is gone (a question opened from another, T-449).
  let { title, text, safe, act, onSafe, onAct, busy = false, back, children }: {
    title: string; text: string; safe: string; act: string
    onSafe: () => void; onAct: () => void; busy?: boolean; back?: () => HTMLElement | null | undefined; children?: Snippet
  } = $props()
  const id = $props.id()
  let box: HTMLDialogElement, safeBtn: HTMLButtonElement
  let from: HTMLElement | null = null
  onMount(() => {
    from = document.activeElement as HTMLElement | null
    box.showModal(); safeBtn.focus()
    return () => { if (box.open) box.close() }
  })
  // close() first: while the modal is open the page behind is inert and cannot take the focus.
  function pickSafe() { box.close(); onSafe(); (from?.isConnected && from !== document.body ? from : back?.())?.focus() }
</script>

<dialog class="ask" role="alertdialog" aria-modal="true" aria-labelledby="{id}-title" aria-describedby="{id}-text" bind:this={box}
  onkeydown={e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); pickSafe() } }}
  oncancel={e => { e.preventDefault(); pickSafe() }}>
  <h2 id="{id}-title">{title}</h2>
  <!-- A line break in `text` starts a new paragraph (T-462). -->
  <p id="{id}-text">{#each text.split('\n') as t, i (i)}<span class="ask-par">{t}</span>{/each}</p>
  {@render children?.()}
  <div class="ask-actions">
    <button class="safe" bind:this={safeBtn} onclick={pickSafe}>{safe}</button>
    <button class="drop" onclick={onAct} disabled={busy}>{act}</button>
  </div>
</dialog>
