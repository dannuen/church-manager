<script lang="ts">
  import { go } from '../nav.svelte'
  import { deacons } from '../deacons.svelte'
  import { nfc } from '../../core/links'
  let { name }: { name: string } = $props()
  // Deacon mark (plan 5 decision 17): a CSS hook only; its look is theme.css --deacon (design step D3).
  const deacon = $derived(deacons().current.has(nfc(name)))
</script>

<button class={['person-name', deacon && 'deacon']} title={deacon ? 'Chấp sự' : undefined} onclick={() => go('person', name)}>{name}</button>
