<script lang="ts">
  // One family (plan 4 Task 3). Stub until T-107 fills it: the name and a way back to the list.
  import { go } from '../nav.svelte'
  let { arg = '' }: { arg?: string } = $props()
</script>

<h3 class="family-title">{arg}</h3>
<p class="muted">Trang gia đình đang được làm.</p>
<button onclick={() => go('families')}>Xem tất cả gia đình</button>
