<script lang="ts">
  import Icon from '../Icon.svelte'
  import Preview from './Preview.svelte'
  import PersonName from '../components/PersonName.svelte'
  import { clock } from '../clock.svelte'
  import { useNotes } from '../data.svelte'
  import { parsePerson, isInside } from '../../core/people'
  import { readStatusLists, LISTS } from '../../core/lists'
  import { birthdayDays } from '../../core/week'
  let { title, w = 1, h = 1 }: { title: string; w?: number; h?: number } = $props()
  // A bigger tile shows more. The status breakdown is not built yet: only the cook harness hands in sample data.
  const more = $derived((window.church as { tilePreview?: (id: string) => unknown }).tilePreview?.('people'))

  const notes = useNotes('Người')
  const lists = useNotes('Danh sách')
  const people = $derived.by(() => {
    const l = readStatusLists(lists.list.find(r => r.rel.normalize('NFC') === LISTS.trang_thai.rel))
    return notes.list.map(r => parsePerson(r, l))
  })
  const inside = $derived(people.filter(isInside))
  const friends = $derived(people.filter(p => p.status === 'Thân hữu').length)
  // Birthdays need a known day and month; the week is Monday to Sunday.
  const birthdays = $derived.by(() => {
    const days = birthdayDays(clock.today)
    return inside.filter(p => p.birth !== 'unknown' && p.birth.m && p.birth.d && days.has(`${String(p.birth.m).padStart(2, '0')}-${String(p.birth.d).padStart(2, '0')}`))
  })
  const broken = $derived(notes.list.filter(r => r.error).map(r => r.name))
  const ready = $derived(!notes.loading || notes.list.length > 0)
</script>

<div class="tile-head">
  <h2 class="tile-title"><span class="chip"><Icon name="people" size={18} /></span>{title}</h2>
</div>
<div class="people-main" class:has-week={birthdays.length > 0}>
<p class="big" aria-live="polite">{ready ? inside.length : '…'}</p>
{#if more && w === 1 && h === 1}
  <!-- Small tile: the three largest groups under the count. -->
  <ul class="people-strip">{#each (more as { byStatus: [string, number][] }).byStatus.slice(0, 3) as [s, n]}<li><b>{n}</b><span>{s}</span></li>{/each}</ul>
{/if}
<p class="big-note">người trong Hội Thánh</p>
<p class="people-friends">Thân hữu: {friends}</p>
{#if birthdays.length}
  <div class="people-week">
    <h3>Sinh nhật tuần này</h3>
    <ul>{#each birthdays as p (p.rec.rel)}<li><PersonName name={p.rec.name} /></li>{/each}</ul>
  </div>
{/if}
</div>
{#if w > 1 || h > 1}
  <div class="pv people-more">
    {#if more}<Preview id="people" data={more} {w} {h} />{:else}<p class="soon">Sắp có: theo trạng thái, người mới đến</p>{#each [70, 45, 30, 15] as x}<span class="bar" style="width: {x}%"></span>{/each}{/if}
  </div>
{/if}
{#if broken.length}
  <details class="warn">
    <summary>{broken.length} ghi chú đang bị lỗi, ứng dụng không ghi vào chúng</summary>
    <ul>{#each broken as name}<li>{name}</li>{/each}</ul>
  </details>
{/if}
