// The bridge between the screens and the main process, exposed as window.church (types only).
import type { Layout } from '../core/layout'
import type { Settings, HubChurch } from '../main/settings'
import type { ChurchInfo } from '../main/package'
import type { VaultDiff } from '../main/watch'

export type { Layout, Settings, HubChurch, ChurchInfo, VaultDiff }

export interface ChurchApi {
  settings(): Promise<Settings>
  pickHub(): Promise<string | null>
  listChurches(): Promise<HubChurch[]>
  /** Asks for the parent folder; null when the pastor closes that dialog. */
  createChurch(name: string): Promise<HubChurch | null>
  openChurch(id: string): Promise<{ info: ChurchInfo }>
  /** The Hub layout, else Vault/_app/layout.json, else DEFAULT_LAYOUT. A broken file is skipped. */
  layout(): Promise<Layout>
  /** Saves to the Hub. */
  saveLayout(l: Layout): Promise<void>
  /** The church's default (Vault/_app/layout.json, else DEFAULT_LAYOUT). Saves nothing. */
  resetLayout(): Promise<Layout>
  /** Number of notes (.md) in a vault folder, and the names of the broken or unreadable ones (never written). */
  count(folder: string): Promise<{ n: number; broken: string[] }>
  onVaultChange(cb: (diff: VaultDiff) => void): () => void
}

declare global {
  interface Window { church: ChurchApi }
}
