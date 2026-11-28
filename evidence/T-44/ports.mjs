// T-44: does the running app listen on any port? Starts the built app directly (no Playwright, which adds its own debug port),
// with a fake church in a temp folder, then lists listening TCP and UDP ports owned by the app's process tree.
// Run after `npm run build`: node evidence/T-44/ports.mjs
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createRequire } from 'node:module'

const electron = createRequire(import.meta.url)('electron')
const root = mkdtempSync(join(tmpdir(), 'cm-t44-ports-'))
const hub = join(root, 'Hub'), userData = join(root, 'userData')
mkdirSync(join(hub, '_app'), { recursive: true }); mkdirSync(userData)
execFileSync(process.execPath, [resolve('node_modules/tsx/dist/cli.mjs'), 'scripts/fake-church.ts', hub, '--people', '10'], { stdio: 'inherit' })
const list = JSON.parse(readFileSync(join(hub, '_app', 'churches.json'), 'utf8'))
writeFileSync(join(userData, 'settings.json'), JSON.stringify({ hubDir: hub, lastChurch: list[0].id }))

const env = { ...process.env }; delete env.ELECTRON_RENDERER_URL; delete env.ELECTRON_RUN_AS_NODE
const child = spawn(electron, [resolve('out/main/index.js'), `--user-data-dir=${userData}`], { env, stdio: 'ignore' })
await new Promise(r => setTimeout(r, 7000))

const ps = (cmd) => execFileSync('powershell', ['-NoProfile', '-Command', cmd], { encoding: 'utf8' }).trim()
const procs = JSON.parse(ps('Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name | ConvertTo-Json -Compress'))
const tree = new Set([child.pid])
for (let grew = true; grew;) { grew = false; for (const p of procs) if (tree.has(p.ParentProcessId) && !tree.has(p.ProcessId)) { tree.add(p.ProcessId); grew = true } }
const pids = [...tree].join(',')
console.log('app process tree:', procs.filter(p => tree.has(p.ProcessId)).map(p => `${p.Name}:${p.ProcessId}`).join(' '))
const tcp = ps(`@(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { @(${pids}) -contains $_.OwningProcess } | ForEach-Object { "$($_.LocalAddress):$($_.LocalPort) pid $($_.OwningProcess)" }) -join "; "`)
const tcpAll = ps(`@(Get-NetTCPConnection -ErrorAction SilentlyContinue | Where-Object { @(${pids}) -contains $_.OwningProcess } | ForEach-Object { "$($_.State) $($_.LocalAddress):$($_.LocalPort)->$($_.RemoteAddress):$($_.RemotePort)" }) -join "; "`)
const udp = ps(`@(Get-NetUDPEndpoint -ErrorAction SilentlyContinue | Where-Object { @(${pids}) -contains $_.OwningProcess } | ForEach-Object { "$($_.LocalAddress):$($_.LocalPort) pid $($_.OwningProcess)" }) -join "; "`)
console.log('listening TCP ports of the app:', tcp || '(none)')
console.log('all TCP connections of the app:', tcpAll || '(none)')
console.log('UDP endpoints of the app:', udp || '(none)')

execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
await new Promise(r => setTimeout(r, 800))
rmSync(root, { recursive: true, force: true })
process.exit(tcp ? 1 : 0)
