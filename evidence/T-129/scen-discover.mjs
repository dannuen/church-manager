export async function run({ win, box, pick, dlg, say, EV }) {
  pick.click({ timeout: 3000 }).catch(() => {})
  say('wait: ' + dlg('wait'))
  await new Promise(r => setTimeout(r, 1500))
  say(dlg('shot', `${EV}/02-dialog-opened.png`))
  say('--- dump ---\n' + dlg('dump'))
  say('cancel: ' + dlg('cancel'))
  await new Promise(r => setTimeout(r, 800))
  say('box after cancel: ' + JSON.stringify(await box.inputValue()))
}
