// Dialog STUBBED in the main process (same method as the committed e2e). Not the native dialog.
import { readFileSync, readdirSync } from 'node:fs'
const T = 'C:/Users/danng/AppData/Local/Temp/t129'
const media = `${T}/church/Hội Thánh Ân Điển/Ảnh & Video`
const sleep = ms => new Promise(r => setTimeout(r, ms))
export async function run({ app, win, box, pick, say, EV, name }) {
  const answer = async (res) => {
    await app.evaluate(({ dialog }, r) => { globalThis.__calls = globalThis.__calls ?? []; dialog.showOpenDialog = async (...a) => { globalThis.__calls.push(JSON.stringify(a[a.length - 1])); return r } }, res)
  }
  const calls = () => app.evaluate(() => globalThis.__calls)
  const alertText = async () => (await win.getByRole('alert').allInnerTexts()).join(' | ')
  const step = async (label, res, shot) => {
    await answer(res); await pick.click(); await sleep(700)
    say(`[${label}] box=${JSON.stringify(await box.inputValue())} alert=${JSON.stringify(await alertText())}`)
    if (shot) await win.screenshot({ path: `${EV}/${shot}` })
  }
  await step('inside file', { canceled: false, filePaths: [`${media}\\trong-thu-muc.png`] }, '03-pick-inside.png')
  say('dialog options given: ' + (await calls()).at(-1))
  await step('subfolder file (accented)', { canceled: false, filePaths: [`${media}\\Người\\Nguyễn Văn An.jpg`] }, '04-pick-subfolder.png')
  await step('cancel', { canceled: true, filePaths: [] }, '05-cancel-keeps-box.png')
  await step('outside file', { canceled: false, filePaths: [`${T}/outside/ngoài.png`.replaceAll('/', '\\')] }, '06-pick-outside-refused.png')
  await step('NFD-named file', { canceled: false, filePaths: [`${media}\\` + 'Bé Ngô NFD.png'.normalize('NFD')] })
  const b = await box.inputValue(); say('  NFD pick -> box is NFC? ' + (b === b.normalize('NFC')) + ' hex=' + Buffer.from(b).toString('hex'))
  await step('non-image name past filter (txt)', { canceled: false, filePaths: [`${media}\\ghi chú.txt`] }, '07-pick-txt-no-message.png')
  // typing by hand, including the Reviewer's traversal case
  await win.getByRole('button', { name: 'Chọn ảnh…' }).scrollIntoViewIfNeeded()
  await box.fill('..\\..\\x.jpg'); say('typed ..\\..\\x.jpg, alert=' + JSON.stringify(await alertText()))
  await win.screenshot({ path: `${EV}/08-typed-traversal-path.png` })
  await box.fill('Người/Trần Thị Bé.PNG'); say('typed Người/Trần Thị Bé.PNG')
  await win.getByRole('button', { name: 'Lưu', exact: true }).first().click(); await sleep(1000)
  await win.screenshot({ path: `${EV}/09-after-save.png` })
  const file = readdirSync(`${T}/church/Hội Thánh Ân Điển/Vault/Người`).find(f => f.normalize('NFC') === name.normalize('NFC') + '.md') ?? name + '.md'
  const txt = readFileSync(`${T}/church/Hội Thánh Ân Điển/Vault/Người/${file}`, 'utf8')
  say('saved note anh line: ' + (txt.split('\n').find(l => l.startsWith('anh')) ?? '(none)'))
  // reopen Sửa in same session
  await win.getByRole('button', { name: 'Sửa' }).first().click(); await sleep(500)
  say('reopen Sửa: box=' + JSON.stringify(await win.getByLabel('Ảnh (tệp trong thư mục ảnh)').inputValue()))
  await win.screenshot({ path: `${EV}/10-reopen-after-save.png` })
  // save the traversal path as typed and show the file line
  await win.getByLabel('Ảnh (tệp trong thư mục ảnh)').fill('..\\..\\x.jpg')
  await win.getByRole('button', { name: 'Lưu', exact: true }).first().click(); await sleep(1000)
  say('after saving ..\\..\\x.jpg: ' + (readFileSync(`${T}/church/Hội Thánh Ân Điển/Vault/Người/${file}`, 'utf8').split('\n').find(l => l.startsWith('anh')) ?? '(none)'))
  say('alert after traversal save: ' + JSON.stringify(await alertText()))
  await win.screenshot({ path: `${EV}/11-after-traversal-save.png` })
}
