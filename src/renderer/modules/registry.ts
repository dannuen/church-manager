// The dashboard modules. Plan 1 has one live tile (people); the others show their title only.
import type { Component } from 'svelte'
import PeopleTile from './PeopleTile.svelte'
import Placeholder from './Placeholder.svelte'
import ListsPage from '../pages/ListsPage.svelte'
import PeoplePage from '../pages/PeoplePage.svelte'

export type Module = {
  id: string
  title: string
  icon: string
  tile?: Component<{ title: string; w?: number; h?: number }>
  /** The module's own page, opened from the rail or the tile's Xem tất cả. */
  page?: Component<{ arg?: string }>
  /** Shown in the rail; default true. */
  rail?: boolean
}

export const modules: Module[] = []

export function registerModule(m: Module): void {
  modules.push(m)
}

/** A page with no tile (Danh sách, Cài đặt later). */
export function registerPage(id: string, title: string, icon: string, page: Component<{ arg?: string }>): void {
  registerModule({ id, title, icon, page })
}

export const moduleById = (id: string): Module => modules.find(m => m.id === id) ?? { id, title: id, icon: '·', tile: Placeholder }

registerModule({ id: 'people', title: 'Người', icon: 'N', tile: PeopleTile, page: PeoplePage })
registerModule({ id: 'care-week', title: 'Thăm tuần này', icon: 'T', tile: Placeholder })
registerModule({ id: 'roster-week', title: 'Tuần này', icon: 'L', tile: Placeholder })
registerModule({ id: 'money', title: 'Tài chính', icon: '₫', tile: Placeholder })
registerPage('lists', 'Danh sách', 'lists', ListsPage)
