<script lang="ts">
  // The pastor's private note for one note (PLAN "Private notes"): kept only in the Hub, never in the church folder or its log.
  import { plainError, type Plain } from '../../shared/errors'

  // `text` is bindable so the page keeps typed text when it is drawn again (a rename, T-83 finding 3); null = not read yet.
  let { rel, onDirty, text = $bindable(null) }: { rel: string; onDirty?(dirty: boolean): void; text?: string | null } = $props()

  let before = $state<string | null>(null) // the text readPrivate gave; null while reading
  let newer = $state<string | null>(null) // the Hub file after an edit outside the app
  let error = $state<Plain | null>(null)
  let busy = $state(false)
  let saved = $state(false)

  window.church.readPrivate(rel).then(t => { before = t; text ??= t }, e => { error = plainError(e, 'note') })
  $effect(() => { onDirty?.(before !== null && text !== before) })

  async function save() {
    if (before === null) return
    busy = true; error = null; saved = false
    try {
      const sent = text ?? ''
      await window.church.savePrivate(rel, sent, before)
      before = sent; newer = null; saved = text === sent // letters typed while it saved are still unsaved
    } catch (e) {
      error = plainError(e, 'note')
      // Edited outside since it was read: keep the typed text, show the newer file, and a second Lưu writes over it knowingly.
      if (/cm:note_changed/.test(e instanceof Error ? e.message : '')) {
        const t = await window.church.readPrivate(rel).catch(() => null)
        if (t !== null) { newer = t; before = t }
      }
    } finally { busy = false }
  }
</script>

<div class="private-note">
  <label for="private-note-text">Ghi chú riêng</label>
  <p class="muted" id="private-note-hint">Chỉ lưu trong Hub của Mục sư, không đi theo bàn giao.</p>
  {#if error}<div role="alert" class="alert">{error.text}</div>{/if}
  {#if newer !== null}
    <p>Bản đang có trong Hub:</p>
    <pre class="private-newer">{newer}</pre>
    <p>Chữ bạn gõ vẫn còn bên dưới. Bấm Lưu để thay bản trong Hub bằng chữ của bạn.</p>
  {/if}
  <textarea id="private-note-text" aria-describedby="private-note-hint" rows="5" value={text ?? ''} oninput={e => { text = e.currentTarget.value; saved = false }} disabled={before === null}></textarea>
  <div class="form-actions">
    <button class="primary" onclick={save} disabled={busy || before === null}>Lưu ghi chú riêng</button>
    {#if busy}<span aria-live="polite">Đang lưu…</span>{:else if saved}<span aria-live="polite">Đã lưu.</span>{/if}
  </div>
</div>
