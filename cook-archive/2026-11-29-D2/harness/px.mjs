// node cook/harness/px.mjs file x,y x,y ...  -> mean hex colour of a 5x5 patch at each point (measured).
import { execFileSync } from 'node:child_process'

const [file, ...pts] = process.argv.slice(2)
for (const pt of pts) {
  const [x, y] = pt.split(',').map(Number)
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `crop=5:5:${x - 2}:${y - 2}`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
  const s = [0, 0, 0]
  for (let i = 0; i < buf.length; i++) s[i % 3] += buf[i]
  const n = buf.length / 3
  console.log(pt, '#' + s.map(v => Math.round(v / n).toString(16).padStart(2, '0')).join(''))
}
