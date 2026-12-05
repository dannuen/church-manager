// Chọn ảnh… (docs/plans/plan-4.md decision 12): the path of a picked photo, from the church photo folder. Reads the path only; never touches the file.
import { relative, isAbsolute, extname, sep } from 'node:path'
import type { OpenDialogOptions } from 'electron'

const EXT = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'heic']

type Show = (o: OpenDialogOptions) => Promise<{ canceled: boolean; filePaths: string[] }>

export async function pickPhoto(mediaDir: string, show: Show): Promise<string | null> {
  const r = await show({ title: 'Chọn ảnh', defaultPath: mediaDir, properties: ['openFile'], filters: [{ name: 'Ảnh', extensions: EXT }] })
  const file = r.canceled ? undefined : r.filePaths[0]
  // A name typed past the filter (not an image) fills in nothing, like cancel.
  if (!file || !EXT.includes(extname(file).slice(1).toLowerCase())) return null
  const rel = relative(mediaDir.normalize('NFC'), file.normalize('NFC'))
  if (!rel || rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) throw new Error('photo_outside')
  return rel.split(sep).join('/')
}
