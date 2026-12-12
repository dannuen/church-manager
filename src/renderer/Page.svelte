<script lang="ts">
  import { modules } from './modules/registry'
  import { nav, back, go } from './nav.svelte'
  // The page's title is the module's; a page component draws only what goes under it.
  // An unknown page id never shows as the heading (T-71 finding 2).
  const m = $derived(modules.find(x => x.id === nav.page))
  // One scroller serves every page: a new page starts at the top, Quay lại returns to the spot it left (T-164).
  let el = $state<HTMLElement>()
  $effect(() => { void nav.n; if (el) el.scrollTop = nav.y })
</script>

<div class="page" data-page={nav.page} bind:this={el}>
  <div class="page-head">
    <button onclick={back}>Quay lại</button>
    <h2>{m?.title ?? 'Chưa có trang này'}</h2>
  </div>
  {#if m?.page}
    <!-- Re-made on each move (go, back, a rename); showArg changes the arg in place. -->
    {#key nav.n}<m.page arg={nav.arg} />{/key}
  {:else}
    {#if m}<p>Chưa có trang này.</p>{/if}
    <button onclick={() => go('home')}>Về trang chủ</button>
  {/if}
</div>
