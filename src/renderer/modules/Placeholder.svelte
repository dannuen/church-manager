<script lang="ts">
  import { modules } from './registry'
  import Icon from '../Icon.svelte'
  let { title }: { title: string } = $props()
  // A grey sketch of what the tile will hold, so the empty tile reads as "coming", never as data.
  const id = $derived(modules.find(m => m.title === title)?.id ?? '')
  const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
</script>

<div class="tile-head">
  <h2 class="tile-title"><span class="chip"><Icon name={id} size={18} /></span>{title}</h2>
  <span class="soon">Sắp có</span>
</div>
<div class="ghost" aria-hidden="true">
  {#if id === 'money'}
    <svg class="ghost-chart" viewBox="0 0 600 160" preserveAspectRatio="none">
      <defs>
        <linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#f3a07c" /><stop offset="0.55" stop-color="#d77fa6" /><stop offset="1" stop-color="#7d9ff0" /></linearGradient>
        <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9b0b8" stop-opacity="0.45" /><stop offset="1" stop-color="#f8f8f9" stop-opacity="0" /></linearGradient>
      </defs>
      <path d="M0 120 C60 112 90 116 140 104 S230 86 270 92 330 100 360 84 440 62 480 64 560 58 600 54 V160 H0Z" fill="url(#ga)" />
      <path d="M0 120 C60 112 90 116 140 104 S230 86 270 92 330 100 360 84 440 62 480 64 560 58 600 54" fill="none" stroke="url(#gl)" stroke-width="2.5" vector-effect="non-scaling-stroke" />
    </svg>
  {:else if id === 'roster-week'}
    {#each DAYS as d}<div class="ghost-row"><span class="ghost-day">{d}</span><span class="bar" style="width: {40 + ((d.charCodeAt(1) * 7) % 45)}%"></span></div>{/each}
  {:else}
    {#each [62, 48, 55] as w}<div class="ghost-row"><span class="dot"></span><span class="lines"><span class="bar" style="width: {w}%"></span><span class="bar thin" style="width: {w - 20}%"></span></span></div>{/each}
  {/if}
</div>
