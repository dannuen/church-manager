<script lang="ts">
  // Ban Chấp sự tile (plan 5 decision 16): the current term, its Thư ký and Thủ quỹ, how many Ủy viên, and the reminder.
  import Icon from '../Icon.svelte'
  import PersonName from '../components/PersonName.svelte'
  import { clock } from '../clock.svelte'
  import { useNotes } from '../data.svelte'
  import { parseTerm, currentTerm, endingSoon, DEFAULT_POSITION } from '../../core/bcs'
  let { title }: { title: string; w?: number; h?: number } = $props()

  const notes = useNotes('Ban Chấp sự')
  const today = $derived(clock.today)
  const term = $derived(currentTerm(notes.list.map(parseTerm), today).term)
  const holders = (p: string) => term?.members.filter(m => m.position === p).map(m => m.person) ?? []
  const ready = $derived(!notes.loading || notes.list.length > 0)
</script>

<div class="tile-head">
  <h2 class="tile-title"><span class="chip"><Icon name="bcs" size={18} /></span>{title}</h2>
</div>
<div class="bcs-tile">
  {#if !ready}
    <p aria-live="polite">…</p>
  {:else if !term}
    <!-- The page's own two sentences (plan 6 decision 16a): no term note at all, or terms but none running. -->
    <p class="bcs-none">{notes.list.length ? 'Chưa có nhiệm kỳ nào đang chạy' : 'Chưa có nhiệm kỳ nào.'}</p>
  {:else}
    <p class="bcs-term">{term.name}</p>
    {#if endingSoon(term, today)}<p class="bcs-soon">Nhiệm kỳ sắp hết</p>{/if}
    <ul class="bcs-heads">
      {#each ['Thư ký', 'Thủ quỹ'] as p (p)}
        {@const who = holders(p)}
        <li>{#if who.length}<span>{p}:</span> {#each who as n, i (i)}<PersonName name={n} />{/each}{:else}<span class="bcs-missing">Chưa có {p}</span>{/if}</li>
      {/each}
    </ul>
    <p class="bcs-count">{holders(DEFAULT_POSITION).length} Ủy viên</p>
  {/if}
</div>
