// The bridge between the screens and the main process, exposed as window.church (types only).
import type { Layout } from '../core/layout'
import type { Settings, HubChurch } from '../main/settings'
import type { ChurchInfo } from '../main/package'
import type { VaultDiff } from '../main/watch'
import type { NoteRec } from '../core/records'
import type { DocFile } from '../main/files'
import type { Photo, PhotoEvent } from '../main/photos'

export type { Layout, Settings, HubChurch, ChurchInfo, VaultDiff, NoteRec, DocFile, Photo, PhotoEvent }

/** `mtimeMs`: of the copy the screen holds (`NoteRec.mtimeMs`), null when it saw no file. A newer file is refused with note_changed. */
export type NoteItem = { rel: string; data: Record<string, unknown>; body: string; mtimeMs: number | null }

export interface ChurchApi {
  /** `homeHub`: the Hub used when none was picked; churches made there need no folder dialog. */
  settings(): Promise<Settings & { homeHub: string }>
  pickHub(): Promise<string | null>
  listChurches(): Promise<HubChurch[]>
  /** In `homeHub` (or with no Hub yet) it asks nothing. Else it asks for the parent folder; null when the pastor closes that dialog. */
  createChurch(name: string): Promise<HubChurch | null>
  openChurch(id: string): Promise<{ info: ChurchInfo }>
  /** The Hub layout, else Vault/_app/layout.json, else DEFAULT_LAYOUT. A broken file is skipped. */
  layout(): Promise<Layout>
  /** Saves to the Hub. */
  saveLayout(l: Layout): Promise<void>
  /** The church's default (Vault/_app/layout.json, else DEFAULT_LAYOUT). Saves nothing. */
  resetLayout(): Promise<Layout>
  /** The open church's settings from the Hub (`_app/settings/<id>.json`). `movedTo`: the file name a broken file was moved to, else null. */
  churchSettings(): Promise<{ values: Record<string, unknown>; movedTo: string | null }>
  /** Merges `patch` over the top-level keys and saves to the Hub; other keys stay. */
  saveChurchSettings(patch: Record<string, unknown>): Promise<void>
  /** Number of notes (.md) in a vault folder, and the names of the broken or unreadable ones (never written). */
  count(folder: string): Promise<{ n: number; broken: string[] }>
  onVaultChange(cb: (diff: VaultDiff) => void): () => void
  /** The .md notes under a vault folder, sorted by name the Vietnamese way. */
  notes(folder: string): Promise<NoteRec[]>
  /** Writes one note (keeps key order and unknown keys) with one log line. Error bad_path outside the notes; note_changed when the file is not the copy with `mtimeMs` (null: no file). */
  saveNote(rel: string, data: Record<string, unknown>, body: string, logText: string, mtimeMs: number | null): Promise<'written' | 'unchanged'>
  /** A new note. Error `exists` when the file is there; nothing changes then. */
  createNote(rel: string, data: Record<string, unknown>, body: string, logText: string): Promise<void>
  /** Many notes, one log line; returns how many were written. Checks every target (and its `mtimeMs`) before writing any, and again before each write. */
  saveMany(items: NoteItem[], logText: string): Promise<number>
  /** Renames a note; every [[link]] and its private note follow. Returns the notes whose links changed. */
  renameNote(oldRel: string, newRel: string): Promise<string[]>
  backlinks(name: string): Promise<string[]>
  /** The pastor's private text for a note, from the Hub; '' when there is none. */
  readPrivate(rel: string): Promise<string>
  /** `before`: the text readPrivate gave ('' for none); note_changed when the file was changed outside since. */
  savePrivate(rel: string, text: string, before: string): Promise<void>
  /** The open church's media folder; null when church.json `media` points outside the church folder (plan 8 decision 3). */
  mediaDir(): Promise<string | null>
  /** Chọn ảnh…: the picked photo's path from the media folder (`/`, NFC); null on cancel; photo_outside when outside it;
   *  media_outside (before any dialog) when the media folder is outside the church folder. */
  pickPhoto(): Promise<string | null>
  /** Every file under `folder` (`Tài liệu` or a folder in it); bad_path for any other folder (plan 8, Bridge and pages). */
  files(folder: string): Promise<DocFile[]>
  /** A church-file://cache address of the file's thumbnail (made once in the Hub), or null: show the type instead. */
  thumb(rel: string): Promise<string | null>
  /** Opens a file under Tài liệu in its usual program; open_refused for types that would run (.exe, .bat…). */
  openFile(rel: string): Promise<void>
  /** Thêm tệp…: the Windows file dialog (several files); only the paths it returned, [] on cancel. */
  pickDocuments(): Promise<string[]>
  /** Copies dropped or picked files into Tài liệu/<group>/ ('' = Tài liệu/); a taken name becomes `tên (2)`; drop_folder for a folder. Returns the new rels. */
  copyIn(paths: string[], group: string): Promise<string[]>
  /** Xoá: one ordinary file to the Windows Recycle Bin, one log line; bb_protected for a biên bản file; trash_failed. */
  trashDocument(rel: string): Promise<void>
  /** Thêm biên bản: the Windows photo dialog (several images); [] on cancel. Only these paths may go to makeBienBan. */
  pickPhotos(): Promise<string[]>
  /** The photos joined into `Tài liệu/Biên bản/<month> Biên bản họp BCS.pdf` (one A4 page each) and the empty note when there is none;
   *  one log line. bad_month, no_photo, bad_photo, exists (the month's PDF is there; nothing written). */
  makeBienBan(month: string, photos: string[]): Promise<void>
  /** Xoá biên bản: only when `confirm` is the month typed exactly (bad_month otherwise); the PDF and the note that exist go to the
   *  Windows Recycle Bin, one log line `Xoá biên bản <YYYY-MM>`; not_found when neither is there; trash_failed;
   *  trash_half when the PDF went and the note did not (log line `Xoá bản PDF biên bản <YYYY-MM>`). */
  trashBienBan(month: string, confirm: string): Promise<void>
  /** Opens an http(s) link in the pastor's own browser (plan 9 decision 5); bad_link for anything else. */
  openWeb(url: string): Promise<void>
  /** The album list from memory or the Hub cache at once (null before the first scan); the first call for this church in
   *  this session also starts a check scan (plan 9 decision 9). media_outside when the media folder is not allowed. */
  photos(): Promise<{ list: Photo[] | null; scanning: boolean; failed: boolean }>
  /** Quét lại: starts a scan unless one is running. */
  rescanPhotos(): Promise<void>
  /** Scan progress (`n` files looked at), a new list, or a failed scan (`PHOTO_SCAN`; the old list stays). Channel church:photos. */
  onPhotos(cb: (e: PhotoEvent) => void): () => void
  /** A church-file://cache address of a small preview (made once in the Hub), or null: the tile shows Không mở được (images) or a video sign. */
  photoThumb(rel: string): Promise<string | null>
  /** The address the viewer shows: church-file://media/<rel> for an image or a video; photo_unreadable for a .heic (until plan 9 Task F). */
  photoView(rel: string): Promise<string>
  /** Xoá ảnh (plan 9 decision 15): to the Windows Recycle Bin, one log line per file; `no_recycle` when the drive has none. */
  trashPhotos(rels: string[]): Promise<{ done: string[]; failed: { rel: string; code: string }[] }>
  /** Xếp vào album (plan 9 decision 16): the files into the top folder `album` of Ảnh & Video (made when new), never over a
   *  file (`skipped`), one log line per moved file. bad_album when the name is refused (nothing made). */
  /** Lịch phục vụ (plan 10a "Main and bridge"): only the app's own files in `Roster/Lịch phục vụ/` (with its `loai`), else
   *  bad_path. `move`: the files to the Windows Recycle Bin (Xoá lịch năm); `copy`: a dated copy of each to the Recycle Bin,
   *  the files stay (before a setup change). One log line `logText`. no_recycle (the drive has none), trash_failed. */
  trashRoster(rels: string[], mode: 'move' | 'copy', logText: string): Promise<void>
  movePhotos(rels: string[], album: string): Promise<{ moved: { from: string; to: string }[]; skipped: string[]; failed: { rel: string; code: string }[] }>
  /** The path of a dropped file (preload only, not an IPC call). */
  pathForFile(f: File): string
}

declare global {
  interface Window { church: ChurchApi }
}
