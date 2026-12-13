// The only place markdown becomes HTML (docs/plans/plan-9.md decision 1). Raw HTML in a note is shown as text; links and
// images go only where the rules below allow. Pages put the result in {@html} inside `.article` and nowhere else.
import { Marked, type Tokens } from 'marked'
import { nfc, isWebLink } from '../core/links'
import { mediaRel } from '../core/history'
import { fileUrl } from '../shared/file-url'

export type MarkdownOpts = {
  /** A note name (NFC, before `#` and `|`) → the page that shows it, or null: drawn as a missing link. */
  link(name: string): { page: string; arg: string } | null
  /** A path from `![[…]]` or `![](…)` → the address to load, or null: drawn as text. */
  image(path: string): string | null
}

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const esc = (s: string) => s.replace(/[&<>"']/g, c => ESC[c]!)
// marked's own text escape: an `&` that starts an entity stays, so `&amp;` in a note shows once as `&`, not as `&amp;`.
const escText = (s: string) => s.replace(/&(?!#?\w+;)|[<>"']/g, c => ESC[c]!)

const IMG = /\.(jpe?g|png|gif|webp|bmp)$/i
/** The image rule pages use: a path inside Ảnh & Video (decision 4's path rule) of an image type. */
export const mediaImage = (path: string): string | null => {
  const rel = mediaRel(path.trim())
  return rel && IMG.test(rel) ? fileUrl('media', rel) : null
}

// Set for the length of one synchronous parse: the instance is shared, the lookups are per call.
let cur: MarkdownOpts = { link: () => null, image: () => null }

const img = (path: string, alt: string) => {
  const src = cur.image(path)
  return src ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy">` : esc(alt || path)
}

type Wiki = Tokens.Generic & { embed: boolean; target: string; label: string }

const md = new Marked({
  gfm: true,
  extensions: [{
    name: 'wikilink',
    level: 'inline',
    start: (src: string) => { const i = src.search(/!?\[\[/); return i < 0 ? undefined : i },
    tokenizer(src: string) {
      const m = /^(!?)\[\[([^\]\n]+)\]\]/.exec(src)
      if (!m) return undefined
      const [target = '', label] = m[2]!.split('|')
      return { type: 'wikilink', raw: m[0], embed: !!m[1], target: target.trim(), label: (label ?? '').trim() } as Wiki
    },
    renderer(t) {
      const w = t as Wiki
      if (w.embed) return img(w.target, w.label)
      const name = nfc(w.target.split('#')[0]!.trim())
      const text = esc(w.label || w.target)
      const to = name ? cur.link(name) : null
      return to ? `<a href="#" class="note-link" data-page="${esc(to.page)}" data-arg="${esc(to.arg)}">${text}</a>` : `<span class="note-link missing">${text}</span>`
    }
  }],
  renderer: {
    html({ text, block }) { return block ? `<p>${esc(text)}</p>\n` : esc(text) },
    // After an inline <pre>, <code>, <kbd> or <script> marked hands the rest of the paragraph over as raw text marked
    // `escaped` (T-361 finding 1). Escape it here; other text goes to marked's own renderer, which escapes it.
    text(t) { return !('tokens' in t && t.tokens) && 'escaped' in t && t.escaped ? escText(t.text) : false },
    link({ href, tokens }) {
      const inner = this.parser.parseInline(tokens)
      if (href.startsWith('#')) return `<a href="${esc(href)}">${inner}</a>`
      // openWeb's own rule, so every web link drawn here is one main will open.
      return isWebLink(href) ? `<a href="${esc(href)}" class="web-link" data-web>${inner}</a>` : inner
    },
    image({ href, text }) { return img(href, text) }
  }
})

/** Safe HTML for a note body. */
export function renderMarkdown(text: string, opts: MarkdownOpts): string {
  cur = opts
  try { return md.parse(text, { async: false }) as string } finally { cur = { link: () => null, image: () => null } }
}
