<script lang="ts" module>
  let next = 0
</script>

<script lang="ts">
  // Painted-looking scenes drawn in code (no image files): sea, leaf, night, dunes.
  // Rough edges come from a displacement filter, the paper feel from a grain overlay. Both are static, so cheap.
  let { scene = 'sea', class: cls = '' }: { scene?: 'sea' | 'leaf' | 'night' | 'dunes' | 'shore' | 'bay'; class?: string } = $props()
  const id = `art${next++}`
  // shore is a wide scene on the page itself, no frame; the others fill a card.
  const wide = $derived(scene === 'shore')
  // bay is a wide painted band for a card header.
  const band = $derived(scene === 'bay')
</script>

<svg class="art {cls}" viewBox={wide ? '0 0 400 240' : band ? '0 0 400 150' : '0 0 200 260'} preserveAspectRatio={wide ? 'xMinYMid meet' : 'xMidYMid slice'} aria-hidden="true">
  <defs>
    <filter id="{id}-rough" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4" />
      <feDisplacementMap in="SourceGraphic" scale="7" />
    </filter>
    <filter id="{id}-grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" />
      <feColorMatrix values="0 0 0 0 0.09  0 0 0 0 0.12  0 0 0 0 0.16  0 0 0 -1.6 1.05" />
    </filter>
    <!-- Paper grain kept inside the painted shapes, for the wide scene that has no background of its own. -->
    <filter id="{id}-tex" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" result="n" />
      <feColorMatrix in="n" values="0 0 0 0 0.09  0 0 0 0 0.12  0 0 0 0 0.16  0 0 0 -1.2 0.62" result="g" />
      <feComposite in="g" in2="SourceAlpha" operator="in" result="gi" />
      <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="gi" /></feMerge>
    </filter>
    <linearGradient id="{id}-sky" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" style="stop-color: var(--art-sky-high)" /><stop offset="0.55" style="stop-color: var(--art-sky-mid)" /><stop offset="1" style="stop-color: var(--art-sky-low)" />
    </linearGradient>
    <linearGradient id="{id}-shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.35" style="stop-color: var(--art-deep)" stop-opacity="0" /><stop offset="1" style="stop-color: var(--art-deep)" stop-opacity="0.82" />
    </linearGradient>
    <linearGradient id="{id}-night" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color: var(--art-deep)" /><stop offset="1" style="stop-color: var(--art-night-low)" />
    </linearGradient>
    <linearGradient id="{id}-warm" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color: var(--art-warm-high)" /><stop offset="1" style="stop-color: var(--art-warm-low)" />
    </linearGradient>
  </defs>

  <g filter={wide ? `url(#${id}-tex)` : ''}><g filter="url(#{id}-rough)"><g transform={wide ? 'translate(0 18) scale(0.9)' : band ? '' : 'translate(-7 -9) scale(1.07)'}>
    {#if scene === 'shore'}
      <circle cx="250" cy="58" r="40" style="fill: var(--art-sun)" />
      <path d="M120 186 L150 178 L162 170 L178 168 L190 156 L204 152 L214 140 L230 136 L238 124 L252 120 L262 106 L276 102 L284 90 L298 86 L306 74 L320 70 L330 60 L344 58 L356 66 L364 62 L374 74 L382 90 L390 104 L398 128 L408 158 L420 196 C340 198 280 196 220 192 C180 190 150 190 120 186Z" style="fill: var(--art-shore-rock)" />
      <path d="M300 196 L318 186 L330 188 L346 178 L362 182 L378 172 L392 170 L406 178 L418 198 H300Z" style="fill: var(--art-deep)" />
      {#each [[160, 180, 230, 160], [196, 166, 262, 140], [232, 150, 300, 118], [268, 132, 330, 98], [300, 112, 352, 80], [214, 180, 300, 164], [262, 170, 350, 146], [310, 156, 384, 128], [340, 128, 390, 108], [330, 182, 396, 176]] as [x1, y1, x2, y2]}
        <path d="M{x1} {y1} L{(x1 * 2 + x2) / 3} {(y1 * 2 + y2) / 3 + 3} L{(x1 + x2 * 2) / 3} {(y1 + y2 * 2) / 3 - 2} L{x2} {y2}" style="stroke: var(--art-light)" stroke-width="1.5" fill="none" opacity="0.85" />
      {/each}
      {#each [[96, 200, 200], [40, 210, 150], [140, 216, 130], [20, 224, 90], [190, 226, 110], [100, 232, 70], [250, 206, 60], [286, 200, 110], [300, 212, 96], [236, 218, 120], [320, 224, 76]] as [x, y, w]}
        <path d="M{x} {y} q{w / 4} -3 {w / 2} 0 t{w / 2} 0" style="stroke: var(--art-wave)" stroke-width="1.5" fill="none" opacity="0.95" />
      {/each}
    {:else if scene === 'bay'}
      <rect x="-10" y="-10" width="420" height="180" fill="url(#{id}-sky)" />
      <circle cx="286" cy="56" r="19" style="fill: var(--art-moon)" opacity="0.92" />
      <path d="M-10 78 C30 64 60 50 96 56 C126 61 136 80 166 82 C200 84 226 70 262 76 C300 82 340 70 410 74 V170 H-10Z" style="fill: var(--art-sea)" />
      <path d="M300 104 C326 78 352 60 378 52 C394 48 410 54 410 58 V150 H292Z" style="fill: var(--art-sun)" />
      <path d="M-10 98 C60 94 130 104 200 100 C270 96 340 104 410 102 V170 H-10Z" style="fill: var(--art-sea-deep)" />
      <path d="M-10 120 C30 106 60 112 96 124 C126 134 150 150 170 160 H-10Z" style="fill: var(--art-cliff)" />
      <path d="M60 110 C110 106 170 112 240 108" style="stroke: var(--art-foam)" stroke-width="1.3" fill="none" opacity="0.55" />
      <path d="M180 122 C230 118 280 124 340 120" style="stroke: var(--art-foam)" stroke-width="1" fill="none" opacity="0.4" />
    {:else if scene === 'sea'}
      <rect width="200" height="260" fill="url(#{id}-sky)" />
      <circle cx="132" cy="64" r="23" style="fill: var(--art-moon)" opacity="0.92" />
      <path d="M0 132 C30 118 52 96 78 102 C98 107 104 126 124 128 C150 131 170 120 200 124 V260 H0Z" style="fill: var(--art-sea)" />
      <path d="M118 150 C140 120 160 100 182 92 C192 89 200 94 200 98 V196 H112Z" style="fill: var(--art-sun)" />
      <path d="M0 150 C40 146 80 156 120 152 C150 149 176 156 200 154 V260 H0Z" style="fill: var(--art-sea-deep)" />
      <path d="M0 176 C30 160 46 172 66 186 C86 200 92 226 120 238 C140 246 170 250 200 250 V260 H0Z" style="fill: var(--art-cliff)" />
      <path d="M0 198 C22 196 40 212 52 230 C60 242 66 254 70 260 H0Z" style="fill: var(--art-rock)" />
      <path d="M20 166 C60 162 100 170 150 166" style="stroke: var(--art-foam)" stroke-width="1.4" fill="none" opacity="0.55" />
      <path d="M70 180 C100 176 130 182 170 178" style="stroke: var(--art-foam)" stroke-width="1" fill="none" opacity="0.4" />
    {:else if scene === 'leaf'}
      <rect width="200" height="260" style="fill: var(--art-leaf-ground)" />
      <circle cx="146" cy="112" r="22" style="fill: var(--art-leaf-sun)" />
      <path d="M70 250 C78 190 92 140 120 70" style="stroke: var(--art-stem)" stroke-width="3" fill="none" />
      {#each [[96, 196, -38], [104, 170, 32], [108, 142, -40], [116, 118, 30], [118, 94, -34]] as [x, y, r]}
        <path d="M0 0 C14 -10 34 -10 48 0 C34 10 14 10 0 0Z" transform="translate({x} {y}) rotate({r - 90})" style="fill: var(--art-sea)" />
      {/each}
    {:else if scene === 'night'}
      <rect width="200" height="260" fill="url(#{id}-night)" />
      <path d="M128 60 a20 20 0 1 0 22 30 a16 16 0 1 1 -22 -30z" style="fill: var(--art-moon)" />
      <path d="M0 170 C40 150 70 160 100 150 C130 140 160 160 200 150 V260 H0Z" style="fill: var(--art-hill-far)" />
      <path d="M0 196 C30 186 70 200 110 186 C150 172 176 190 200 186 V260 H0Z" style="fill: var(--art-hill-warm)" />
      <path d="M0 222 C50 210 90 228 140 216 C170 210 190 216 200 214 V260 H0Z" style="fill: var(--art-hill-near)" />
    {:else}
      <rect width="200" height="260" fill="url(#{id}-warm)" />
      <path d="M0 120 C40 92 70 96 100 112 C130 128 160 98 200 104 V260 H0Z" style="fill: var(--art-dune-high)" />
      <path d="M0 160 C50 132 90 140 130 154 C160 164 180 150 200 146 V260 H0Z" style="fill: var(--art-sun)" />
      <path d="M0 200 C40 186 80 194 120 204 C150 210 176 200 200 196 V260 H0Z" style="fill: var(--art-dune-deep)" />
      <path d="M0 232 C50 220 110 236 200 226 V260 H0Z" style="fill: var(--art-stem)" />
    {/if}
  </g></g></g>
  {#if band}<rect width="400" height="150" fill="url(#{id}-shade)" /><rect width="400" height="150" filter="url(#{id}-grain)" opacity="0.3" />{:else if !wide}<rect width="200" height="260" filter="url(#{id}-grain)" opacity="0.32" />{/if}
</svg>
