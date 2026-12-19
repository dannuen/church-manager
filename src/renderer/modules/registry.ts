// The dashboard modules. Plan 1 has one live tile (people); the others show their title only.
import type { Component } from 'svelte'
import PeopleTile from './PeopleTile.svelte'
import Placeholder from './Placeholder.svelte'
import CareWeekTile from './CareWeekTile.svelte'
import ListsPage from '../pages/ListsPage.svelte'
import PeoplePage from '../pages/PeoplePage.svelte'
import PersonPage from '../pages/PersonPage.svelte'
import FamiliesPage from '../pages/FamiliesPage.svelte'
import FamilyPage from '../pages/FamilyPage.svelte'
import ChiPhaiListPage from '../pages/ChiPhaiListPage.svelte'
import ChiPhaiPage from '../pages/ChiPhaiPage.svelte'
import MinistriesPage from '../pages/MinistriesPage.svelte'
import MinistryPage from '../pages/MinistryPage.svelte'
import BcsTile from './BcsTile.svelte'
import BcsPage from '../pages/BcsPage.svelte'
import BcsHistoryPage from '../pages/BcsHistoryPage.svelte'
import CarePage from '../pages/CarePage.svelte'
import SettingsPage from '../pages/SettingsPage.svelte'
import MoneyPage from '../pages/MoneyPage.svelte'
import MoneyReportPage from '../pages/MoneyReportPage.svelte'
import MoneyTile from './MoneyTile.svelte'
import DocumentsPage from '../pages/DocumentsPage.svelte'
import BienBanPage from '../pages/BienBanPage.svelte'
import DecisionsPage from '../pages/DecisionsPage.svelte'
import HistoryPage from '../pages/HistoryPage.svelte'
import PhotosPage from '../pages/PhotosPage.svelte'
import AlbumPage from '../pages/AlbumPage.svelte'
import RosterSetupPage from '../pages/RosterSetupPage.svelte'
import RosterImportPage from '../pages/RosterImportPage.svelte'
import RosterPage from '../pages/RosterPage.svelte'
import RosterWeekTile from './RosterWeekTile.svelte'

export type Module = {
  id: string
  title: string
  icon: string
  tile?: Component<{ title: string; w?: number; h?: number }>
  /** The module's own page, opened from the rail or the tile's Xem tất cả. */
  page?: Component<{ arg?: string }>
  /** The page the tile's Xem tất cả opens when it is not the module's own (plan 6 decision 9). */
  see?: string
  /** Shown in the rail; default true. */
  rail?: boolean
}

export const modules: Module[] = []

export function registerModule(m: Module): void {
  modules.push(m)
}

/** A page with no tile (Danh sách, Cài đặt later). `rail: false` keeps it out of the rail (the person page). */
export function registerPage(id: string, title: string, icon: string, page: Component<{ arg?: string }>, rail = true): void {
  registerModule({ id, title, icon, page, rail })
}

export const moduleById = (id: string): Module => modules.find(m => m.id === id) ?? { id, title: id, icon: '·', tile: Placeholder }

registerModule({ id: 'people', title: 'Người', icon: 'N', tile: PeopleTile, page: PeoplePage })
registerPage('families', 'Gia đình', 'families', FamiliesPage)
registerPage('chiphai-list', 'Chi phái', 'chiphai-list', ChiPhaiListPage)
registerPage('ministries', 'Ban ngành', 'ministries', MinistriesPage)
// Ban Chấp sự: tile and page (arg = a term's note name, optional; plan 5 decision 15).
registerModule({ id: 'bcs', title: 'Ban Chấp sự', icon: 'bcs', tile: BcsTile, page: BcsPage })
// Thăm viếng (plan 6): arg = a person or family note name, optional; it opens the visit form for it (decision 8).
registerPage('care', 'Thăm viếng', 'care', CarePage)
// The live tile keeps its id (saved layouts use it); Xem tất cả opens Thăm viếng, so it is not in the rail (decision 9).
registerModule({ id: 'care-week', title: 'Thăm tuần này', icon: 'care', tile: CareWeekTile, see: 'care', rail: false })
// Lịch phục vụ (plan 10a, GOAL Clarifications: right after Thăm viếng). Arg: none, `<năm>` or `<năm>-Q<1..4>`.
registerPage('roster', 'Lịch phục vụ', 'roster', RosterPage)
// Đặt lịch (plan 10a, T-410): arg = the step (`1`, `2`, `7`); the rail marks Lịch phục vụ.
registerPage('roster-setup', 'Đặt lịch phục vụ', 'roster', RosterSetupPage, false)
// Nhập lịch có sẵn (plan 10a, T-415): a markdown file of Roster/ as a preview, then Nhập; the rail marks Lịch phục vụ.
registerPage('roster-import', 'Nhập lịch phục vụ', 'roster', RosterImportPage, false)
// Tuần này (plan 10a, T-416): the live tile keeps its id (saved layouts use it); Xem tất cả and a click open Lịch phục vụ.
registerModule({ id: 'roster-week', title: 'Tuần này', icon: 'roster-week', tile: RosterWeekTile, see: 'roster', rail: false })
// Tài chính (plan 7 decisions 6, 10): the live tile and the page. Arg: `<năm>` or `<năm>-<MM>` (Nhập ngay).
registerModule({ id: 'money', title: 'Tài chính', icon: 'money', tile: MoneyTile, page: MoneyPage })
// Tài liệu (plan 8): its own rail item, no tile (GOAL Assumptions).
registerPage('documents', 'Tài liệu', 'documents', DocumentsPage)
// Lịch sử Hội Thánh (plan 9 decisions 3, 6): arg none = the newest version; arg = a version's note name, read only.
registerPage('history', 'Lịch sử Hội Thánh', 'history', HistoryPage)
// Ảnh & Video (plan 9 decisions 13, 14): arg = a year (YYYY), default the newest year that has photos.
registerPage('photos', 'Ảnh & Video', 'photos', PhotosPage)
registerPage('lists', 'Danh sách', 'lists', ListsPage)
// Cài đặt (plan 6 decision 6): the open church's settings from the Hub; last in the rail.
registerPage('settings', 'Cài đặt', 'settings', SettingsPage)
// One person; the heading stays Người (the person's name is on the page), the rail marks Người.
registerPage('person', 'Người', 'people', PersonPage, false)
// One family; the rail marks Gia đình.
registerPage('family', 'Gia đình', 'families', FamilyPage, false)
// One Chi phái; the rail marks Chi phái.
registerPage('chiphai', 'Chi phái', 'chiphai-list', ChiPhaiPage, false)
// One ministry; the rail marks Ban ngành.
registerPage('ministry', 'Ban ngành', 'ministries', MinistryPage, false)
// Các đời Chấp sự; the rail marks Ban Chấp sự.
registerPage('bcs-history', 'Các đời Chấp sự', 'bcs', BcsHistoryPage, false)
// Báo cáo năm (plan 7 decision 7): arg = the year; the rail marks Tài chính.
registerPage('money-report', 'Báo cáo năm', 'money', MoneyReportPage, false)
// arg: YYYY-MM; none: the newest month that has a biên bản (plan-8 Bridge and pages).
registerPage('bienban', 'Biên bản', 'documents', BienBanPage, false)
// One album (plan 9 decision 14): arg = an album key; the viewer is a part of this page. The rail marks Ảnh & Video.
registerPage('album', 'Ảnh & Video', 'photos', AlbumPage, false)
// Quyết định lớn (plan-8 decision 16): every decision of every biên bản, oldest first; the rail marks Tài liệu.
registerPage('decisions', 'Quyết định lớn', 'documents', DecisionsPage, false)
