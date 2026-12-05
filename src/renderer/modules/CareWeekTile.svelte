<script lang="ts">
  // Thăm tuần này (plan 6 Task 4, docs/plans/plan-6.md decisions 10, 11): this week's progress and who to visit next, from one weekPlan.
  // It recomputes on every vault change and on the clock's minute tick, so a new week starts on Monday without a restart.
  import Icon from '../Icon.svelte'
  import Art from '../Art.svelte'
  import PersonName from '../components/PersonName.svelte'
  import { useNotes } from '../data.svelte'
  import { tick } from 'svelte'
  import { go } from '../nav.svelte'
  import { clock } from '../clock.svelte'
  import { settingsStore } from '../churchSettings.svelte'
  import { parsePerson } from '../../core/people'
  import { parseFamily } from '../../core/families'
  import { LISTS, readStatusLists } from '../../core/lists'
  import { careSettings, lastVisits, pool, weekPlan } from '../../core/care'
  import { weekOf } from '../../core/week'
  import { plainError, type Plain } from '../../shared/errors'
  let { title }: { title: string; w?: number; h?: number } = $props()

  $effect(() => { void settingsStore.load() }) // again when another church opens
  const people = useNotes('Người'), fams = useNotes('Gia đình'), visits = useNotes('Thăm viếng'), lists = useNotes('Danh sách')
  const settings = $derived(careSettings(settingsStore.get('care', null)))
  const plan = $derived.by(() => {
    const l = readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel))
    const ps = people.list.map(r => parsePerson(r, l)), fs = fams.list.map(parseFamily)
    const last = lastVisits(visits.list, ps, fs, settings.mode, clock.now).map
    const items = pool(ps, fs, settings.mode, last)
    return weekPlan(items, settings, clock.now)
  })
  const ready = $derived(settingsStore.loaded && (!people.loading || people.list.length > 0))

  let error = $state<Plain | null>(null)
  // Để tuần sau: only this week's skips are kept (PLAN Data section); the rest of `care` stays as it is in the file.
  let box: HTMLElement
  async function skip(name: string, i: number) {
    const key = weekOf(clock.now).key
    const kept = Object.fromEntries(Object.entries(settings.skipped).filter(([, k]) => k === key))
    error = null
    try { await settingsStore.set('care', { skipped: { ...kept, [name]: key } }) } catch (e) { error = plainError(e) }
    // The pressed button is gone with its row: keep the keyboard in the tile (WCAG 2.4.3), on the row now in its place.
    await tick()
    if (document.activeElement && document.activeElement !== document.body) return // the user already moved on
    const later = box.querySelectorAll<HTMLElement>('.care-week-actions button:last-child')
    ;(later[i] ?? later[later.length - 1] ?? box.closest('.tile')?.querySelector<HTMLElement>('.see-all'))?.focus()
  }
</script>

<Art scene="bay" class="hero-art hero-band" /><Art scene="sea" class="hero-art hero-cover" />
<div class="tile-head">
  <h2 class="tile-title"><span class="chip"><Icon name="care" size={18} /></span>{title}</h2>
</div>
<div class="care-week" bind:this={box}>
  {#if !ready}
    <p aria-live="polite">…</p>
  {:else}
    <p class="care-week-progress"><span class="care-week-count">{plan.done.length}/{plan.target}</span> đã thăm</p>
    {#if error}<p role="alert" class="alert">{error.text}</p>{/if}
    {#if plan.done.length >= plan.target}
      <p class="muted">Đã đủ số lần thăm tuần này.</p>
    {:else if !plan.suggestions.length}
      <p class="muted">Chưa có ai để thăm.</p>
    {:else}
      <ul class="care-week-list">
        {#each plan.suggestions as s, i (s.name)}
          <li>
            <span class="care-week-who">
              {#if s.kind === 'gia_dinh'}<button class="family-name" onclick={() => go('family', s.name)}>{s.name}</button>{:else}<PersonName name={s.name} />{/if}
              {#if s.flag}<small class="care-reason">{s.flag.reason}{s.flag.from ? ` (${s.flag.from})` : ''}</small>{/if}
            </span>
            <span class="care-week-actions">
              <button aria-label={`Ghi lần thăm: ${s.name}`} onclick={() => go('care', s.name)}>Ghi lần thăm</button>
              <button aria-label={`Để tuần sau: ${s.name}`} onclick={() => skip(s.name, i)}>Để tuần sau</button>
            </span>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</div>
