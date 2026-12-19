<script lang="ts">
  // Đặt lịch phục vụ (plan 10a "Pages, rail and tile", roster-setup; T-410). From a blank page, broad to narrow: step 1 the
  // services (name, day, how often, sittings and times), step 2 their items (suggestions or typed, people per time, "Có vào
  // khi nào?", same for every sitting or per sitting, "Tự nhập hết"), step 7 the real roster as a preview and `Dùng lịch này`.
  // Step 4 `Danh sách` (T-412): the people of each item, `Nam và nữ`, `Nhóm tự đặt`, `Nghỉ`. Steps of later plans (3, 5, 6)
  // are not drawn. Nothing is written before `Dùng lịch này`, so Huỷ loses nothing on disk (only a gender the pastor
  // answers is saved at once, on the person note). A roster already made opens on step 4 alone (changing services and
  // items after first use is US5): `Lưu` writes the setup and every year file whose columns a split changes, asked first
  // when names, '-' marks, days off or the pastor's rows would go. Arg: the step, `1`, `2`, `4` or `7`. Rail: Lịch phục vụ.
  import { untrack } from 'svelte'
  import { useNotes, saveMany } from '../data.svelte'
  import { back, goInstead, leave, showArg } from '../nav.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { nfc } from '../../core/links'
  import { readSetup, setupData, SUGGESTED_ITEMS, type Item, type ListPerson, type RosterSetup, type Service } from '../../core/roster'
  import { YEAR_MARKER } from '../../core/roster-file'
  import { meetingDays, quarterOf, quarterRange } from '../../core/roster-dates'
  import { ROSTER_BROKEN, ROSTER_NOT_OURS, ROSTER_NEWER, plainError, type Plain } from '../../shared/errors'
  import {
    newDraft, addService, removeService, setDay, dayChoice, setFreq, freqChoice, addDay, setSittings, setSame, isSame,
    toggleItem, hasItem, addTyped, setManual, setKhi, khiChoice, draftProblems, savePlan, lossText,
  } from '../roster-setup'
  import { DAYS, dm, ngayText } from '../roster-view'
  import { listsPlan, listProblems } from '../roster-lists'
  import RosterLists from '../components/RosterLists.svelte'
  import RosterView from '../components/RosterView.svelte'
  import LeaveAsk from '../components/LeaveAsk.svelte'
  import Ask from '../components/Ask.svelte'

  let { arg }: { arg?: string } = $props()

  const DIR = 'Roster/Lịch phục vụ'
  const SETUP = `${DIR}/Cách đặt lịch.md`
  const notes = useNotes(DIR)
  const year = Number(isoDay(clock.today).slice(0, 4))
  const YEAR_FILE = `${DIR}/${year}.md`
  const setupRec = $derived(notes.list.find(r => nfc(r.rel) === nfc(SETUP)))
  const yearRec = $derived(notes.list.find(r => nfc(r.rel) === nfc(YEAR_FILE)))
  const old = $derived(setupRec && !setupRec.error ? readSetup(setupRec.data) : null)
  // A roster that already has services is changed from a day (US5, a later step), never made again here.
  const made = $derived(!!old?.setup?.phien.some(v => v.buoi.length))

  // Steps shown now, numbered by place (3, 5 and 6 are 10b's). A roster already made shows step 4 alone.
  const ALL = [{ id: '1', name: 'Các buổi nhóm' }, { id: '2', name: 'Tiết mục' }, { id: '4', name: 'Danh sách' }, { id: '7', name: 'Xem trước' }]
  const STEPS = $derived(made ? ALL.filter(s => s.id === '4') : ALL)
  let step = $state(ALL.some(s => s.id === untrack(() => arg)) ? untrack(() => arg)! : '1')
  const shownStep = $derived(made ? '4' : step)
  const at = $derived(STEPS.findIndex(s => s.id === shownStep))
  function goStep(id: string) {
    if (waitCount && id !== '4') return // someone waits for "nam hay nữ?": the sentence under the lists says why (T-441)
    step = id
    showArg('roster-setup', id)
    document.querySelector('.page')?.scrollTo({ top: 0 })
  }

  let draft = $state(newDraft(year))
  const services = $derived(draft.phien[0].buoi)
  const snap = $derived($state.snapshot(draft))
  const problems = $derived([...draftProblems(snap), ...listProblems(snap)])
  let done = false

  // A roster already made: a working copy of its setup for step 4, taken again from disk while nothing is changed in it.
  let work = $state<RosterSetup | null>(null)
  let workBase = $state('')
  const diskJson = $derived(old?.setup && !old.problems.length ? JSON.stringify(old.setup) : '')
  $effect(() => {
    const b = diskJson
    untrack(() => {
      if (!made || !b) { work = null; workBase = ''; return }
      if (!work || JSON.stringify($state.snapshot(work)) === workBase) { work = JSON.parse(b); workBase = b }
    })
  })
  const workDirty = $derived(!!work && JSON.stringify($state.snapshot(work)) !== workBase)
  const dirty = $derived(made ? workDirty : services.length > 0)
  // Step 4 only for a service that is not "Tự nhập hết" and has items (plan 10a: skipped otherwise).
  const needsLists = $derived(services.some(s => !s.tu_nhap_het && s.tiet_muc.length))
  // People waiting for "nam hay nữ?" (step 4): in no list until answered, so Lưu and the other steps wait for them (T-441).
  let waiting = $state<Record<string, ListPerson[]>>({})
  const waitCount = $derived(Object.values(waiting).reduce((n, w) => n + w.length, 0))
  const peopleCount = (d: RosterSetup) => d.danh_sach.reduce((n, l) => n + l.nguoi.length, 0) + waitCount
  // A service of 2+ sittings that picked "Riêng từng lễ" before it had items (page only, never written).
  let perSitting = $state<Record<string, boolean>>({})
  const per = (s: Service) => s.le.length >= 2 && (!isSame(s) || !!perSitting[s.id])

  // Step 1
  const FREQ = [['w1', 'Mỗi tuần'], ['w2', '2 tuần một lần'], ['w3', '3 tuần một lần'], ['w4', '4 tuần một lần'], ['thang', 'Một lần mỗi tháng']]
  const WEEKS: [string, string][] = [['1', 'Tuần thứ 1'], ['2', 'Tuần thứ 2'], ['3', 'Tuần thứ 3'], ['4', 'Tuần thứ 4'], ['5', 'Tuần thứ 5'], ['cuoi', 'Tuần cuối']]
  const ORDER = [1, 2, 3, 4, 5, 6, 0]
  const yearDays = (s: Service) => meetingDays(s, draft.phien[0], `${year}-01-01`, `${year}-12-31`)
  function newService() {
    const s = addService(draft)
    queueMicrotask(() => (document.getElementById(`ten-${s.id}`) as HTMLInputElement | null)?.focus())
  }
  function dropService(s: Service) {
    const i = services.findIndex(x => x.id === s.id)
    removeService(draft, s)
    queueMicrotask(() => (document.getElementById(services[i] ? `ten-${services[i].id}` : 'add-service') as HTMLElement | null)?.focus())
  }
  function toggleWeekday(s: Service, w: number) {
    if (s.ngay.kieu !== 'hang_ngay') return
    const tru = s.ngay.tru.includes(w) ? s.ngay.tru.filter(x => x !== w) : [...s.ngay.tru, w].sort()
    if (tru.length < 7) s.ngay.tru = tru // at least one day stays
  }
  let pick: Record<string, string> = $state({})

  // Step 2
  const KHI: [string, string][] = [['moi_tuan', 'Mọi lần nhóm'], ['dau_thang', 'Đầu tháng'], ['tuan_2', 'Tuần thứ 2'], ['tuan_3', 'Tuần thứ 3'],
    ['tuan_4', 'Tuần thứ 4'], ['cuoi_thang', 'Cuối tháng'], ['dau_quy', 'Đầu quý'], ['tru_dau_thang', 'Trừ đầu tháng'], ['ngay', 'Tự chọn ngày']]
  // A daily service or single days: only every time, or picked days (a "second week" means nothing there).
  const khiFor = (s: Service) => (s.ngay.kieu === 'hang_ngay' || s.ngay.kieu === 'rieng' ? KHI.filter(([k]) => k === 'moi_tuan' || k === 'ngay') : KHI)
  const chipNames = (s: Service) => [...SUGGESTED_ITEMS.map(x => x.ten), ...s.tiet_muc.map(t => t.ten).filter(n => !SUGGESTED_ITEMS.some(x => x.ten === n))]
  let typed: Record<string, string> = $state({})
  function addOwn(s: Service, sitting?: string) {
    const k = `${s.id}:${sitting ?? ''}`
    addTyped(draft, s, typed[k] ?? '', sitting)
    typed[k] = ''
  }
  function count(t: Item, by: number) { t.so_nguoi = Math.min(50, Math.max(1, t.so_nguoi + by)) }
  function pickItemDay(t: Item, d: string) { if (t.khi.kieu === 'ngay' && d && !t.khi.ngay.includes(d)) t.khi.ngay = [...t.khi.ngay, d].sort() }

  // Step 7
  let quarter = $state(Number(isoDay(clock.today).slice(0, 4)) === year ? quarterOf(isoDay(clock.today)) : 1)
  const range = $derived(quarterRange(year, quarter))
  const preview = $derived(readSetup(setupData(snap)).setup)

  // Dùng lịch này: the setup and this year's file in one save (one log line), built from what is on disk (savePlan, T-431).
  // Before any save, the names, days off and the pastor's rows it would drop are counted (T-422, T-424, T-431) and asked about.
  let saving = $state(false)
  let saveError = $state<Plain | null>(null)
  let losing = $state<string | null>(null)
  const blocked = $derived.by((): Plain | null => {
    if (setupRec?.error) return ROSTER_BROKEN('Cách đặt lịch.md')
    if (setupRec && !old?.setup) return ROSTER_NOT_OURS('Cách đặt lịch.md')
    if (old?.problems.some(p => p.code === 'ROSTER_NEWER')) return ROSTER_NEWER
    if (old?.problems.length) return ROSTER_BROKEN('Cách đặt lịch.md')
    if (yearRec?.error) return ROSTER_BROKEN(`${year}.md`)
    if (yearRec && yearRec.data.loai !== 'lich-phuc-vu-nam') return ROSTER_NOT_OURS(`${year}.md`)
    return null
  })
  function plan() {
    // Snapshots: the notes are reactive proxies, which structuredClone and the save's IPC cannot copy.
    const oldYear = yearRec ? { data: $state.snapshot(yearRec.data), body: yearRec.body, raw: '', eol: yearRec.body.includes('\r\n') ? '\r\n' as const : '\n' as const } : null
    return savePlan(snap, old?.setup ? $state.snapshot(old.setup) : null, oldYear, year)
  }
  function use() {
    if (saving || problems.length || blocked) return
    saveError = null
    try {
      const text = lossText(year, plan())
      if (text) { losing = text; return }
      void write()
    } catch (e) { saveError = plainError(e, 'note') }
  }
  async function write() {
    losing = null
    saving = true
    try {
      const { data, y } = plan()
      await saveMany([
        { rel: SETUP, data, body: setupRec?.body ?? '', mtimeMs: setupRec?.mtimeMs ?? null },
        { rel: YEAR_FILE, data: y.data, body: y.body, mtimeMs: yearRec?.mtimeMs ?? null },
      ], 'Tạo lịch phục vụ')
      done = true
      goInstead('roster', `${year}-Q${quarter}`)
    } catch (e) { saveError = plainError(e, 'note') } finally { saving = false }
  }

  // `Lưu` on a roster already made (step 4): the setup, plus each year file whose columns change (listsPlan, T-412).
  const workProblems = $derived(work ? listProblems($state.snapshot(work)) : [])
  function yearsOnDisk() {
    return notes.list.flatMap(r => {
      const m = /\/(\d{4})\.md$/i.exec(nfc(r.rel))
      if (!m || (!r.error && r.data.loai !== YEAR_MARKER)) return [] // a file not the app's is never written
      return [{ year: Number(m[1]), rec: r, note: { data: $state.snapshot(r.data), body: r.body, raw: '', eol: r.body.includes('\r\n') ? '\r\n' as const : '\n' as const, ...(r.error ? { error: r.error } : {}) } }]
    })
  }
  function listsSave() {
    if (!work || !old?.setup || saving || workProblems.length || blocked || waitCount) return
    saveError = null
    try {
      const p = listsPlan($state.snapshot(old.setup), $state.snapshot(work), yearsOnDisk())
      if (p.text) { losing = p.text; return }
      void writeLists()
    } catch (e) { saveError = plainError(e, 'note') }
  }
  async function writeLists() {
    if (!work || !old?.setup || !setupRec) return
    losing = null
    saving = true
    try {
      const years = yearsOnDisk()
      const p = listsPlan($state.snapshot(old.setup), $state.snapshot(work), years)
      await saveMany([
        { rel: SETUP, data: p.data, body: setupRec.body, mtimeMs: setupRec.mtimeMs },
        ...p.files.map(f => ({ rel: years.find(x => x.year === f.year)!.rec.rel, data: f.y.data, body: f.y.body, mtimeMs: years.find(x => x.year === f.year)!.rec.mtimeMs })),
      ], 'Sửa cách đặt lịch')
      work = structuredClone(p.setup)
      workBase = JSON.stringify(p.setup)
    } catch (e) { saveError = plainError(e, 'note') } finally { saving = false }
  }

  function cancel() { back() } // LeaveAsk asks first while the draft has a service
</script>

<LeaveAsk dirty={(dirty || !!waitCount) && !done} /> <!-- a person waiting for "nam hay nữ?" is not saved either (T-443) -->
{#if losing}
  <Ask title={made ? 'Lưu danh sách?' : 'Ghi lịch mới?'} text={losing} safe="Không ghi" act="Vẫn ghi" onSafe={() => (losing = null)} onAct={made ? writeLists : write} busy={saving} />
{/if}

<section class="roster-setup">
  {#if made && !work}
    <div class="roster-blank">
      <div>
        <h3>Hội Thánh đã có lịch phục vụ</h3>
        <p>{blocked ? blocked.text : 'Lịch đã được tạo. Hãy mở trang Lịch phục vụ để xem.'}</p>
      </div>
      <button class="primary" onclick={() => goInstead('roster')}>Xem lịch phục vụ</button>
    </div>
  {:else}
    <nav class="roster-steps" aria-label="Các bước đặt lịch">
      <ol>
        {#each STEPS as s, i (s.id)}
          <li>
            <button aria-current={s.id === shownStep ? 'step' : undefined} class:done={i < at} onclick={() => goStep(s.id)}>
              <em aria-hidden="true">{i + 1}</em>
              <span><b>{s.name}</b><small>{
                s.id === '1' ? (services.length ? `${services.length} buổi nhóm` : 'Chưa có buổi nào')
                : s.id === '2' ? (services.some(x => x.tiet_muc.length) ? `${services.reduce((n, x) => n + x.tiet_muc.length, 0)} tiết mục` : 'Chưa chọn tiết mục')
                : s.id === '4' ? (peopleCount(work ?? draft) ? `${peopleCount(work ?? draft)} người trong danh sách` : 'Chưa có ai')
                : 'Lịch cả năm, trước khi ghi'}</small></span>
            </button>
          </li>
        {/each}
      </ol>
      <button class="roster-cancel" onclick={cancel}>Huỷ</button>
    </nav>

    <div class="roster-stage">
      {#if shownStep === '4'}
        {@const lsetup = work ?? draft}
        <div class="roster-card">
          <h3>Danh sách</h3>
          <p class="roster-lead">Ai phục vụ tiết mục nào? Thêm từ Người, Ban Chấp sự, Ban ngành, hoặc gõ tên bất kỳ. Danh sách dùng để gợi ý tên khi gõ vào lịch; không bắt buộc.</p>
          <RosterLists setup={lsetup} services={lsetup.phien[lsetup.phien.length - 1].buoi} today={isoDay(clock.today)} bind:waiting />
          {#if waitCount}<p class="roster-note" role="status">Còn {waitCount} người chưa biết nam hay nữ. Hãy trả lời ở trên trước khi {made ? 'lưu' : 'sang bước khác'}.</p>{/if}
          {#if made}
            {#if blocked}<div role="alert" class="alert">{blocked.text}</div>{/if}
            {#if workProblems.length}<div role="alert" class="alert"><p>Cần sửa trước khi lưu:</p><ul>{#each workProblems as p}<li>{p}</li>{/each}</ul></div>{/if}
            {#if saveError}<div role="alert" class="alert">{saveError.text}</div>{/if}
            <div class="roster-foot">
              <button onclick={() => leave(() => goInstead('roster'))}>Về lịch phục vụ</button> <!-- asks first, like Huỷ (T-443) -->
              <button class="primary" disabled={saving || !workDirty || !!workProblems.length || !!blocked || !!waitCount} onclick={listsSave}>{saving ? 'Đang lưu…' : workDirty ? 'Lưu danh sách' : 'Đã lưu'}</button>
            </div>
          {:else}
            <div class="roster-foot">
              <button disabled={!!waitCount} onclick={() => goStep('2')}>Quay lại</button>
              <button class="primary" disabled={!!waitCount} onclick={() => goStep('7')}>Tiếp: Xem trước</button>
            </div>
          {/if}
        </div>

      {:else if step === '1'}
        <div class="roster-card">
          <h3>Các buổi nhóm</h3>
          <p class="roster-lead">Hội Thánh nhóm những ngày nào, mỗi ngày mấy lễ, mấy giờ? Thêm từng buổi: Chúa nhật, buổi trong tuần, buổi hàng ngày hay ngày riêng lẻ.</p>
          {#each services as s, i (s.id)}
            <fieldset class="roster-service">
              <legend class="sr-only">Buổi nhóm {i + 1}</legend>
              <div class="roster-row">
                <label class="wide">Tên buổi<input id="ten-{s.id}" bind:value={s.ten} maxlength="120" autocomplete="off" aria-invalid={!s.ten.trim()} /></label>
                <label>Ngày nhóm
                  <select value={dayChoice(s)} onchange={e => setDay(s, e.currentTarget.value)}>
                    {#each ORDER as w (w)}<option value={String(w)}>{DAYS[w]}</option>{/each}
                    <option value="daily">Hàng ngày</option>
                    <option value="date">Ngày riêng lẻ</option>
                  </select>
                </label>
                {#if s.ngay.kieu === 'tuan' || s.ngay.kieu === 'thang'}
                  <label>Bao lâu một lần
                    <select value={freqChoice(s)} onchange={e => setFreq(s, e.currentTarget.value)}>
                      {#each FREQ as [k, t] (k)}<option value={k}>{t}</option>{/each}
                    </select>
                  </label>
                {/if}
                {#if s.ngay.kieu === 'thang'}
                  <label>Tuần nào
                    <select value={String(s.ngay.tuan[0])} onchange={e => setFreq(s, 'thang', e.currentTarget.value === 'cuoi' ? 'cuoi' : Number(e.currentTarget.value))}>
                      {#each WEEKS as [k, t] (k)}<option value={k}>{t}</option>{/each}
                    </select>
                  </label>
                {/if}
                <div class="roster-field">
                  <span id="le-{s.id}">Số lễ</span>
                  <span class="roster-num" role="group" aria-labelledby="le-{s.id}">
                    <button aria-label="Bớt một lễ" disabled={s.le.length <= 1} onclick={() => setSittings(draft, s, s.le.length - 1)}>−</button>
                    <output aria-live="polite">{s.le.length}</output>
                    <button aria-label="Thêm một lễ" disabled={s.le.length >= 12} onclick={() => setSittings(draft, s, s.le.length + 1)}>+</button>
                  </span>
                </div>
                <button class="roster-quiet end" onclick={() => dropService(s)}>Xoá buổi</button>
              </div>

              {#if s.ngay.kieu === 'hang_ngay'}
                <div class="roster-field">
                  <span id="wd-{s.id}">Những ngày nào trong tuần</span>
                  <div class="roster-chips" role="group" aria-labelledby="wd-{s.id}">
                    {#each ORDER as w (w)}
                      {@const on = s.ngay.kieu === 'hang_ngay' && !s.ngay.tru.includes(w)}
                      <button class="roster-chip" aria-pressed={on} onclick={() => toggleWeekday(s, w)}>{DAYS[w]}</button>
                    {/each}
                  </div>
                </div>
              {/if}
              {#if s.ngay.kieu === 'rieng'}
                <div class="roster-field">
                  <span id="dd-{s.id}">Các ngày</span>
                  <div class="roster-chips" role="group" aria-labelledby="dd-{s.id}">
                    {#each s.ngay.ngay as d (d)}
                      <span class="roster-tag">{dm(d)}/{d.slice(0, 4)}<button aria-label="Bỏ ngày {dm(d)}" onclick={() => { if (s.ngay.kieu === 'rieng') s.ngay.ngay = s.ngay.ngay.filter(x => x !== d) }}>×</button></span>
                    {/each}
                    <span class="roster-add">
                      <input type="date" aria-label="Ngày nhóm mới" min="{year}-01-01" max="{year}-12-31" bind:value={pick[s.id]} />
                      <button onclick={() => { if (pick[s.id]) { addDay(s, pick[s.id]); pick[s.id] = '' } }}>Thêm ngày</button>
                    </span>
                  </div>
                </div>
              {/if}

              <div class="roster-row">
                {#each s.le as l, k (l.id)}
                  {#if s.le.length > 1}<label>Tên lễ {k + 1}<input bind:value={l.ten} maxlength="60" autocomplete="off" /></label>{/if}
                  <label>{s.le.length > 1 ? `Giờ ${l.ten}` : 'Giờ'}
                    <input type="time" value={l.gio ?? ''} onchange={e => { if (e.currentTarget.value) l.gio = e.currentTarget.value; else delete l.gio }} />
                  </label>
                {/each}
              </div>
            </fieldset>
          {/each}
          <div class="roster-foot">
            <button id="add-service" class={services.length ? '' : 'primary'} onclick={newService}>Thêm buổi nhóm</button>
            {#if services.length}<button class="primary" onclick={() => goStep('2')}>Tiếp: Tiết mục</button>{/if}
          </div>
        </div>

      {:else if step === '2'}
        <div class="roster-card">
          <h3>Tiết mục</h3>
          {#if !services.length}
            <p class="roster-lead">Chưa có buổi nhóm nào. Quay lại bước 1 để thêm.</p>
          {:else}
            <p class="roster-lead">Mỗi buổi có những tiết mục nào? Chọn từ gợi ý hoặc gõ tên bất kỳ. Mỗi tiết mục là một cột trong lịch.</p>
            {#each services as s (s.id)}
              <section class="roster-service" aria-labelledby="h2-{s.id}">
                <header class="roster-row">
                  <h4 id="h2-{s.id}">{s.ten.trim() || 'Buổi chưa có tên'}</h4>
                  <span class="roster-sub">{ngayText($state.snapshot(s))}</span>
                  <label class="roster-check end"><input type="checkbox" checked={!!s.tu_nhap_het} onchange={e => setManual(s, e.currentTarget.checked)} /> Tự nhập hết</label>
                </header>
                {#if s.tu_nhap_het}<p class="roster-note">App chỉ kẻ bảng và điền ngày. Mọi ô do Mục sư gõ: tên người, khách, đề tài, ghi chú.</p>{/if}
                {#if s.le.length >= 2}
                  <div class="roster-row">
                    <span id="same-{s.id}">{s.le.length} lễ có tiết mục</span>
                    <div class="roster-switch" role="group" aria-labelledby="same-{s.id}">
                      <button aria-pressed={!per(s)} onclick={() => { perSitting[s.id] = false; setSame(s, true) }}>Giống nhau cho mọi lễ</button>
                      <button aria-pressed={per(s)} onclick={() => { perSitting[s.id] = true; setSame(s, false) }}>Riêng từng lễ</button>
                    </div>
                  </div>
                {/if}
                {#each per(s) ? s.le.map(l => ({ id: l.id, label: l.gio ? `${l.ten} · ${l.gio}` : l.ten })) : [{ id: '', label: '' }] as g (g.id)}
                  {@const sit = g.id || undefined}
                  <div class="roster-field">
                    {#if g.label}<b class="roster-sitting">{g.label}</b>{/if}
                    <div class="roster-chips" role="group" aria-label={g.label ? `Tiết mục của ${g.label}` : `Tiết mục của ${s.ten}`}>
                      {#each chipNames(s) as n (n)}<button class="roster-chip" aria-pressed={hasItem(s, n, sit)} onclick={() => toggleItem(draft, s, n, sit)}>{n}</button>{/each}
                      <span class="roster-add">
                        <input aria-label={g.label ? `Tiết mục khác cho ${g.label}` : 'Tiết mục khác'} placeholder="Tiết mục khác…" maxlength="120" bind:value={typed[`${s.id}:${g.id}`]}
                          onkeydown={e => { if (e.key === 'Enter') { e.preventDefault(); addOwn(s, sit) } }} />
                        <button onclick={() => addOwn(s, sit)}>Thêm</button>
                      </span>
                    </div>
                  </div>
                {/each}
                {#if s.tiet_muc.length}
                  <div class="roster-items" role="list" aria-label="Mỗi tiết mục mấy người, có vào khi nào">
                    {#each s.tiet_muc as t (t.id)}
                      <div class="roster-item" role="listitem">
                        <b>{t.ten}{#if per(s)}<small>{s.le.filter(l => t.le?.includes(l.id)).map(l => l.ten).join(', ')}</small>{/if}</b>
                        {#if !s.tu_nhap_het}
                          <span class="roster-num" role="group" aria-label="Số người {t.ten} mỗi lần">
                            <button aria-label="Bớt một người" disabled={t.so_nguoi <= 1} onclick={() => count(t, -1)}>−</button>
                            <output aria-live="polite">{t.so_nguoi}</output>
                            <button aria-label="Thêm một người" disabled={t.so_nguoi >= 50} onclick={() => count(t, 1)}>+</button>
                          </span>
                        {/if}
                        <select aria-label="Khi nào có {t.ten}" value={khiChoice(t)} onchange={e => setKhi(t, e.currentTarget.value)}>
                          {#each khiFor(s) as [k, label] (k)}<option value={k}>{label}</option>{/each}
                        </select>
                        {#if t.khi.kieu === 'ngay'}
                          <div class="roster-chips wide">
                            {#each t.khi.ngay as d (d)}<span class="roster-tag">{dm(d)}<button aria-label="Bỏ ngày {dm(d)}" onclick={() => { if (t.khi.kieu === 'ngay') t.khi.ngay = t.khi.ngay.filter(x => x !== d) }}>×</button></span>{/each}
                            <select aria-label="Thêm ngày cho {t.ten}" value="" onchange={e => { pickItemDay(t, e.currentTarget.value); e.currentTarget.value = '' }}>
                              <option value="">Thêm ngày…</option>
                              {#each yearDays(s).filter(d => t.khi.kieu === 'ngay' && !t.khi.ngay.includes(d)) as d (d)}<option value={d}>{dm(d)}</option>{/each}
                            </select>
                          </div>
                        {/if}
                      </div>
                    {/each}
                  </div>
                {:else}
                  <p class="roster-note">Buổi này chưa có tiết mục. Bấm một gợi ý ở trên hoặc gõ tên.</p>
                {/if}
              </section>
            {/each}
          {/if}
          <div class="roster-foot">
            <button onclick={() => goStep('1')}>Quay lại</button>
            {#if services.length}<button class="primary" onclick={() => goStep(needsLists ? '4' : '7')}>{needsLists ? 'Tiếp: Danh sách' : 'Tiếp: Xem trước'}</button>{/if}
          </div>
        </div>

      {:else}
        <div class="roster-card roster-preview-head">
          <h3>Xem trước</h3>
          {#if !services.length}
            <p class="roster-lead">Chưa có buổi nhóm nào. Quay lại bước 1 để thêm.</p>
          {:else}
            <p class="roster-lead">Đây là trang lịch thật của năm {year}, ô trống chờ gõ. Được rồi thì bấm Dùng lịch này; cần sửa thì quay lại bước trước.</p>
          {/if}
          {#if blocked}<div role="alert" class="alert">{blocked.text}</div>{/if}
          {#if problems.length}
            <div role="alert" class="alert"><p>Cần sửa trước khi dùng:</p><ul>{#each problems as p}<li>{p}</li>{/each}</ul></div>
          {/if}
          {#if saveError}<div role="alert" class="alert">{saveError.text}</div>{/if}
          <div class="roster-foot">
            <button onclick={() => goStep(needsLists ? '4' : '2')}>Quay lại</button>
            {#if services.length}
              <button class="primary" disabled={saving || !!problems.length || !!blocked} onclick={use}>{saving ? 'Đang ghi…' : 'Dùng lịch này'}</button>
            {/if}
          </div>
        </div>
        {#if services.length && preview}
          <div class="roster-bar">
            <!-- A segmented control, not the terracotta track: Dùng lịch này is this view's one fill. -->
            <div class="roster-switch roster-preview-q" role="group" aria-label="Quý">
              {#each [1, 2, 3, 4] as q (q)}<button aria-pressed={quarter === q} onclick={() => (quarter = q)}>Quý {q}</button>{/each}
            </div>
          </div>
          <RosterView setup={preview} {year} from={range.from} to={range.to} />
        {/if}
      {/if}
    </div>
  {/if}
</section>
