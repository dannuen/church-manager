<script lang="ts">
  import { go } from '../nav.svelte'
  let { name }: { name: string } = $props()
  // Plan 5 adds the deacon mark here.
</script>

<button class="person-name" onclick={() => go('person', name)}>{name}</button>
