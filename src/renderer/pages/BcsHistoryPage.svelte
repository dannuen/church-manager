<script lang="ts">
  // Các đời Chấp sự (plan 5 Task 3, GOAL check 7): every person ever in a readable term, once, with their terms, newest first.
  import { useNotes } from '../data.svelte'
  import { go } from '../nav.svelte'
  import PersonName from '../components/PersonName.svelte'
  import { parseTerm, deaconHistory } from '../../core/bcs'

  const notes = useNotes('Ban Chấp sự')
  const rows = $derived(deaconHistory(notes.list.map(parseTerm)))
</script>

{#if notes.loading && !notes.list.length}
  <p aria-live="polite">Đang đọc…</p>
{:else if !rows.length}
  <p class="muted">Chưa có ai trong nhiệm kỳ nào.</p>
{:else}
  <p class="bcs-history-count">{`${rows.length} người`}</p>
  <table class="bcs-history data-table">
    <thead><tr><th scope="col">Họ tên</th><th scope="col">Các nhiệm kỳ</th></tr></thead>
    <tbody>
      {#each rows as r (r.person)}
        <tr>
          <td><PersonName name={r.person} /></td>
          <td class="bcs-history-terms">{#each r.terms as t, i (i)}{i ? ', ' : ''}<button class="bcs-term-name" onclick={() => go('bcs', t)}>{t}</button>{/each}</td>
        </tr>
      {/each}
    </tbody>
  </table>
{/if}
