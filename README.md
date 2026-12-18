# Church Manager

App trên máy tính để quản lý một Hội Thánh: tín hữu, gia đình, Chi phái, ban ngành, Ban Chấp sự, thăm viếng, tài chính, tài liệu, biên bản, lịch sử và ảnh của Hội Thánh, tất cả trong một cửa sổ.

- Chạy trên Windows và Mac. Không cần mạng, không cần tài khoản.
- Dữ liệu nằm trong một thư mục trên máy anh chị, dưới dạng các ghi chú chữ (`.md`), mở được bằng Obsidian hay bất kỳ trình soạn văn bản nào. App không gửi dữ liệu đi đâu.
- Xoá gì cũng hỏi trước; tệp bị xoá vào Thùng rác, lấy lại được.

> Mọi ảnh dưới đây chụp từ một Hội Thánh mẫu ("Bình An"). Tên người, số tiền và ảnh đều là giả.

## Cài đặt

- Windows: tải tệp `Church-Manager-Setup-<phiên bản>.exe`, nhấp đúp. Xem [hướng dẫn cài trên Windows](docs/huong-dan-cai-dat-windows.md).
- Mac: tải tệp `Church-Manager-Mac-<phiên bản>.dmg`. Xem [hướng dẫn cài trên Mac](docs/huong-dan-cai-dat-mac.md). Bản 0.2.0 chưa có bộ cài Mac; trên Mac tạm dùng bản 0.1.1.

Lần mở đầu tiên, app chỉ hỏi tên Hội Thánh. Dữ liệu nằm trong thư mục `Church Manager` trong thư mục người dùng. App không tự sao lưu: hãy thường xuyên chép thư mục này sang USB hoặc ổ cứng khác.

Những gì mới trong từng bản: xem [CHANGELOG.md](CHANGELOG.md).

## Trang chủ

Mở app là thấy ngay tình hình Hội Thánh: số người, sinh nhật tuần này, những người cần thăm trong tuần, thu chi từng tháng và Ban Chấp sự. Bấm `Sửa bố cục` để sắp xếp lại các ô. Thanh bên trái dẫn tới mọi mục.

![Trang chủ](docs/screenshots/trang-chu.png)

## Người

Danh sách mọi người trong Hội Thánh. Tìm theo tên hoặc số điện thoại, không cần gõ dấu. Lọc theo trạng thái (`Trong`, `Ngoài`, `Đang đến`, `Đã kết thúc`) và theo Chi phái.

![Danh sách người](docs/screenshots/tin-huu.png)

Mỗi người có một trang riêng: tuổi, lớp, gia đình, ban ngành, công việc, các mốc (`Thêm mốc`), các lần thăm và ghi chú riêng. App gợi ý ban hợp tuổi khi người đó chưa vào ban nào.

![Trang một người](docs/screenshots/mot-nguoi.png)

## Gia đình và Chi phái

Mỗi gia đình có thành viên, vai trò trong nhà, địa chỉ và Chi phái. Có thể thêm thành viên, đổi Chi phái, đánh dấu cần thăm.

![Trang một gia đình](docs/screenshots/gia-dinh.png)

Trang Chi phái cho thấy Trưởng Chi phái, các trưởng trước, và các gia đình trong Chi phái. `Thêm gia đình` chọn nhiều gia đình một lần; `Bỏ khỏi Chi phái` không xoá lịch sử cũ.

![Trang một Chi phái](docs/screenshots/chi-phai.png)

## Ban ngành

Ban theo tuổi, ban theo giới tính và ban theo công việc. Trang mỗi ban gợi ý những người hợp tuổi (hoặc hợp giới tính) mà chưa vào ban, với `Thêm` cho từng người hoặc `Thêm tất cả`.

![Trang một ban ngành](docs/screenshots/ban-nganh.png)

## Ban Chấp sự

Nhiệm kỳ hiện tại với từng vị trí, nhắc khi nhiệm kỳ sắp hết. `Nhiệm kỳ mới` để bầu nhiệm kỳ sau; `Các đời Chấp sự` để xem lại mọi nhiệm kỳ trước.

![Ban Chấp sự](docs/screenshots/ban-chap-su.png)

## Thăm viếng

Danh sách những người và gia đình cần thăm, lý do và từ ngày nào. `Ghi lần thăm` để ghi lại ngày, cách thăm và ai đi cùng. Trong `Cài đặt`, chọn số lần thăm mỗi tuần, tính theo người hay theo gia đình; ô "Thăm tuần này" trên Trang chủ đưa ra những người nên thăm trong tuần.

![Thăm viếng](docs/screenshots/tham-vieng.png)

## Tài chính

Nhập thu chi từng tháng cho quỹ chính và các quỹ riêng (ví dụ quỹ Lễ Cảm Tạ). App tính đầu kỳ, tổng thu, tổng chi, còn lại, cuối kỳ và vẽ biểu đồ từng tháng với đường trung bình. Quỹ riêng xong việc thì `Gộp quỹ` vào quỹ chính.

![Tài chính](docs/screenshots/tai-chinh.png)

`Báo cáo năm` gom cả năm vào một trang: tổng kết, biểu đồ và bảng từng tháng. `Lưu báo cáo` để lưu thành tệp.

![Báo cáo năm](docs/screenshots/bao-cao-nam.png)

## Tài liệu và Biên bản

Mọi giấy tờ của Hội Thánh ở một chỗ, dạng thẻ có hình nhỏ hoặc dạng bảng. Tìm theo tên, lọc theo nhóm, nhấp đúp để mở bằng chương trình quen thuộc. Kéo tệp vào trang hoặc bấm `Thêm tệp…` để chép vào.

![Tài liệu](docs/screenshots/tai-lieu.png)

Biên bản họp Ban Chấp sự: chọn ảnh chụp các trang giấy, app ghép thành một tệp PDF. Mỗi tháng hiện bản chụp bên trái, tóm tắt, quyết định và việc cần làm bên phải. `Quyết định lớn` liệt kê mọi quyết định của mọi tháng.

![Biên bản](docs/screenshots/bien-ban.png)

## Lịch sử Hội Thánh

Bài lịch sử của Hội Thánh, có video ở đầu trang, ảnh, bảng các mốc chính. `Sửa` mở ô viết với bản xem trước ngay bên cạnh. `Viết bản mới` tạo bản cho năm mới; các bản cũ được giữ lại để đọc, không bao giờ bị ghi đè.

![Lịch sử Hội Thánh](docs/screenshots/lich-su.png)

## Ảnh & Video

Ảnh và video của Hội Thánh xếp theo năm, rồi theo album. Ảnh chụp từ iPhone (`.heic`) cũng hiện được.

![Ảnh & Video](docs/screenshots/anh-video.png)

Bấm một ảnh để xem lớn, chuyển ảnh bằng phím mũi tên; video phát ngay trong app. `Chọn` để chọn nhiều ảnh rồi xoá hoặc `Xếp vào album`. Xem ảnh không bao giờ làm đổi ảnh gốc.

![Một album](docs/screenshots/album.png)

## Danh sách

Các danh sách dùng chung trong app: trạng thái, chức vụ, vai trò gia đình, lý do thăm… Thêm tên mới, đổi tên (mọi hồ sơ đang dùng tên cũ được sửa theo) hoặc ẩn tên không dùng nữa.

![Danh sách](docs/screenshots/danh-sach.png)

## Dành cho người lập trình

A Windows desktop app (Electron + TypeScript + Svelte 5, built with electron-vite) that opens one church folder and shows it on a dashboard. It opens no network port.

You need Node 26.

- First time: `npm install`
- Start the app: `npm start`
- Windows installer to send to someone: `npm run dist:win` makes `dist/Church-Manager-Setup-<version>.exe` (one click, no admin rights, not signed). Send `docs/huong-dan-cai-dat-windows.md` with it. Raise `version` in `package.json` before each new one.
- Mac installer: `npm run dist:mac`, only on a Mac (one `.dmg` for Apple and Intel chips, not signed by Apple; guide: `docs/huong-dan-cai-dat-mac.md`).
- Publish both: push a tag `v<version>`. `.github/workflows/release.yml` builds both on GitHub, tries each one (`npm run dist:try -- <program file>`) and makes a GitHub pre-release. Run the workflow by hand to build without publishing.
- Tests: `npm test` (unit), `npm run build; npm run e2e` (click-through of the real window, `tests/e2e/*.spec.ts`: smoke, nav, lists, people, person, families, chiphai, ministries, bcs, care, settings, money, money-tile, money-report, fullscreen and more; fake church in a temp folder)
- Whole check: `npm run check:full` (typecheck, unit tests, the `.md` control-character check, build, every e2e spec). It takes about 10 minutes, so it is also split into parts under 3 minutes each: `npm run check:part1` (check and build), then `check:part2` to `check:part21` (the e2e tests in twenty shards, using the build from part 1). All green is a green full check. When a part nears 3 minutes, add a shard.
- E2e windows stay off the screen and never take the focus. To watch a run in PowerShell: `$env:CM_E2E_OFFSCREEN='0'; npm run e2e`.
- E2e screenshots go to `test-results/` (git-ignored), never to `evidence/`. Screenshots never go into git: `.gitignore` ignores every picture except the listed app and design files, and the pre-commit hook stops a forced add.
- Developer mode with live reload: `npm run dev` (its reload server listens on `127.0.0.1` only)

See `QUICKSTART.md` for how to use it, and `PLAN.md` for the design.

- README pictures: after `npm run build`, `npx tsx scripts/readme-shots.ts` takes them again on a fake church in a temp folder and writes `docs/screenshots/*.png` (the only pictures `.gitignore` lets into git).
