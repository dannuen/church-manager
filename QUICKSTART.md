# QUICKSTART

<!-- Idea adapted from github/spec-kit's quickstart (MIT, copyright GitHub, Inc.). Written by the Coder with PLAN.md, kept current by every Coder Task. The Tester follows it step by step; the user can use it as "how to use this app". -->

You need Node 26 on the PC. Open PowerShell in `F:\Church Manager App\`.

## Start the app

1. The first time only: `npm install` (it also downloads the Electron window program, about 100 MB)
2. `npm start`
3. A window titled Church Manager opens. There is no web address: it is a desktop window.

Developers can use `npm run dev` instead (it reloads the window when the code changes).

## Stop the app

- Close the window, or press `Ctrl+C` in PowerShell.

## Make a fake church (for trying and testing)

Never try the app on your real church folders. Use a fake church in a temp folder outside OneDrive:

1. `npx tsx scripts/fake-church.ts "$env:TEMP\cm-fake"`
   (add `--people 100` for a smaller church; the default is 1,000 people)
2. This makes `$env:TEMP\cm-fake\Hội Thánh <tên>\` with a notes folder and `Ảnh & Video\` inside, and lists it in `$env:TEMP\cm-fake\_app\churches.json`, so `$env:TEMP\cm-fake` works as the Hub folder.
3. A folder path with `OneDrive` in it is refused with a message.

## Try each feature

The steps below are from plan 1 (the foundation). This Goal (plan 3) adds the People page, a page for each person, private notes and the Lists page; each build Task adds its steps here when it is built.

### Plan 3: Move between pages with the rail
1. Open a church. Click `Người` in the rail on the left.
- You should see: the dashboard goes away and a page titled `Người` shows, with `Người` marked in the rail. The People list itself comes in a later step.
2. Press `Alt+←` (or click `Quay lại`).
- You should see: the dashboard again, as you left it (an unsaved `Sửa bố cục` edit is still there).
3. Click a rail item that has no page yet, for example `Tài chính`.
- You should see: `Chưa có trang này.` and a `Về trang chủ` button that takes you back to the dashboard.
4. Press Tab from the top of the window.
- You should see: each rail item gets a visible outline in turn; Enter opens it.

### Plan 3: Edit the lists (Danh sách)
A new church (and the fake church) starts with 4 list files in its `Danh sách\` folder: `Trạng thái`, `Chức vụ`, `Vai trò gia đình`, `Loại thăm`. In the fake church every person has a status (most are `Tín hữu`).
1. Open a church. Click `Danh sách` in the rail.
- You should see: four sections, `Trạng thái` (in its 4 groups `Ngoài`, `Đang đến`, `Trong`, `Đã kết thúc`), `Chức vụ`, `Vai trò gia đình` and `Loại thăm`. Each name has `Đổi tên` and `Ẩn` buttons; statuses also have `Lên` and `Xuống` (they move only inside their group).
2. Next to `Tín hữu` click `Đổi tên`, type `Tín hữu chính thức`, press Enter (or click `Lưu`). On a 1,000-person church this takes a few seconds (`Đang lưu…`).
- You should see: the new name in the list. Every person file that had `Tín hữu` now has `Tín hữu chính thức`; person files without it are not touched. The change log `_log\YYYY-MM.md` has exactly one new line `Đổi tên trạng thái Tín hữu → Tín hữu chính thức`. The `Người` tile number does not change.
3. Try to rename `Khách` to a name that is already in the list, for example `Thân hữu`.
- You should see: a yellow box `Đã có “Thân hữu” trong danh sách trạng thái. Hãy chọn tên khác.` Nothing is saved. Click `Huỷ` (or press Escape) to stop.
4. In `Chức vụ`, type `Chấp sự` in the box under the list and press Enter (or click `Thêm`). Then click `Ẩn` next to `Mục sư`.
- You should see: `Chấp sự` added; `Mục sư` marked `đang ẩn` with a `Hiện` button. A hidden name stays on old records but is not offered when you pick one. Each change is one line in the change log.
5. Look at `Khách` (the only status in `Đang đến`).
- You should see: its `Ẩn` button cannot be clicked, because a group always keeps at least one visible status.
6. Press Tab through the page.
- You should see: every button and box gets a visible outline in turn.

### Plan 1, US1: Open a church on the dashboard
1. Start the app.
2. Click `Chọn thư mục Hub` and pick `$env:TEMP\cm-fake`.
3. Click the fake church in the list.
- You should see: the church name in the band at the top, a grid of 3 × 2 cells, and the `Người` tile showing `1000`.

The next time you start the app, the last church opens straight away.

To go back to the start screen (to open another church or make a new one), click `Đổi Hội Thánh` at the top right of the dashboard (or Tab to it and press Enter).
- You should see: the start screen with the church list. Nothing is deleted or changed: the church folder and the Hub list stay as they are, and you can open the same church again. If you are in `Sửa bố cục` with a change not yet saved with `Xong`, the app first asks `Bỏ thay đổi bố cục?`: `Ở lại` (or Escape) keeps your edit, `Bỏ và rời đi` drops it and goes to the start screen. With no unsaved change it leaves at once. If you press `Xong` (or undo back) while the question is open, the question closes by itself.

To make a new church instead:
1. On the start screen (click `Đổi Hội Thánh` first if a church is open) pick a Hub folder first (`Chọn thư mục Hub`).
2. Type a name in `Tên Hội Thánh mới` (for example `Thử Nghiệm`), click `Tạo Hội Thánh mới`, and pick a folder outside OneDrive.
- You should see: a new folder `Hội Thánh Thử Nghiệm\` with a notes folder and `Ảnh & Video\` inside, and the new church opens with `Người` showing `0`. A double click still makes only one church.
- If something goes wrong (a folder in OneDrive, a name that is already there, a broken Hub list), a plain sentence in a yellow box says what to do; some offer `Thử lại`.

### Plan 1, US2: Arrange the dashboard
1. Open a church and click `Sửa bố cục`.
2. Move a tile with ◀ ▶ ▲ ▼, change its size with `1×1 2×1 3×1 1×2 2×2 3×2`, remove it with ✕, add one with `Thêm ô`.
3. Try `Hoàn tác` (undo) and `Mặc định` (back to the default), then click `Xong`.
4. Close the app and start it again.
- You should see: a size that would cover another tile cannot be clicked; after the restart the layout is the same as when you clicked `Xong`.

### Plan 1, US3: Files stay safe and git-friendly
1. With the fake church open, open `Hội Thánh <tên>\`, then its notes folder, then `Người\`; copy any file there and give the copy a new name.
- You should see: the `Người` tile goes from `1000` to `1001` within 2 seconds, and the change log `_log\YYYY-MM.md` in the same notes folder has a new line `Sửa ngoài ứng dụng: [[<tên>]]`.
2. Run `git init`, `git add -A`, `git commit -m start` inside the notes folder, then open and close the app and run `git status`.
- You should see: nothing changed.
3. In the `Người\` folder, make a copy of a person file and break the top of the copy in Notepad (for example change `ho_ten: ...` to `ho_ten: [...`), then save.
- You should see: under the number on the `Người` tile, a yellow line `1 ghi chú đang bị lỗi, ứng dụng không ghi vào chúng`. Click it (or Tab to it and press Enter) to see the note's name. The app does not change that file. Fix the file and the line goes away.

## Run the tests

- `npm test` (all unit tests), `npm run build; npm run e2e` (the click-through test).

## Where your data is kept

- The church folder `Hội Thánh <tên>\` (its notes folder and `Ảnh & Video\`). Back it up by copying the whole folder, or with git in the notes folder.
- The Hub folder you picked: the church list and your own dashboard layouts (`_app\`), and private notes (`private\`). Back it up by copying it.
- App settings (which Hub, last church): `%APPDATA%\<app name>\settings.json`. Nothing to back up; the app makes it again.
