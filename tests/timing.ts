// Speed limits fail only under `npm run test:timing` (CM_TIMING=1, on a quiet PC). On a busy PC they flake,
// so plain `npm test` / `npm run e2e` only log the time. Plain throw: works in both vitest and Playwright.
export function expectFast(ms: number, limit: number, what: string): void {
  console.log(`${what}: ${ms.toFixed(0)} ms (limit ${limit} ms)`)
  if (process.env.CM_TIMING === '1' && !(ms < limit)) throw new Error(`${what} took ${ms.toFixed(0)} ms, limit ${limit} ms`)
}
