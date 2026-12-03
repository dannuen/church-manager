// Another program (a sync tool, a virus scanner) holds a file open with no sharing: every read and write of it fails (T-136).
import { spawn, type ChildProcess } from 'node:child_process'

// `share` 'Read': others may still read the file but never write or replace it (Word does this; T-179 finding 1).
export function lock(file: string, share: 'None' | 'Read' = 'None'): Promise<ChildProcess> {
  return new Promise((ok, bad) => {
    const ps = spawn('powershell', ['-NoProfile', '-Command', `$f=[IO.File]::Open($env:CM_LOCK,'Open','${share === 'None' ? 'ReadWrite' : 'Read'}','${share}'); Write-Output locked; Start-Sleep 120`], { env: { ...process.env, CM_LOCK: file } })
    ps.stdout.on('data', d => { if (String(d).includes('locked')) ok(ps) })
    ps.on('error', bad); ps.on('exit', c => bad(new Error('lock process ended: ' + c)))
  })
}

export const unlock = (ps: ChildProcess) => new Promise<void>(ok => { ps.removeAllListeners('exit'); ps.on('exit', () => ok()); ps.kill() })
