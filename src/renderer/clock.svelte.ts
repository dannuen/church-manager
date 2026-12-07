// What the care screens think "now" is (PLAN plan 6 decision 11): set again every minute, so a week that turns over on
// Monday 00:00 while the app is open is seen without a restart. `today` changes only
// when the day does: for screens that need just the day, so a long list is not worked out again every minute.
let offset = 0 // ms added to the real time by the test hook
export const clock = $state({ now: new Date(), today: new Date() })
function tick() {
  clock.now = new Date(Date.now() + offset)
  if (isoDay(clock.now) !== isoDay(clock.today)) clock.today = clock.now
}
setInterval(tick, 60_000)

declare global { interface Window { __setToday?: (iso: string) => void } }
// Test hook: the screens see that local day at 09:00 from now on. It writes nothing.
window.__setToday = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  offset = new Date(y, m - 1, d, 9).getTime() - Date.now()
  tick()
}

const pad = (n: number) => String(n).padStart(2, '0')
/** The local day `YYYY-MM-DD` of a date. */
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
