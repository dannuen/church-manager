// The bridge: the screens reach the main process only through window.church.
import { contextBridge, ipcRenderer } from 'electron'
import type { ChurchApi, VaultDiff } from '../shared/api'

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
  count: call('count') as ChurchApi['count'],
  onVaultChange(cb) {
    const listener = (_e: unknown, diff: VaultDiff) => cb(diff)
    ipcRenderer.on('church:vault-change', listener)
    return () => { ipcRenderer.removeListener('church:vault-change', listener) }
  }
}

contextBridge.exposeInMainWorld('church', api)
