<script lang="ts">
  // Asks before Huỷ, Escape or another form (`closing`) and before a move inside the app drops typed text not yet saved (closing the window asks in main, see src/main/index.ts).
  import { holdLeave } from '../nav.svelte'
  import Ask from './Ask.svelte'

  // `say`: the page's own words for leaving, when what is left is not typed text (a save that stopped part way, T-452).
  let { dirty, say }: { dirty: boolean; say?: { title: string; text: string; act: string } | null } = $props()
  let asking = $state<(() => void) | null>(null)
  let form = $state(false) // the question is for closing a form, not for leaving the page
  $effect(() => holdLeave(() => dirty, proceed => { form = false; asking = proceed }))
  /** Runs `fn` (it drops the open form), after the question when the form holds typed text. */
  export function closing(fn: () => void, typed = dirty) {
    if (!typed) return fn()
    form = true; asking = fn
  }
  const drop = () => { const go = asking; asking = null; go?.() }
</script>

{#if asking && say && !form}
  <Ask title={say.title} text={say.text} safe="Ở lại" act={say.act} onSafe={() => (asking = null)} onAct={drop} />
{:else if asking}
  <Ask title="Bỏ chữ chưa lưu?" text="Bạn đã gõ nhưng chưa bấm Lưu. {form ? 'Nếu đóng ô này, chữ vừa gõ sẽ mất.' : 'Nếu rời trang này, chữ vừa gõ sẽ mất.'}"
    safe="Ở lại" act={form ? 'Bỏ chữ đã gõ' : 'Bỏ và rời đi'} onSafe={() => (asking = null)} onAct={drop} />
{/if}
