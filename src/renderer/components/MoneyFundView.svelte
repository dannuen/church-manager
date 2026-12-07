<script lang="ts">
  // One fund other than Quỹ Tự trị (plan: tiền đầu kỳ + quỹ): its thu/chi lines, its note, and Gộp quỹ, which moves the whole
  // remainder into Quỹ Tự trị or another open fund and closes it. Every change is ONE saveNote on the fund's own file.
  import { saveNote } from '../data.svelte'
  import { clock, isoDay } from '../clock.svelte'
  import { readMoney, formatDong } from '../../core/money'
  import { balance, mergesInto, fundProblem, addEntry, removeEntry, mergeFund, fundName, mergeLine, MAIN, DAY, type Fund } from '../../core/funds'
  import { plainError, changed, FUND, MONEY_AMOUNT, type Plain } from '../../shared/errors'
  import type { NoteRec } from '../../shared/api'

  let { fund, rec, funds, onDirty }: { fund: Fund; rec: NoteRec; funds: Fund[]; onDirty(dirty: boolean): void } = $props()

  const left = $derived(balance(fund, funds))
  const merged = $derived(mergesInto(fund.ten, funds))
  const closed = $derived(!!fund.dong)
  const problem = $derived(fundProblem(fund, funds))
  const readOnly = $derived(closed || fund.bad || !!rec.error)
  const fail = (e: unknown): Plain => FUND[(e as Error).message] ?? plainError(e, 'edit')
  const cell = (v: number | null) => (v === null ? '' : formatDong(v))

  let error = $state<Plain | null>(null), status = $state(''), busy = $state(false)
  // A line, a removal or a merge is built from the copy on screen, so it sends that copy's mtimeMs. Only the typed fund note
  // keeps text from an older copy: it sends the copy it was typed on (`noteBase`) and takes the new one after note_changed.
  let noteBase: number | null = null
  async function write(data: Record<string, unknown>, body: string, log: string, base: number | null = rec.mtimeMs): Promise<boolean> {
    busy = true; error = null; status = ''
    try { await saveNote(rec.rel, data, body, log, base); status = 'Đã lưu.'; if (noteBase === base) noteBase = rec.mtimeMs; return true } // own write: the typed note now stands on the new copy
    catch (e) {
      error = fail(e)
      if (changed(e)) base = noteBase = rec.mtimeMs // Lưu again writes the typed note over the new copy
      return false
    } finally { busy = false }
  }

  // Thêm một dòng.
  let ngay = $state(isoDay(clock.now)), thu = $state(''), chi = $state(''), note = $state('')
  async function add(e: SubmitEvent) {
    e.preventDefault()
    if (!DAY.test(ngay)) { error = FUND.FUND_DAY; return }
    const t = readMoney(thu, 'box', 'amount'), c = readMoney(chi, 'box', 'amount')
    if (t.warn !== undefined || c.warn !== undefined) { error = MONEY_AMOUNT; return }
    if ((t.n === null) === (c.n === null)) { error = FUND.FUND_EMPTY; return }
    let data
    try { data = addEntry(rec.data, { ngay, thu: t.n, chi: c.n, note: note.normalize('NFC') }) } catch (err) { error = fail(err); return }
    const sent = { thu, chi, note }
    if (!await write(data, rec.body, `Thêm khoản quỹ ${fund.ten}`)) return
    // A box typed in while it saved keeps its text.
    if (thu === sent.thu) thu = ''
    if (chi === sent.chi) chi = ''
    if (note === sent.note) note = ''
  }

  let delAt = $state<number | null>(null)
  // A new copy of the file (an Obsidian edit) may move the lines, so a pending `Xoá dòng này` is dropped (T-226 optional 5).
  $effect(() => { void rec.mtimeMs; delAt = null })
  async function del(i: number) {
    delAt = null
    let data
    try { data = removeEntry(rec.data, i) } catch (err) { error = fail(err); return }
    await write(data, rec.body, `Xoá khoản quỹ ${fund.ten}`)
  }

  let body = $state<string | null>(null) // typed note, kept until saved
  const noteVal = $derived(body ?? rec.body.trim())
  async function saveNoteText() {
    if (body === null) return
    const sent = body
    if (await write(rec.data, body.normalize('NFC') + (body.trim() ? '\n' : ''), `Sửa ghi chú quỹ ${fund.ten}`, noteBase) && body === sent) { body = null; noteBase = null } // text typed while it saved stays, to be saved again
  }
  // Typed and not saved: the money page asks before another fund or page drops it.
  $effect(() => onDirty(!readOnly && (!!(thu.trim() || chi.trim() || note.trim()) || (body !== null && body !== rec.body.trim()))))
  $effect(() => () => onDirty(false))

  // Gộp quỹ.
  const targets = $derived([MAIN, ...funds.filter(f => !f.dong && f.ten !== fund.ten).map(f => f.ten)])
  let asking = $state(false), mDay = $state(''), target = $state<string>(MAIN)
  function openMerge() { mDay = isoDay(clock.now); target = MAIN; error = null; asking = true }
  async function merge() {
    if (!DAY.test(mDay)) { error = FUND.FUND_DAY; return }
    let data
    try { data = mergeFund(rec.data, fund, funds, mDay, target === '' ? null : target) } catch (err) { error = fail(err); return }
    if (await write(data, rec.body, target ? `Gộp quỹ ${fund.ten} vào ${fundName(target)}` : `Đóng quỹ ${fund.ten}`)) asking = false
  }
  const focus = (el: HTMLElement) => el.focus()
</script>

<svelte:window onkeydown={e => { if (asking && e.key === 'Escape') { e.preventDefault(); asking = false } }} />

<section class="money-fund" aria-label={`Quỹ ${fund.ten}`}>
  <dl class="money-sum">
    <div><dt>Quỹ</dt><dd>{fund.ten}</dd></div>
    <div><dt>{closed ? "Số đã gộp" : "Còn lại"}</dt><dd data-sum="fund-left">{formatDong(left)}</dd></div>
    {#if fund.mo}<div><dt>Mở ngày</dt><dd>{fund.mo}</dd></div>{/if}
  </dl>

  {#if closed}
    <p class="money-closed" role="status">Đã {fund.vao ? `gộp vào ${fundName(fund.vao)}` : 'đóng'} ngày {fund.dong}.</p>
  {:else if !readOnly}
    <div class="money-report-link"><button onclick={openMerge}>Gộp quỹ</button></div>
  {/if}
  {#if fund.bad}<div role="alert" class="alert">{FUND.FUND_SHAPE.text}</div>{/if}
  {#if problem}<div role="alert" class="alert" data-problem={problem}>{FUND[problem].text}</div>{/if}
  {#if error && !asking}<div role="alert" class="alert">{error.text}</div>{/if}
  {#if status}<span role="status">{status}</span>{/if}

  <table class="data-table money-table money-fund-table">
    <thead><tr><th scope="col">Ngày</th><th scope="col" class="num">Thu</th><th scope="col" class="num">Chi</th><th scope="col">Ghi chú</th><th scope="col"><span class="sr-only">Xoá</span></th></tr></thead>
    <tbody>
      {#each fund.entries as e, i (i)}
        <tr data-entry={i}>
          <th scope="row">{e.ngay}</th><td class="num">{cell(e.thu)}</td><td class="num">{cell(e.chi)}</td>
          <td>{e.note}{#if e.warn}<p class="money-warn">Số {e.warn} trong tệp không phải số đồng nguyên nên chưa được tính.</p>{/if}</td>
          <td class="row-actions">
            {#if !readOnly}
              {#if delAt === i}
                <button class="drop" onclick={() => del(i)} disabled={busy}>Xoá dòng này</button>
                <button onclick={() => (delAt = null)}>Huỷ</button>
              {:else}
                <button aria-label={`Xoá dòng ${i + 1}`} onclick={() => (delAt = i)}>Xoá</button>
              {/if}
            {/if}
          </td>
        </tr>
      {/each}
      {#each merged as m}
        <tr class="money-merge-in"><th scope="row">{m.ngay}</th><td class="num" colspan="2">{mergeLine(m)}</td><td></td><td></td></tr>
      {/each}
      {#if !fund.entries.length && !merged.length}<tr><td colspan="5" class="muted">Chưa có khoản nào.</td></tr>{/if}
    </tbody>
  </table>

  {#if !readOnly}
    <form class="money-add" onsubmit={add} novalidate>
      <label><span>Ngày</span><input type="date" bind:value={ngay} /></label>
      <label><span>Thu</span><input class="money-box" inputmode="numeric" autocomplete="off" bind:value={thu} /></label>
      <label><span>Chi</span><input class="money-box" inputmode="numeric" autocomplete="off" bind:value={chi} /></label>
      <label class="grow"><span>Ghi chú</span><input autocomplete="off" bind:value={note} /></label>
      <button type="submit" disabled={busy}>Thêm khoản</button>
    </form>
  {/if}

  <label class="money-fund-note"><span>Ghi chú quỹ</span>
    <textarea class="money-note" rows="3" readonly={readOnly} bind:value={() => noteVal, v => { if (body === null) noteBase = rec.mtimeMs; body = v }}></textarea>
  </label>
  {#if !readOnly && body !== null}<div><button onclick={saveNoteText} disabled={busy}>Lưu ghi chú</button></div>{/if}
</section>

{#if asking}
  <div class="ask-scrim" aria-hidden="true"></div>
  <div class="ask" role="alertdialog" aria-labelledby="fund-ask-title" aria-describedby="fund-ask-text" tabindex="-1">
    <h2 id="fund-ask-title">Gộp quỹ {fund.ten}?</h2>
    <p id="fund-ask-text">Số còn lại {formatDong(left)} sẽ chuyển sang quỹ được chọn. Sau đó quỹ {fund.ten} chỉ còn để xem.</p>
    <label><span>Gộp vào</span>
      <select bind:value={target} use:focus>
        {#each targets as t (t)}<option value={t}>{fundName(t)}</option>{/each}
        {#if left === 0}<option value="">Không gộp (chỉ đóng quỹ)</option>{/if}
      </select>
    </label>
    <label><span>Ngày</span><input type="date" bind:value={mDay} /></label>
    {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
    <div class="ask-actions">
      <button class="safe" onclick={() => (asking = false)}>Huỷ</button>
      <button class="drop" onclick={merge} disabled={busy}>Gộp quỹ</button>
    </div>
  </div>
{/if}
