<script lang="ts">
  import '@fontsource-variable/newsreader/opsz.css'
  import '@fontsource/be-vietnam-pro/400.css'
  import '@fontsource/be-vietnam-pro/500.css'
  import '@fontsource/be-vietnam-pro/600.css'
  import './theme.css'
  import Start from './Start.svelte'
  import Frame from './Frame.svelte'
  import Grid from './Grid.svelte'
  import type { ChurchInfo } from '../shared/api'

  let church = $state<ChurchInfo | null>(null)
  let ready = $state(false)
  let dirty = $state(false) // layout edits not yet saved with Xong

  // Reopen the last church straight away; if that fails, the start screen shows the church list.
  window.church.settings().then(async s => {
    if (s.hubDir && s.lastChurch) church = await window.church.openChurch(s.lastChurch).then(r => r.info, () => null)
  }).finally(() => { ready = true })
</script>

{#if ready}
  {#if church}
    <Frame name={church.name} {dirty} onLeave={() => { church = null; dirty = false }}><Grid onDirty={d => (dirty = d)} /></Frame>
  {:else}
    <Start onOpen={c => (church = c)} />
  {/if}
{/if}
