// node cook/harness/matrix.mjs rNN -> cook/stills/rNN/M-<module>.png: one sheet per card, all 6 sizes (1440x900 window).
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const out = `cook/stills/${process.argv[2]}/matrix`
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
const SIZES = [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2]]
for (const mod of ['people', 'care-week', 'roster-week', 'money']) {
  const files = []
  for (const [w, h] of SIZES) {
    await p.goto(`http://127.0.0.1:5199/cook/harness/?mod=${mod}&w=${w}&h=${h}`); await p.waitForTimeout(700)
    const f = `${out}/${mod}-${w}x${h}.png`
    await p.locator('.tile').screenshot({ path: f }); files.push(f)
  }
  // sheet: each shot scaled to 640 wide, padded to 640x400 cells, 3 per row
  const args = files.flatMap(f => ['-i', f])
  const cells = files.map((_, i) => `[${i}]scale=630:390:force_original_aspect_ratio=decrease,pad=640:400:(ow-iw)/2:(oh-ih)/2:color=0xf6f0e7[c${i}]`).join(';')
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...args, '-filter_complex', `${cells};${files.map((_, i) => `[c${i}]`).join('')}xstack=inputs=6:layout=0_0|640_0|1280_0|0_400|640_400|1280_400`, `cook/stills/${process.argv[2]}/M-${mod}.png`])
}
await b.close(); console.log('ok')
