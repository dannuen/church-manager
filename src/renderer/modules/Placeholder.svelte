<script lang="ts">
  import { modules } from './registry'
  import Icon from '../Icon.svelte'
  import Preview from './Preview.svelte'
  import Art from '../Art.svelte'
  let { title, w = 1, h = 1 }: { title: string; w?: number; h?: number } = $props()
  // A grey sketch of what the tile will hold, so the empty tile reads as "coming", never as data.
  const id = $derived(modules.find(m => m.title === title)?.id ?? '')
  const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
  // Only the cook harness defines tilePreview (sample data for design stills); the app never does.
  const preview = $derived((window.church as { tilePreview?: (id: string) => unknown }).tilePreview?.(id))
</script>

{#if id === 'care-week'}<Art scene="bay" class="hero-art hero-band" /><Art scene="sea" class="hero-art hero-cover" />{/if}
<div class="tile-head">
  <h2 class="tile-title"><span class="chip"><Icon name={id} size={18} /></span>{title}</h2>
  {#if !preview}<span class="soon">Sắp có</span>{/if}
</div>
{#if preview}
  <div class="pv pv-{id}"><Preview {id} data={preview} {w} {h} /></div>
{:else}
<svg class="hills hills-{id}" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 70 C60 40 110 52 170 66 S290 30 400 48 V120 H0Z" />
  <path d="M0 92 C80 70 140 76 210 88 S330 70 400 80 V120 H0Z" />
  <path d="M0 108 C90 98 160 102 240 108 S350 100 400 104 V120 H0Z" />
</svg>
<div class="ghost" aria-hidden="true">
  {#if id === 'money'}
    <div class="ghost-kpis">{#each [0, 1, 2] as _}<div class="ghost-kpi"><span class="bar thin" style="width: 55%"></span><span class="bar big-bar" style="width: 75%"></span></div>{/each}</div>
    <svg class="ghost-chart" viewBox="0 0 600 160" preserveAspectRatio="none">
      <defs>
        <linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#f3a07c" /><stop offset="0.55" stop-color="#d77fa6" /><stop offset="1" stop-color="#7d9ff0" /></linearGradient>
        <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9b8f0" stop-opacity="0.45" /><stop offset="1" stop-color="#f8f8f9" stop-opacity="0" /></linearGradient>
      </defs>
      {#each [30, 70, 110, 150] as y}<line class="ghost-grid" x1="0" x2="600" y1={y} y2={y} />{/each}
      <path d="M0 120 C60 112 90 116 140 104 S230 86 270 92 330 100 360 84 440 62 480 64 560 58 600 54 V160 H0Z" fill="url(#ga)" />
      <path d="M0 120 C60 112 90 116 140 104 S230 86 270 92 330 100 360 84 440 62 480 64 560 58 600 54" fill="none" stroke="url(#gl)" stroke-width="3" vector-effect="non-scaling-stroke" />
    </svg>
  {:else if id === 'roster-week' && w === 3 && h === 2}
    <div class="ghost-cal">{#each Array.from({ length: 35 }) as _}<span></span>{/each}</div>
  {:else if id === 'roster-week'}
    {#each DAYS as d}<div class="ghost-row"><span class="ghost-day">{d}</span><span class="lines"><span class="bar" style="width: {40 + ((d.charCodeAt(1) * 7) % 45)}%"></span><span class="bar thin" style="width: {22 + ((d.charCodeAt(1) * 5) % 30)}%"></span></span></div>{/each}
  {:else}
    {#each [62, 48, 55] as w}<div class="ghost-row"><span class="dot"></span><span class="lines"><span class="bar" style="width: {w}%"></span><span class="bar thin" style="width: {w - 20}%"></span></span></div>{/each}
  {/if}
</div>
{/if}
