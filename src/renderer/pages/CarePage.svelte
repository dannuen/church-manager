<script lang="ts">
  // Thăm viếng (plan 6, docs/plans/plan-6.md "Bridge and pages", decisions 4, 8): Ghi lần thăm, Cần thăm (every flagged readable person and family,
  // oldest flag first), Các lần thăm (newest first) and the visits with a bad date. With an arg (a person or family note
  // name) it opens the visit form for it, and Xong or Huỷ goes back where the pastor came from.
  import { tick } from 'svelte'
  import { useNotes } from '../data.svelte'
  import { go, back } from '../nav.svelte'
  import PersonName from '../components/PersonName.svelte'
  import VisitForm from '../components/VisitForm.svelte'
  import VisitList from '../components/VisitList.svelte'
  import { flagOf } from '../../core/care'

  let { arg = '' }: { arg?: string } = $props()

  const people = useNotes('Người'), fams = useNotes('Gia đình')
  const flagged = $derived(
    [...people.list.map(r => ({ r, family: false })), ...fams.list.map(r => ({ r, family: true }))]
      .filter(x => !x.r.error)
      .map(x => ({ ...x, flag: flagOf(x.r.data) }))
      .filter((x): x is typeof x & { flag: NonNullable<typeof x.flag> } => !!x.flag)
      .sort((a, b) => (a.flag.since || '￿').localeCompare(b.flag.since || '￿') || a.r.name.localeCompare(b.r.name, 'vi'))
  )
  let open = $state(false), badCount = $state(0)
  let opener = $state<HTMLButtonElement>()
  const close = () => { open = false; tick().then(() => opener?.focus()) }
</script>

<section class="care">
  {#if arg}
    <VisitForm target={arg} onDone={back} />
  {:else if open}
    <VisitForm onDone={close} />
  {:else}
    <div class="care-actions"><button class="primary" bind:this={opener} onclick={() => (open = true)}>Ghi lần thăm</button></div>
  {/if}

  <section class="care-flagged" aria-label="Cần thăm">
    <h3>Cần thăm</h3>
    {#if flagged.length}
      <table class="data-table">
        <thead><tr><th scope="col">Tên</th><th scope="col">Lý do</th><th scope="col">Từ</th><th scope="col"></th></tr></thead>
        <tbody>
          {#each flagged as { r, family, flag } (r.rel)}
            <tr>
              <td>{#if family}<button class="family-name" onclick={() => go('family', r.name)}>{r.name}</button><span class="muted">{' · Gia đình'}</span>{:else}<PersonName name={r.name} />{/if}</td>
              <td class="care-reason">{flag.reason}</td>
              <td>{flag.since ? `từ ${flag.since}` : ''}</td>
              <td class="row-actions"><button aria-label={`Ghi lần thăm: ${r.name}`} onclick={() => go('care', r.name)}>Ghi lần thăm</button></td>
            </tr>
          {/each}
        </tbody>
      </table>
    {:else}<p class="muted">Chưa có ai được đánh dấu cần thăm.</p>{/if}
  </section>

  <section class="care-visits" aria-label="Các lần thăm">
    <h3>Các lần thăm</h3>
    <VisitList which="good" />
  </section>

  <section class="care-bad" aria-label="Lần thăm có ngày chưa đúng" hidden={!badCount}>
    <h3>Lần thăm có ngày chưa đúng</h3>
    <VisitList which="bad" bind:count={badCount} />
  </section>
</section>
