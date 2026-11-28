<script lang="ts">
  import Icon from '../Icon.svelte'
  import Preview from './Preview.svelte'
  let { title, w = 1, h = 1 }: { title: string; w?: number; h?: number } = $props()
  // A bigger tile shows more. The status breakdown is not built yet: only the cook harness hands in sample data.
  const more = $derived((window.church as { tilePreview?: (id: string) => unknown }).tilePreview?.('people'))
  let r = $state<{ n: number; broken: string[] } | null>(null)

  const load = () => window.church.count('Người').then(v => { r = v }, () => { r = null })

  $effect(() => {
    load()
    return window.church.onVaultChange(load) // updates without a reload
  })
</script>

<div class="tile-head">
  <h2 class="tile-title"><span class="chip"><Icon name="people" size={18} /></span>{title}</h2>
</div>
<div class="people-main">
<p class="big" aria-live="polite">{r?.n ?? '…'}</p>
{#if more && w === 1 && h === 1}
  <!-- Small tile: the three largest groups under the count. -->
  <ul class="people-strip">{#each (more as { byStatus: [string, number][] }).byStatus.slice(0, 3) as [s, n]}<li><b>{n}</b><span>{s}</span></li>{/each}</ul>
{/if}
<p class="big-note">người trong Hội Thánh</p>
</div>
{#if w > 1 || h > 1}
  <div class="pv people-more">
    {#if more}<Preview id="people" data={more} {w} {h} />{:else}<p class="soon">Sắp có: theo trạng thái, người mới đến</p>{#each [70, 45, 30, 15] as x}<span class="bar" style="width: {x}%"></span>{/each}{/if}
  </div>
{/if}
{#if r?.broken.length}
  <details class="warn">
    <summary>{r.broken.length} ghi chú đang bị lỗi, ứng dụng không ghi vào chúng</summary>
    <ul>{#each r.broken as name}<li>{name}</li>{/each}</ul>
  </details>
{/if}
