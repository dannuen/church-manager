<script lang="ts">
  // Đặt lịch phục vụ (plan 10a "Pages, rail and tile", roster-setup; T-410). From a blank page, broad to narrow: step 1 the
  // services (name, day, how often, sittings and times), step 2 their items (suggestions or typed, people per time, "Có vào
  // khi nào?", same for every sitting or per sitting, "Tự nhập hết"), step 7 the real roster as a preview and `Dùng lịch này`.
  // Steps of later plans (3, 5, 6) and the lists (step 4, T-412) are not drawn. Nothing is written before `Dùng lịch này`,
  // so Huỷ loses nothing on disk. Arg: the step, `1`, `2` or `7`. The rail marks Lịch phục vụ.
  import { untrack } from 'svelte'
  import { useNotes, saveMany } from '../data.svelte'
  import { back, goInstead, showArg } from '../nav.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { nfc } from '../../core/links'
  import { readSetup, setupData, SUGGESTED_ITEMS, type Item, type Service } from '../../core/roster'
  import { meetingDays, quarterOf, quarterRange } from '../../core/roster-dates'
  import { readYear, writeYear, lostCells, droppedRows } from '../../core/roster-file'
  import { ROSTER_BROKEN, ROSTER_NOT_OURS, ROSTER_NEWER, plainError, type Plain } from '../../shared/errors'
  import {
    newDraft, addService, removeService, setDay, dayChoice, setFreq, freqChoice, addDay, setSittings, setSame, isSame,
    toggleItem, hasItem, addTyped, setManual, setKhi, khiChoice, draftProblems,
  } from '../roster-setup'
  import { DAYS, dm, ngayText } from '../roster-view'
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

  // Steps shown now, numbered by place (step 4 joins with T-412; 3, 5 and 6 are 10b's).
  const STEPS = [{ id: '1', name: 'Các buổi nhóm' }, { id: '2', name: 'Tiết mục' }, { id: '7', name: 'Xem trước' }] as const
  let step = $state(STEPS.some(s => s.id === untrack(() => arg)) ? untrack(() => arg)! : '1')
  const at = $derived(STEPS.findIndex(s => s.id === step))
  function goStep(id: string) {
    step = id
    showArg('roster-setup', id)
    document.querySelector('.page')?.scrollTo({ top: 0 })
  }

  let draft = $state(newDraft(year))
  const services = $derived(draft.phien[0].buoi)
  const snap = $derived($state.snapshot(draft))
  const problems = $derived(draftProblems(snap))
  let done = false
  const dirty = $derived(services.length > 0)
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

  // Dùng lịch này: the setup and this year's file with empty cells, in one save (one log line). Before any save, the names
  // and the pastor's rows it would drop are counted (T-422, T-424) and asked about.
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
    const setup = readSetup(setupData(snap)).setup!
    const oldYear = yearRec ? { data: yearRec.data, body: yearRec.body, raw: '', eol: yearRec.body.includes('\r\n') ? '\r\n' as const : '\n' as const } : null
    const before = oldYear ? readYear(oldYear, old?.setup ?? setup, year) : null
    if (before?.problems.some(p => p.code !== 'ROSTER_TABLE')) throw new Error('note_has_error')
    const y = writeYear(oldYear, setup, year, {}, {})
    const lost = before ? lostCells(before.cells, readYear({ data: y.data, body: y.body }, setup, year).cells).length : 0
    const rows = oldYear ? droppedRows(oldYear, setup, year).length : 0
    return { setup, y, lost, rows }
  }
  function use() {
    if (saving || problems.length || blocked) return
    saveError = null
    try {
      const { lost, rows } = plan()
      if (lost || rows) { losing = `Sẽ mất ${[lost ? `${lost} ô đã có tên` : '', rows ? `${rows} dòng tự gõ` : ''].filter(Boolean).join(' và ')} trong tệp ${year}.md. Tiếp tục?`; return }
      void write()
    } catch (e) { saveError = plainError(e, 'note') }
  }
  async function write() {
    losing = null
    saving = true
    try {
      const { y } = plan()
      await saveMany([
        { rel: SETUP, data: setupData(snap), body: setupRec?.body ?? '', mtimeMs: setupRec?.mtimeMs ?? null },
        { rel: YEAR_FILE, data: y.data, body: y.body, mtimeMs: yearRec?.mtimeMs ?? null },
      ], 'Tạo lịch phục vụ')
      done = true
      goInstead('roster', `${year}-Q${quarter}`)
    } catch (e) { saveError = plainError(e, 'note') } finally { saving = false }
  }

  function cancel() { back() } // LeaveAsk asks first while the draft has a service
</script>

<LeaveAsk dirty={dirty && !done} />
{#if losing}
  <Ask title="Ghi lịch mới?" text={losing} safe="Không ghi" act="Vẫn ghi" onSafe={() => (losing = null)} onAct={write} busy={saving} />
{/if}

<section class="roster-setup">
  {#if made}
    <div class="roster-blank">
      <div>
        <h3>Hội Thánh đã có lịch phục vụ</h3>
        <p>Lịch đã được tạo. Hãy mở trang Lịch phục vụ để xem.</p>
      </div>
      <button class="primary" onclick={() => goInstead('roster')}>Xem lịch phục vụ</button>
    </div>
  {:else}
    <nav class="roster-steps" aria-label="Các bước đặt lịch">
      <ol>
        {#each STEPS as s, i (s.id)}
          <li>
            <button aria-current={s.id === step ? 'step' : undefined} class:done={i < at} onclick={() => goStep(s.id)}>
              <em aria-hidden="true">{i + 1}</em>
              <span><b>{s.name}</b><small>{
                s.id === '1' ? (services.length ? `${services.length} buổi nhóm` : 'Chưa có buổi nào')
                : s.id === '2' ? (services.some(x => x.tiet_muc.length) ? `${services.reduce((n, x) => n + x.tiet_muc.length, 0)} tiết mục` : 'Chưa chọn tiết mục')
                : 'Lịch cả năm, trước khi ghi'}</small></span>
            </button>
          </li>
        {/each}
      </ol>
      <button class="roster-cancel" onclick={cancel}>Huỷ</button>
    </nav>

    <div class="roster-stage">
      {#if step === '1'}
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
            {#if services.length}<button class="primary" onclick={() => goStep('7')}>Tiếp: Xem trước</button>{/if}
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
            <button onclick={() => goStep('2')}>Quay lại</button>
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
