// Self-check for one mockup page, run in the browser console (or by the design session):
//   eval(await (await fetch('../_src/audit.js')).text()); await cmAudit()
// It reports: page scroll, clipped content, missing --cm- variables, and text pairs under WCAG AA (4.5:1).
// Contrast on glass is worked out against the lightest and the darkest thing that can sit behind the glass.
window.cmAudit = async function () {
  const css = getComputedStyle(document.documentElement)
  const v = n => css.getPropertyValue(n).trim()
  const out = { scroll: [], clipped: [], missing: [], contrast: [], min: 99 }

  // 1. One screen, no page scroll.
  const se = document.scrollingElement
  if (se.scrollHeight > innerHeight + 1 || se.scrollWidth > innerWidth + 1) out.scroll.push(`${se.scrollWidth}x${se.scrollHeight} in ${innerWidth}x${innerHeight}`)

  // 2. Nothing clipped, except the boxes that are meant to scroll.
  for (const el of document.querySelectorAll('.frame *')) {
    if (el.closest('svg') || el.matches('.table-wrap, .scroll, .parts, .sr')) continue
    const s = getComputedStyle(el)
    if (s.overflow === 'visible' && s.textOverflow !== 'ellipsis') continue
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
      out.clipped.push(`${el.tagName.toLowerCase()}.${el.className} "${el.textContent.trim().slice(0, 30)}" ${el.scrollWidth}>${el.clientWidth} / ${el.scrollHeight}>${el.clientHeight}`)
  }

  // 3. Every variable base.css uses is set by the theme.
  const base = await (await fetch('../shared/base.css')).text()
  for (const n of new Set(base.match(/--cm-[a-z0-9-]+/g))) if (!v(n)) out.missing.push(n)

  // 4. Contrast.
  const probe = document.createElement('i'); document.body.append(probe)
  const rgba = c => { probe.style.color = ''; probe.style.color = c; const m = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1] }
  const colors = s => (s.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi) || []).map(rgba)
  const over = (top, bot) => [0, 1, 2].map(i => top[i] * top[3] + bot[i] * (1 - top[3])).concat(1)
  const lum = c => { const [r, g, b] = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b }
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + .05) / (lo + .05) }
  // Every color a layered background can show: opaque ones, and see-through ones over each opaque one.
  const spread = s => { const all = colors(s), solid = all.filter(c => c[3] === 1); return solid.concat(all.filter(c => c[3] < 1).flatMap(c => solid.map(b => over(c, b)))) }
  const ends = list => { const s = [...list].sort((a, b) => lum(a) - lum(b)); return [s[0], s.at(-1)] }

  // What can sit behind the glass: gradient stops, the orb, or sampled photo pixels (with the wash on top).
  let stage = spread(v('--cm-bg-art') + ' ' + v('--cm-bg-color'))
  const art = v('--cm-bg-art').match(/url\(["']?([^"')]+)/)
  let bandStage = stage // the orb never sits behind the band
  if (art && /\.svg/.test(art[1])) stage = stage.concat(colors(await (await fetch(art[1])).text()).filter(c => c[3] === 1))
  if (art && /\.jpe?g/.test(art[1])) {
    const img = new Image(); img.src = art[1]; await img.decode()
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 36; const cx = cv.getContext('2d'); cx.filter = 'blur(1px)'; cx.drawImage(img, 0, 0, 64, 36)
    const px = cx.getImageData(0, 0, 64, 36).data, wash = colors(v('--cm-bg-wash'))
    stage = []; bandStage = []
    for (let y = 0; y < 36; y++) for (let x = 0; x < 64; x++) { const i = (y * 64 + x) * 4, p = [px[i], px[i + 1], px[i + 2], 1]; for (const w of wash) stage.push(over(w, p)); if (y < 6) bandStage.push(over(wash[0], p)) }
  }
  const [stLo, stHi] = ends(stage), [bandLo, bandHi] = ends(bandStage)
  const test = (name, fg, bgs) => { for (const bg of bgs) { const r = ratio(over(fg, bg), bg); out.min = Math.min(out.min, r); if (r < 4.5) { out.contrast.push(`${name}: ${r.toFixed(2)}`); break } } }
  const c1 = n => rgba(v(n)), glassOn = n => [stLo, stHi].map(s => over(c1(n), s))

  test('band text on stage', c1('--cm-band-text'), [bandLo, bandHi]); test('band muted on stage', c1('--cm-band-muted'), [bandLo, bandHi])
  for (const g of ['--cm-glass', '--cm-glass-strong']) {
    const bg = glassOn(g)
    for (const t of ['--cm-text', '--cm-text-muted', '--cm-link', '--cm-good', '--cm-flag']) test(`${t} on ${g}`, c1(t), bg)
    for (const s of ['in', 'coming', 'out', 'ended']) test(`badge ${s} on ${g}`, c1(`--cm-st-${s}`), bg.map(b => over(c1(`--cm-st-${s}-bg`), b)))
    test(`warn on ${g}`, c1('--cm-warn-text'), bg.map(b => over(c1('--cm-warn-bg'), b)))
    test(`placeholder on ${g}`, c1('--cm-placeholder'), bg.map(b => over(c1('--cm-well'), b)))
    test(`chip on ${g}`, c1('--cm-chip-text'), bg.map(b => over(c1('--cm-chip-bg'), b)))
    test(`seg label on ${g}`, c1('--cm-text-muted'), bg.map(b => over(c1('--cm-seg-bg'), b)))
    const layered = n => bg.flatMap(b => colors(v(n)).map(c => over(c, b)))
    test(`seg thumb on ${g}`, c1('--cm-seg-thumb-text'), layered('--cm-seg-thumb-bg'))
    test(`plain button on ${g}`, c1('--cm-btn-plain-text'), layered('--cm-btn-plain-bg'))
    test(`avatar initials on ${g}`, c1('--cm-avatar-text'), layered('--cm-avatar-bg'))
  }
  test('plain button on stage', c1('--cm-btn-plain-text'), [bandLo, bandHi].flatMap(b => colors(v('--cm-btn-plain-bg')).map(c => over(c, b))))
  test('main button', c1('--cm-btn-main-text'), spread(v('--cm-btn-main-bg'))); test('danger button', c1('--cm-btn-danger-text'), spread(v('--cm-btn-danger-bg')))
  test('chip on', c1('--cm-chip-on-text'), spread(v('--cm-chip-on-bg')))
  test('chart text on money art', c1('--cm-chart-text'), spread(v('--cm-art-money')))
  test('art chip (over white, over black)', c1('--cm-art-chip-text'), [[255, 255, 255, 1], [0, 0, 0, 1]].map(b => over(c1('--cm-art-chip-bg'), b)))
  test('table head', c1('--cm-text-muted'), [c1('--cm-thead-bg')]); test('dialog', c1('--cm-text-muted'), [c1('--cm-dialog-bg')])
  probe.remove()
  out.min = +out.min.toFixed(2)
  return out
}
