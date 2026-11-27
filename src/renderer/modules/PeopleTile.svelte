<script lang="ts">
  let { title }: { title: string } = $props()
  let n = $state<number | null>(null)

  const load = () => window.church.count('Người').then(v => { n = v }, () => { n = null })

  $effect(() => {
    load()
    return window.church.onVaultChange(load) // updates without a reload
  })
</script>

<h2 class="tile-title">{title}</h2>
<p class="big" aria-live="polite">{n ?? '…'}</p>
