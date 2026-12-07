<script lang="ts">
  // Cài đặt (plan 6 Task 2, docs/plans/plan-6.md decision 6): the open church's own settings, kept in the Hub, not in the vault.
  // Section Thăm viếng: how many visits a week and whether the rotation counts people or families. Later plans add sections.
  import LeaveAsk from '../components/LeaveAsk.svelte'
  import { settingsStore } from '../churchSettings.svelte'
  import { careSettings, type CareMode } from '../../core/care'
  import { plainError, PER_WEEK, SETTINGS_MOVED, type Plain } from '../../shared/errors'

  let perWeek = $state('')
  let mode = $state<CareMode>('nguoi')
  let filled = $state(false), busy = $state(false), saved = $state(false)
  let error = $state<Plain | null>(null)
  const boxes = () => `${perWeek.trim()}|${mode}`
  let start = $state('') // what is saved

  $effect(() => { void settingsStore.load() })
  // The boxes take the saved values once they arrive; after that they hold what the pastor types.
  $effect(() => {
    if (!settingsStore.loaded || filled) return
    const c = careSettings(settingsStore.get('care', null))
    perWeek = String(c.perWeek); mode = c.mode; start = boxes(); filled = true
  })

  async function save(e: SubmitEvent) {
    e.preventDefault()
    saved = false
    // Digits only: a number box would read 1,5 as 15 (T-188 finding 2).
    const n = /^\s*\d{1,2}\s*$/.test(perWeek) ? Number(perWeek) : 0
    if (n < 1 || n > 20) { error = PER_WEEK; return }
    // The store lays this over the file's own care map, so keys this form does not show (the week's skips) stay.
    busy = true; error = null
    const sent = boxes()
    try { await settingsStore.set('care', { perWeek: n, mode }); start = sent; saved = boxes() === sent }
    catch (err) { error = plainError(err) }
    finally { busy = false }
  }
</script>

<LeaveAsk dirty={filled && boxes() !== start} />
<div class="settings">
  {#if settingsStore.movedTo}<div role="alert" class="alert">{SETTINGS_MOVED(settingsStore.movedTo).text}</div>{/if}
  {#if settingsStore.error}<div role="alert" class="alert">{settingsStore.error.text}</div>{/if}
  <form class="list-section settings-section" aria-label="Thăm viếng" novalidate onsubmit={save}>
    <h3>Thăm viếng</h3>
    <!-- A row per setting: what it is on the left, the control on the right. -->
    <div class="settings-row">
      <label for="care-per-week">Số lần thăm mỗi tuần</label>
      <input id="care-per-week" type="text" inputmode="numeric" autocomplete="off" bind:value={perWeek} disabled={!filled} oninput={() => { saved = false }} />
    </div>
    <div class="settings-row" role="radiogroup" aria-labelledby="care-mode-label">
      <span id="care-mode-label">Tính theo</span>
      <span class="settings-choices">
        <label><input type="radio" name="care-mode" value="nguoi" bind:group={mode} disabled={!filled} onchange={() => { saved = false }} />Người</label>
        <label><input type="radio" name="care-mode" value="gia_dinh" bind:group={mode} disabled={!filled} onchange={() => { saved = false }} />Gia đình</label>
      </span>
    </div>
    <div class="form-actions settings-actions">
      {#if saved}<p role="status">Đã lưu.</p>{/if}
      <button type="submit" disabled={!filled || busy}>Lưu</button>
    </div>
    {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
  </form>
</div>
