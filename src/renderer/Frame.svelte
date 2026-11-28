<script lang="ts">
  import type { Snippet } from 'svelte'
  import { modules } from './modules/registry'

  let { name, onLeave, children }: { name: string; onLeave: () => void; children: Snippet } = $props()
</script>

<div class="bg" aria-hidden="true"></div>
<div class="frame">
  <!-- Inert for now: the module pages come in later plans. -->
  <nav class="rail" aria-label="Các mục">
    <span class="rail-item" title="Trang chủ">⌂</span>
    {#each modules as m (m.id)}<span class="rail-item" title={m.title}>{m.icon}</span>{/each}
  </nav>
  <header class="band">
    <h1 title="Hội Thánh {name}">Hội Thánh {name}</h1>
    <!-- Only goes back to the start screen: nothing on disk changes. -->
    <button class="leave" onclick={onLeave}>Đổi Hội Thánh</button>
  </header>
  <main class="body">{@render children()}</main>
</div>
