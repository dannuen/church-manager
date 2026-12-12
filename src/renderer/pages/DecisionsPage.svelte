<script lang="ts">
  // Quyết định lớn (docs/plans/plan-8.md decision 16, check 11): every decision of every biên bản note, oldest month first, in
  // the order written within a month; each row opens the biên bản page of its month. Accent-free search. Read only.
  import { useNotes } from '../data.svelte'
  import { go } from '../nav.svelte'
  import { BB_DIR, listBienBan, bbDecisions } from '../../core/bienban'
  import { matches } from '../../core/text'

  const notes = useNotes(BB_DIR)
  const label = (m: string) => `Tháng ${Number(m.slice(5))}/${m.slice(0, 4)}`

  const items = $derived(listBienBan([], notes.list)) // only months that have a note; oldest first
  const all = $derived(items.flatMap(x => x.note && !x.note.error ? bbDecisions(x.note.body).map((text, i) => ({ month: x.month, text, first: i === 0 })) : []))
  // A note that cannot be read: its decisions are missing, so the page says which months (plain words, CONSTITUTION 3).
  const unread = $derived(items.filter(x => x.note?.error).map(x => label(x.month)))

  let query = $state('')
  const shown = $derived(query.trim() ? all.filter(d => matches(query, d.text, label(d.month), d.month)) : all)
  // Grouped by year for reading; every row still names its month (decision 16).
  const years = $derived.by(() => {
    const out: { year: string; rows: typeof shown }[] = []
    for (const d of shown) {
      const y = d.month.slice(0, 4)
      if (out.at(-1)?.year !== y) out.push({ year: y, rows: [] })
      out.at(-1)!.rows.push(d)
    }
    return out
  })
  const months = $derived(new Set(shown.map(d => d.month)).size)
</script>

<div class="decisions">
  <div class="people-bar dec-bar">
    <input type="search" aria-label="Tìm quyết định" placeholder="Tìm theo nội dung hoặc tháng" bind:value={query} />
    <p class="dec-count" aria-live="polite">
      {#if notes.loading}Đang đọc…{:else if all.length}{shown.length} quyết định · {months} tháng{/if}
    </p>
  </div>

  {#if unread.length}
    <div role="alert" class="alert">Không đọc được ghi chú biên bản {unread.join(', ')}, nên quyết định của {unread.length > 1 ? 'các tháng' : 'tháng'} đó chưa có ở đây. Hãy mở tệp ghi chú trong Obsidian để sửa, rồi quay lại trang này.</div>
  {/if}

  {#if notes.loading}
    <!-- Đang đọc… is in the count line above -->
  {:else if !all.length}
    <p class="people-none">Chưa có quyết định nào.</p>
  {:else if !shown.length}
    <p class="people-none">Không có quyết định nào khớp.</p>
  {:else}
    {#each years as y (y.year)}
      <section class="dec-year" aria-label="Năm {y.year}">
        <h4>{y.year}</h4>
        <ol class="dec-list">
          {#each y.rows as d, i (d.month + i)}
            <li class:dec-first={d.first || i === 0}>
              <button class="dec-row" onclick={() => go('bienban', d.month)}>
                <span class="dec-month">{label(d.month)}</span>
                <span class="dec-text">{d.text}</span>
              </button>
            </li>
          {/each}
        </ol>
      </section>
    {/each}
  {/if}
</div>
