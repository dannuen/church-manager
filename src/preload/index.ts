// The bridge: the screens reach the main process only through window.church.
import { contextBridge, ipcRenderer, webUtils } from 'electron'
import type { ChurchApi, VaultDiff, PhotoEvent } from '../shared/api'

const call = (name: string) => (...args: unknown[]) => ipcRenderer.invoke(`church:${name}`, ...args)

const api: ChurchApi = {
  settings: call('settings') as ChurchApi['settings'],
  pickHub: call('pickHub') as ChurchApi['pickHub'],
  listChurches: call('listChurches') as ChurchApi['listChurches'],
  createChurch: call('createChurch') as ChurchApi['createChurch'],
  openChurch: call('openChurch') as ChurchApi['openChurch'],
  layout: call('layout') as ChurchApi['layout'],
  saveLayout: call('saveLayout') as ChurchApi['saveLayout'],
  resetLayout: call('resetLayout') as ChurchApi['resetLayout'],
  churchSettings: call('churchSettings') as ChurchApi['churchSettings'],
  saveChurchSettings: call('saveChurchSettings') as ChurchApi['saveChurchSettings'],
  count: call('count') as ChurchApi['count'],
  notes: call('notes') as ChurchApi['notes'],
  saveNote: call('saveNote') as ChurchApi['saveNote'],
  createNote: call('createNote') as ChurchApi['createNote'],
  saveMany: call('saveMany') as ChurchApi['saveMany'],
  renameNote: call('renameNote') as ChurchApi['renameNote'],
  backlinks: call('backlinks') as ChurchApi['backlinks'],
  readPrivate: call('readPrivate') as ChurchApi['readPrivate'],
  savePrivate: call('savePrivate') as ChurchApi['savePrivate'],
  mediaDir: call('mediaDir') as ChurchApi['mediaDir'],
  pickPhoto: call('pickPhoto') as ChurchApi['pickPhoto'],
  files: call('files') as ChurchApi['files'],
  thumb: call('thumb') as ChurchApi['thumb'],
  openFile: call('openFile') as ChurchApi['openFile'],
  pickDocuments: call('pickDocuments') as ChurchApi['pickDocuments'],
  copyIn: call('copyIn') as ChurchApi['copyIn'],
  trashDocument: call('trashDocument') as ChurchApi['trashDocument'],
  pickPhotos: call('pickPhotos') as ChurchApi['pickPhotos'],
  makeBienBan: call('makeBienBan') as ChurchApi['makeBienBan'],
  trashBienBan: call('trashBienBan') as ChurchApi['trashBienBan'],
  openWeb: call('openWeb') as ChurchApi['openWeb'],
  photos: call('photos') as ChurchApi['photos'],
  rescanPhotos: call('rescanPhotos') as ChurchApi['rescanPhotos'],
  photoThumb: call('photoThumb') as ChurchApi['photoThumb'],
  photoView: call('photoView') as ChurchApi['photoView'],
  trashPhotos: call('trashPhotos') as ChurchApi['trashPhotos'],
  movePhotos: call('movePhotos') as ChurchApi['movePhotos'],
  trashRoster: call('trashRoster') as ChurchApi['trashRoster'],
  // Not an IPC call: the path of a dropped file is only known here (docs/plans/plan-8.md, Bridge and pages).
  pathForFile: (f: File) => webUtils.getPathForFile(f),
  onVaultChange(cb) {
    const listener = (_e: unknown, diff: VaultDiff) => cb(diff)
    ipcRenderer.on('church:vault-change', listener)
    return () => { ipcRenderer.removeListener('church:vault-change', listener) }
  },
  onPhotos(cb) {
    const listener = (_e: unknown, ev: PhotoEvent) => cb(ev)
    ipcRenderer.on('church:photos', listener)
    return () => { ipcRenderer.removeListener('church:photos', listener) }
  }
}

contextBridge.exposeInMainWorld('church', api)
