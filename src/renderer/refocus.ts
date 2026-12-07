/** WCAG 2.4.3 (T-150, T-265): the focus after a form closed, called after `tick()`. The button that opened it; drawn again,
 *  the button in `box` with the same text; gone (a row that left), the first button in `box`. */
export function refocus(opener: HTMLElement | null, box: ParentNode | null): void {
  if (document.activeElement !== document.body) return // a slow save: the pastor is in another box by now
  if (opener?.isConnected) return opener.focus()
  const bs = [...(box?.querySelectorAll('button') ?? [])]
  ;(bs.find(b => b.textContent === opener?.textContent) ?? bs[0])?.focus()
}
