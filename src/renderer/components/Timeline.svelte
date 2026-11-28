<script lang="ts">
  // Statuses and milestones of one person, newest first (core `timeline` does the order).
  let { items }: { items: { date: string; text: string }[] } = $props()
</script>

{#if items.length}
  <ol class="timeline">
    {#each items as it, i (i)}<li><span class="timeline-date">{it.date || 'Chưa rõ ngày'}</span> <span class="timeline-text">{it.text}</span></li>{/each}
  </ol>
{:else}
  <p class="muted">Chưa có mốc nào.</p>
{/if}
