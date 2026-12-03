export async function run({ box, say, win, EV }) {
  say('after app restart, Sửa box=' + JSON.stringify(await box.inputValue()))
  await win.screenshot({ path: `${EV}/12-after-restart.png` })
}
