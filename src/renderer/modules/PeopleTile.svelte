<script lang="ts">
  let { title }: { title: string } = $props()
  let r = $state<{ n: number; broken: string[] } | null>(null)

  const load = () => window.church.count('Người').then(v => { r = v }, () => { r = null })

  $effect(() => {
    load()
    return window.church.onVaultChange(load) // updates without a reload
  })
</script>

<h2 class="tile-title">{title}</h2>
<p class="big" aria-live="polite">{r?.n ?? '…'}</p>
<p class="big-note">người trong Hội Thánh</p>
{#if r?.broken.length}
  <details class="warn">
    <summary>{r.broken.length} ghi chú đang bị lỗi, ứng dụng không ghi vào chúng</summary>
    <ul>{#each r.broken as name}<li>{name}</li>{/each}</ul>
  </details>
{/if}
