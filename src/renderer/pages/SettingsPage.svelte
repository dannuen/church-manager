<script lang="ts">
  // Cài đặt (plan 6 Task 2, PLAN decision 6): the open church's own settings, kept in the Hub, not in the vault.
  // Section Thăm viếng: how many visits a week and whether the rotation counts people or families. Later plans add sections.
  import { settingsStore } from '../churchSettings.svelte'
  import { careSettings, type CareMode } from '../../core/care'
  import { isObj } from '../../core/people'
  import { plainError, PER_WEEK, SETTINGS_MOVED, type Plain } from '../../shared/errors'

  let perWeek = $state<number | null>(null)
  let mode = $state<CareMode>('nguoi')
  let filled = $state(false), busy = $state(false), saved = $state(false)
  let error = $state<Plain | null>(null)

  $effect(() => { void settingsStore.load() })
  // The boxes take the saved values once they arrive; after that they hold what the pastor types.
  $effect(() => {
    if (!settingsStore.loaded || filled) return
    const c = careSettings(settingsStore.get('care', null))
    perWeek = c.perWeek; mode = c.mode; filled = true
  })

  async function save(e: SubmitEvent) {
    e.preventDefault()
    saved = false
    if (typeof perWeek !== 'number' || !Number.isInteger(perWeek) || perWeek < 1 || perWeek > 20) { error = PER_WEEK; return }
    // Keys inside care that this form does not show (the week's skips, later ones) stay as they are.
    const old = settingsStore.get<unknown>('care', null)
    busy = true; error = null
    try { await settingsStore.set('care', { ...(isObj(old) ? old : {}), perWeek, mode }); saved = true }
    catch (err) { error = plainError(err) }
    finally { busy = false }
  }
</script>

<div class="settings">
  {#if settingsStore.movedTo}<div role="alert" class="alert">{SETTINGS_MOVED(settingsStore.movedTo).text}</div>{/if}
  {#if settingsStore.error}<div role="alert" class="alert">{settingsStore.error.text}</div>{/if}
  <form class="list-section settings-section" aria-label="Thăm viếng" novalidate onsubmit={save}>
    <h3>Thăm viếng</h3>
    <!-- A row per setting: what it is on the left, the control on the right. -->
    <div class="settings-row">
      <label for="care-per-week">Số lần thăm mỗi tuần</label>
      <input id="care-per-week" type="number" min="1" max="20" step="1" bind:value={perWeek} disabled={!filled} oninput={() => { saved = false }} />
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
