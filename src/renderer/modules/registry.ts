// The dashboard modules. Plan 1 has one live tile (people); the others show their title only.
import type { Component } from 'svelte'
import PeopleTile from './PeopleTile.svelte'
import Placeholder from './Placeholder.svelte'

export type Module = { id: string; title: string; icon: string; tile: Component<{ title: string; w?: number; h?: number }> }

export const modules: Module[] = []

export function registerModule(m: Module): void {
  modules.push(m)
}

export const moduleById = (id: string): Module => modules.find(m => m.id === id) ?? { id, title: id, icon: '·', tile: Placeholder }

registerModule({ id: 'people', title: 'Người', icon: 'N', tile: PeopleTile })
registerModule({ id: 'care-week', title: 'Thăm tuần này', icon: 'T', tile: Placeholder })
registerModule({ id: 'roster-week', title: 'Tuần này', icon: 'L', tile: Placeholder })
registerModule({ id: 'money', title: 'Tài chính', icon: '₫', tile: Placeholder })
