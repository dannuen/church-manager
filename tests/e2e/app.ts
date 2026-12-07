// Every e2e spec imports from here, not from '@playwright/test' (tests/shared/e2e-imports.test.ts checks it).
// It adds one guard to every test: the app must never show or log "[object …]", "undefined" or "NaN"
// (plan 6: an alert said "[object PointerEvent]" and no test noticed). The text is caught on screen, in
// console lines and in page errors, and the test fails at its end with the text found.
import { test as base, expect, _electron as electron, type ElectronApplication, type Page } from '@playwright/test'

export { expect, type ElectronApplication, type Page }

const BAD = /\[object [A-Za-z]+\]|\bundefined\b|\bNaN\b/
let seen: string[] = []

export const test = base.extend<{ textGuard: void }>({
  textGuard: [async ({}, use) => {
    seen = []
    await use()
    expect(seen, `the app showed or logged broken text:\n${seen.join('\n')}`).toEqual([])
  }, { auto: true }],
})

// Watches the page's text from inside: any shown text that matches is sent to the console, where watch() reads it.
function install(page: Page): Promise<void> {
  return page.evaluate((src) => {
    const w = window as unknown as { __cmTextGuard?: boolean }
    if (w.__cmTextGuard) return
    w.__cmTextGuard = true
    const bad = new RegExp(src)
    const check = (n: Node) => {
      const all = n.nodeType === Node.TEXT_NODE ? [n] : (() => {
        const out: Node[] = [], walk = document.createTreeWalker(n, NodeFilter.SHOW_TEXT)
        while (walk.nextNode()) out.push(walk.currentNode)
        return out
      })()
      for (const t of all) if (bad.test(t.textContent ?? '') && !t.parentElement?.closest('script, style')) console.error(`cm-text-guard: ${t.textContent!.trim().slice(0, 120)}`)
    }
    check(document.body)
    new MutationObserver(list => {
      for (const m of list) {
        if (m.type === 'characterData') check(m.target)
        else m.addedNodes.forEach(check)
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true })
  }, BAD.source).catch(() => {}) // the window may be closing
}

function watch(page: Page): void {
  page.on('console', m => { if (BAD.test(m.text())) seen.push(`console ${m.type()}: ${m.text()}`) })
  page.on('pageerror', e => { if (BAD.test(e.message)) seen.push(`page error: ${e.message}`) })
  page.on('load', () => void install(page))
  void install(page)
}

async function launch(...args: Parameters<typeof electron.launch>): Promise<ElectronApplication> {
  const app = await electron.launch(...args)
  // Closing the app with typed text asks in a real Windows box: a test closes without it, unless it sets its own answer.
  await app.evaluate(({ dialog }) => { dialog.showMessageBoxSync = () => 1 })
  app.windows().forEach(watch)
  app.on('window', watch)
  return app
}

// Same name as Playwright's, so a spec only changes its import line.
export const _electron = { launch }
