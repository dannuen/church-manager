<script lang="ts">
  import { moduleById } from './modules/registry'
  import { nav, back, go } from './nav.svelte'
  // The page's title is the module's; a page component draws only what goes under it.
  const m = $derived(moduleById(nav.page))
</script>

<div class="page" data-page={nav.page}>
  <div class="page-head">
    <button onclick={back}>Quay lại</button>
    <h2>{m.title}</h2>
  </div>
  {#if m.page}
    {#key nav.arg}<m.page arg={nav.arg} />{/key}
  {:else}
    <p>Chưa có trang này.</p>
    <button onclick={() => go('home')}>Về trang chủ</button>
  {/if}
</div>
