// Builds the static mockup pages. The HTML is the same for every direction: only theme.css differs.
// Run: node design/mockups/_src/build.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIRECTIONS = [['nang-som', 'Nắng Sớm'], ['mat-ho', 'Mặt Hồ'], ['anh-nen', 'Ánh Nến'], ['suong-mai', 'Sương Mai'], ['hoang-hon', 'Hoàng Hôn'], ['than-hong', 'Than Hồng']]

// Lucide icons, inlined so the pages also work when opened from disk.
const ic = name => readFileSync(join(root, 'assets/icons', name + '.svg'), 'utf8')
  .replace(/<!--[\s\S]*?-->\s*/, '').replace(/\s+class="[^"]*"/, '').replace(/\s+width="24"\s+height="24"/, '')
  .replace('<svg', '<svg class="ic" aria-hidden="true"').replace(/\s*\n\s*/g, ' ').trim()

const face = (n, cls = '') => `<img class="av ${cls}" src="../assets/faces/f${n}.jpg" alt="">`
const initials = (name, cls = '') => `<span class="av ${cls}" aria-hidden="true">${name.split(' ').slice(-2).map(w => w[0]).join('')}</span>`
const badge = (group, text) => `<span class="badge st-${group}">${text}</span>`

// ---------- Fake church data ----------
const GROUP = { 'Tín hữu': 'in', 'Tân tín hữu': 'in', 'Khách': 'coming', 'Liên hệ': 'out', 'Thân hữu': 'out', 'Nghỉ nhóm': 'ended', 'Chuyển Hội Thánh': 'ended', 'Dứt phép thông công': 'ended', 'Về với Chúa': 'ended' }
const PEOPLE = [
  ['Nguyễn Thị Mai Anh', 'Giáo viên tiểu học', 34, 'Tín hữu', '0903 214 587', 1],
  ['Trần Văn Hòa', 'Trưởng lão', 61, 'Tín hữu', '0913 482 906', 2],
  ['Lê Thị Thu Hà', 'Hướng dẫn hát', 28, 'Tân tín hữu', '0387 551 204', 3],
  ['Phạm Văn Lộc', 'Ông Tư', 78, 'Tín hữu', '028 3844 1172', 4],
  ['Đỗ Ngọc Bảo Trân', 'Sinh viên', 22, 'Khách', '0796 330 418', 5],
  ['Võ Minh Khôi', 'Thợ điện', 45, 'Thân hữu', '0938 760 125', 6],
  ['Huỳnh Quốc Việt', 'Kế toán', 39, 'Tín hữu', '0909 118 342', 7],
  ['Bùi Văn Thành', 'Ông Sáu', 83, 'Về với Chúa', '', 8],
  ['Đặng Thị Ngọc Lan', 'Buôn bán', 52, 'Tín hữu', '0918 205 773', 0],
  ['Ngô Gia Huy', 'Học sinh, đàn piano', 17, 'Tân tín hữu', '0352 904 661', 0],
  ['Hoàng Thị Kim Yến', 'Thợ may', 47, 'Nghỉ nhóm', '0907 412 058', 0],
  ['Lý Thanh Tùng', 'Phó chủ tịch phường', 36, 'Liên hệ', '028 3930 2251', 0],
  ['Trương Thị Mỹ Duyên', 'Điều dưỡng', 31, 'Chuyển Hội Thánh', '0976 882 310', 0],
  ['Phan Đức Anh', 'Lập trình viên', 26, 'Khách', '0865 127 943', 0],
  ['Dương Thị Hồng Nhung', 'Bà Ba', 68, 'Tín hữu', '0914 660 285', 0],
  ['Mai Xuân Phúc', 'Tài xế', 41, 'Thân hữu', '0933 571 806', 0],
]
// Monthly totals, million dong. December has no numbers yet.
const THU = [72, 68, 81, 77, 90, 84, 79, 88, 93, 86, 86.4]
const CHI = [58, 61, 66, 59, 72, 65, 70, 63, 75, 68, 61.25]
const avg = a => a.reduce((s, v) => s + v, 0) / a.length
const tr = v => v.toFixed(1).replace('.', ',')

// ---------- Frame ----------
const railItem = (href, icon, title, on) => href
  ? `<a class="rail-item" href="${href}" title="${title}" aria-label="${title}"${on ? ' aria-current="page"' : ''}>${ic(icon)}</a>`
  : `<span class="rail-item" title="${title} (chưa có trong bản mẫu)">${ic(icon)}</span>`

const page = ({ title, active, head, actions = '', body }) => name => `<!doctype html>
<html lang="vi" data-mode="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}: ${name}</title>
<script src="../shared/mode.js"></script>
<link rel="stylesheet" href="../shared/fonts.css">
<link rel="stylesheet" href="../shared/base.css">
<link rel="stylesheet" href="theme.css">
</head>
<body>
<div class="bg" aria-hidden="true"><div class="bg-art"></div><div class="bg-wash"></div><div class="bg-grain"></div></div>
<div class="frame">
<nav class="rail" aria-label="Các mục">
${railItem('dashboard.html', 'house', 'Trang chủ', active === 'home')}
${railItem('people.html', 'users', 'Người', active === 'people')}
${railItem('', 'heart-handshake', 'Thăm viếng')}
${railItem('', 'calendar-days', 'Lịch phân công')}
${railItem('', 'wallet', 'Tài chính')}
<span class="rail-gap"></span>
${railItem('parts.html', 'shapes', 'Bộ phận', active === 'parts')}
<button class="rail-item" type="button" onclick="cmToggle()" title="Đổi sáng / tối" aria-label="Đổi sáng / tối"><span class="when-light">${ic('moon')}</span><span class="when-dark">${ic('sun')}</span></button>
${railItem('../index.html', 'layout-grid', 'Về trang ba hướng')}
</nav>
<header class="band">
<div class="band-title">${head}</div>
<div class="band-actions">${actions}</div>
</header>
<main class="body">
${body}
</main>
</div>
</body>
</html>
`

// ---------- Dashboard ----------
const tileHead = (icon, id, title, href = '') => `<header class="tile-head"><span class="ichip">${ic(icon)}</span><h2 class="tile-title" id="${id}">${title}</h2>${href !== null ? `<a class="more" href="${href || '#'}">Xem tất cả${ic('chevron-right')}</a>` : ''}</header>`
const bars = THU.map((t, i) => `<div class="mo"><i class="bar b1" style="height:${t}%"></i><i class="bar b2" style="height:${CHI[i]}%"></i></div>`).join('') + '<div class="mo"></div>'
const months = now => `<ol class="months" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<li${i + 1 === now ? ' class="now"' : ''}>${i + 1}</li>`).join('')}</ol>`

const dashboard = page({
  title: 'Trang chủ', active: 'home',
  head: `<h1 title="Hội Thánh Bình An">Hội Thánh Bình An</h1><p class="sub">Thứ Bảy, 28 tháng 11, 2026</p>`,
  actions: `<button class="btn" type="button">${ic('layout-grid')}Sửa bố cục</button><button class="btn" type="button">${ic('arrow-left-right')}Đổi Hội Thánh</button>`,
  body: `<div class="grid">
<section class="tile glass" style="grid-column:1;grid-row:1" aria-labelledby="t-people">
${tileHead('users', 't-people', 'Người', 'people.html')}
<div class="art people-art" style="--art:var(--cm-art-people)">
<div class="avs">${[1, 2, 3, 4, 5].map(n => face(n)).join('')}<span class="av" aria-hidden="true">+243</span></div>
<span class="achip">${ic('trending-up')}3 người mới trong tháng 11</span>
</div>
<div class="people-row"><p class="bignum num">248</p><p class="bignum-label">người<br>trong danh sách</p></div>
<div class="split" role="img" aria-label="Trong 186, Đang đến 9, Ngoài 41, Đã kết thúc 12"><span class="st-in" style="flex:186"></span><span class="st-coming" style="flex:9"></span><span class="st-out" style="flex:41"></span><span class="st-ended" style="flex:12"></span></div>
<ul class="legend"><li class="mark st-in">Trong <b class="num">186</b></li><li class="mark st-coming">Đang đến <b class="num">9</b></li><li class="mark st-out">Ngoài <b class="num">41</b></li><li class="mark st-ended">Đã kết thúc <b class="num">12</b></li></ul>
</section>

<section class="tile glass" style="grid-column:3;grid-row:1" aria-labelledby="t-care">
${tileHead('heart-handshake', 't-care', 'Thăm tuần này')}
<div class="care">
<ul class="care-list">
<li>${face(4)}<div><p class="nm">Phạm Văn Lộc</p><p class="why ok">${ic('check')}Đã thăm thứ Ba, tại nhà</p></div></li>
<li>${face(3)}<div><p class="nm">Lê Thị Thu Hà</p><p class="why flag">${ic('flag')}Cần thăm: mới sinh con</p></div></li>
<li>${initials('Ngọc Lan')}<div><p class="nm">Gia đình Đặng Thị Ngọc Lan</p><p class="why">${ic('clock')}Chưa thăm 5 tháng</p></div></li>
</ul>
<div class="art care-art" style="--art:var(--cm-art-care)">
<div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="42"/><circle class="prg" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="33.3 100"/></svg><p><b class="num">1/3</b>đã thăm</p></div>
</div>
<button class="btn main" type="button">${ic('notebook-pen')}Ghi lần thăm</button>
</div>
</section>

<section class="tile glass" style="grid-column:1 / span 2;grid-row:2" aria-labelledby="t-money">
${tileHead('wallet', 't-money', 'Tài chính')}
<div class="money">
<div class="money-nums">
<div><p class="cap">Tháng 11, 2026</p>
<dl><div><dt><i class="key k1"></i>Thu</dt><dd class="num">86.400.000 ₫</dd></div><div><dt><i class="key k2"></i>Chi</dt><dd class="num">61.250.000 ₫</dd></div></dl></div>
<div><p class="cap">Còn lại tháng này</p><p class="bal num">+25.150.000 ₫</p></div>
</div>
<figure class="chart art" style="--art:var(--cm-art-money)" role="img" aria-label="Thu và Chi từng tháng năm 2026. Trung bình Thu ${tr(avg(THU))} triệu, trung bình Chi ${tr(avg(CHI))} triệu.">
<figcaption class="chart-legend"><span><i class="key k1"></i>Thu</span><span><i class="key k2"></i>Chi</span><span><i class="key a1"></i>Trung bình Thu ${tr(avg(THU))}</span><span><i class="key a2"></i>Trung bình Chi ${tr(avg(CHI))}</span><span>triệu ₫</span></figcaption>
<div class="plot"><span class="avg a1" style="bottom:${avg(THU)}%"></span><span class="avg a2" style="bottom:${avg(CHI)}%"></span>${bars}</div>
${months(11)}
</figure>
</div>
</section>

<section class="tile glass" style="grid-column:3;grid-row:2" aria-labelledby="t-roster">
${tileHead('calendar-days', 't-roster', 'Tuần này')}
<div class="art roster-art" style="--art:var(--cm-art-roster)"><span class="achip">Chúa Nhật, 29/11</span><span class="achip">Lễ 1, 8:00</span></div>
<dl class="roster">
<div><dt>Chủ lễ</dt><dd>Trần Văn Hòa</dd></div>
<div><dt>Giảng luận</dt><dd>MS Lê Quang Vinh</dd></div>
<div><dt>Hướng dẫn hát</dt><dd>Lê Thị Thu Hà</dd></div>
<div><dt>Đàn</dt><dd>Ngô Gia Huy</dd></div>
<div><dt>Tiếp tân</dt><dd>Huỳnh Quốc Việt</dd></div>
</dl>
</section>
</div>`,
})

// ---------- People list ----------
const FILTERS = [['Trong', 186], ['Ngoài', 41], ['Đang đến', 9], ['Đã kết thúc', 12], ['Tất cả', 248]]
const people = page({
  title: 'Người', active: 'people',
  head: `<h1>Người</h1><p class="sub">248 người, trong đó 186 người trong Hội Thánh</p>`,
  actions: `<button class="btn main" type="button">${ic('plus')}Thêm người</button>`,
  body: `<section class="panel glass strong" aria-label="Danh sách người">
<div class="toolbar">
<label class="search"><span class="sr">Tìm người</span>${ic('search')}<input class="input" type="search" placeholder="Tìm theo tên hoặc số điện thoại"></label>
<div class="chips" role="group" aria-label="Lọc theo nhóm trạng thái">${FILTERS.map(([t, n]) => `<button class="chip" type="button" aria-pressed="${t === 'Tất cả'}">${t} <span class="num">${n}</span></button>`).join('')}</div>
</div>
<div class="table-wrap" tabindex="0">
<table class="table">
<thead><tr><th scope="col">Họ tên</th><th scope="col" class="r">Tuổi</th><th scope="col">Trạng thái</th><th scope="col">Điện thoại</th><th scope="col"><span class="sr">Mở trang</span></th></tr></thead>
<tbody>
${PEOPLE.map(([name, sub, age, st, phone, f]) => `<tr><td><a class="who" href="person.html">${f ? face(f) : initials(name)}<span><b>${name}</b><small>${sub}</small></span></a></td><td class="num r">${age}</td><td>${badge(GROUP[st], st)}</td><td class="num">${phone || '<span class="sr">Không có</span>'}</td><td class="go">${ic('chevron-right')}</td></tr>`).join('\n')}
</tbody>
</table>
</div>
<p class="list-foot">Đang hiện ${PEOPLE.length} trong 248 người</p>
</section>`,
})

// ---------- Person page ----------
const fact = (icon, label, value) => `<div>${ic(icon)}<dt>${label}</dt><dd>${value}</dd></div>`
const status = (date, group, text, detail = '') => `<li><time>${date}</time><span class="dot st-${group}"></span><div class="what"><p class="change">Trạng thái ${badge(group, text)}</p>${detail && `<p>${detail}</p>`}</div></li>`
const milestone = (date, icon, text, detail = '') => `<li><time>${date}</time><span class="ichip">${ic(icon)}</span><div class="what"><b>${text}</b>${detail && `<p>${detail}</p>`}</div></li>`
const person = page({
  title: 'Nguyễn Thị Mai Anh', active: 'people',
  head: `<a class="crumb" href="people.html">${ic('chevron-left')}Người</a><h1>Nguyễn Thị Mai Anh</h1>`,
  actions: `<button class="btn" type="button">${ic('pencil')}Sửa</button><button class="btn main" type="button">${ic('notebook-pen')}Ghi lần thăm</button>`,
  body: `<div class="person-grid">
<section class="card glass strong" aria-label="Thông tin">
<div class="art portrait"><img src="../assets/faces/f1-large.jpg" alt="Ảnh của Nguyễn Thị Mai Anh"></div>
<div class="row">${badge('in', 'Tín hữu')}<span class="cap">từ 07/07/2024</span></div>
<dl class="facts scroll">
${fact('phone', 'Di động, Zalo', '<span class="num">0903 214 587</span>')}
${fact('mail', 'Email', 'maianh@example.com')}
${fact('cake', 'Sinh nhật', '<span class="num">14/02/1992</span>, 34 tuổi')}
${fact('house', 'Gia đình', '<a href="#">Gia đình Nguyễn Văn Phúc</a><br>12/4 Lê Văn Thọ, Gò Vấp')}
${fact('book-open', 'Công việc', 'Giáo viên tiểu học, Trường Hòa Bình')}
${fact('heart-handshake', 'Người chăm sóc', '<a href="#">Trần Văn Hòa</a>')}
</dl>
</section>

<section class="card glass strong" aria-labelledby="c-tl">
<header class="card-head"><h2 class="card-title" id="c-tl">Hành trình</h2><span class="cap">Trạng thái và các mốc, cũ nhất ở trên</span></header>
<ol class="tl scroll">
${status('12/03/2023', 'out', 'Thân hữu', 'Quen qua lớp tiếng Anh. Người phụ trách: Trần Văn Hòa.')}
${status('08/10/2023', 'coming', 'Khách', 'Bắt đầu đến nhóm sáng Chúa Nhật.')}
${milestone('24/12/2023', 'sparkles', 'Tin Chúa', 'Trong đêm Giáng Sinh.')}
${status('24/12/2023', 'in', 'Tân tín hữu')}
${milestone('31/03/2024', 'droplets', 'Báp-têm', 'Tại Hội Thánh Bình An, do MS Lê Quang Vinh.')}
<li><time>07/07/2024</time><span class="dot st-in"></span><div class="what"><p class="change">${badge('in', 'Tân tín hữu')}${ic('chevron-right')}${badge('in', 'Tín hữu')}</p><p>Thành viên chính thức.</p></div></li>
${milestone('14/06/2025', 'heart', 'Kết hôn', 'Với Nguyễn Văn Phúc.')}
</ol>
</section>

<div class="side">
<section class="card glass strong" aria-labelledby="c-visits">
<header class="card-head"><h2 class="card-title" id="c-visits">Lần thăm</h2><a class="more" href="#">Xem tất cả${ic('chevron-right')}</a></header>
<ul class="visits scroll">
<li><p><b>Thăm tại nhà</b>, <span class="num">02/11/2026</span></p><p class="note">MS Vinh và Trần Văn Hòa. Cả nhà khỏe, đang chờ em bé.</p></li>
<li><p><b>Gọi điện</b>, <span class="num">19/08/2026</span></p><p class="note">Hỏi thăm sau đợt ốm.</p></li>
<li><p><b>Thăm tại bệnh viện</b>, <span class="num">11/08/2026</span></p><p class="note">Nằm viện 3 ngày, đã về nhà.</p></li>
</ul>
</section>
<section class="card glass strong" aria-labelledby="c-note">
<header class="card-head"><h2 class="card-title" id="c-note">Ghi chú</h2></header>
<p class="note scroll">Dạy lớp thiếu nhi mỗi sáng Chúa Nhật. Thích hát, có thể giúp ban hát lễ khi cần. Liên lạc qua Zalo là tiện nhất.</p>
</section>
</div>
</div>`,
})

// ---------- Parts sheet ----------
// Smooth line through the monthly Thu points (Catmull-Rom to Bézier), on a 120 x 100 box: one column per month.
const pts = THU.map((v, i) => [5 + i * 10, 100 - v])
const curve = pts.map((p, i) => {
  if (!i) return `M${p[0]},${p[1]}`
  const [p0, p1, p2, p3] = [pts[i - 2] ?? pts[i - 1], pts[i - 1], p, pts[i + 1] ?? p]
  const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
  const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
  return `C${c1.map(n => n.toFixed(1))} ${c2.map(n => n.toFixed(1))} ${p2[0]},${p2[1]}`
}).join(' ')
const total = THU.reduce((s, v) => s + v, 0)
const ratio = Math.round(CHI.reduce((s, v) => s + v, 0) / total * 100)

const parts = page({
  title: 'Bộ phận', active: 'parts',
  head: `<h1>Bộ phận</h1><p class="sub">Các phần dùng chung trên mọi trang</p>`,
  body: `<div class="parts">
<section class="part glass" aria-labelledby="p-btn"><h2 id="p-btn">Nút: chính, thường, nguy hiểm</h2>
<div class="row"><button class="btn main" type="button">Lưu thay đổi</button><button class="btn" type="button">Hủy</button><button class="btn danger" type="button">Xóa người này</button></div>
<div class="row"><button class="btn main" type="button">${ic('plus')}Thêm người</button><button class="btn" type="button">${ic('pencil')}Sửa</button><button class="btn main" type="button" disabled>Đang lưu</button></div>
</section>

<section class="part glass" aria-labelledby="p-in"><h2 id="p-in">Ô nhập và ô tìm</h2>
<div class="field"><label for="f-name">Họ và tên</label><input class="input" id="f-name" value="Nguyễn Thị Mai Anh"><small>Viết đủ họ, tên đệm và tên.</small></div>
<label class="search"><span class="sr">Tìm người</span>${ic('search')}<input class="input" type="search" placeholder="Tìm theo tên hoặc số điện thoại"></label>
</section>

<section class="part glass" aria-labelledby="p-pick"><h2 id="p-pick">Lọc, chọn một trong nhiều, bật tắt</h2>
<div class="chips" role="group" aria-label="Lọc theo nhóm trạng thái">${FILTERS.slice(0, 4).map(([t, n], i) => `<button class="chip" type="button" aria-pressed="${!i}">${t} <span class="num">${n}</span></button>`).join('')}</div>
<div class="row"><div class="seg" role="group" aria-label="Xem theo"><button type="button" aria-pressed="true">Tuần</button><button type="button" aria-pressed="false">Tháng</button><button type="button" aria-pressed="false">Năm</button></div></div>
<div class="switch-row"><button class="switch" type="button" role="switch" aria-checked="true" aria-labelledby="sw-avg"></button><span id="sw-avg">Hiện đường trung bình</span></div>
</section>

<section class="part glass" aria-labelledby="p-st"><h2 id="p-st">Nhãn trạng thái, bốn nhóm</h2>
<dl class="groups">
<dt>Trong</dt><dd class="row">${badge('in', 'Tín hữu')}${badge('in', 'Tân tín hữu')}</dd>
<dt>Đang đến</dt><dd class="row">${badge('coming', 'Khách')}</dd>
<dt>Ngoài</dt><dd class="row">${badge('out', 'Thân hữu')}${badge('out', 'Liên hệ')}</dd>
<dt>Đã kết thúc</dt><dd class="row">${badge('ended', 'Nghỉ nhóm')}${badge('ended', 'Chuyển Hội Thánh')}${badge('ended', 'Dứt phép thông công')}${badge('ended', 'Về với Chúa')}</dd>
</dl>
<h2>Hộp cảnh báo</h2>
<div class="warn" role="alert">${ic('triangle-alert')}<p><b>Có 2 ghi chú không đọc được</b>Mở danh sách để xem tệp nào bị lỗi và sửa.</p><button class="btn" type="button">Xem</button></div>
</section>

<section class="part glass" aria-labelledby="p-dlg"><h2 id="p-dlg">Hộp hỏi lại</h2>
<div class="dialog-stage">
<div class="dialog glass strong" role="group" aria-labelledby="dlg-t">
<h3 id="dlg-t">Bỏ thay đổi bố cục?</h3>
<p>Bạn chưa bấm Xong, nên bố cục mới chưa được lưu. Nếu rời đi, bố cục trở lại như lần lưu trước.</p>
<div class="row"><button class="btn" type="button">Bỏ và rời đi</button><button class="btn main" type="button">Ở lại</button></div>
</div>
</div>
</section>

<section class="part tile glass" aria-labelledby="p-chart">
${tileHead('trending-up', 'p-chart', 'Ô có biểu đồ', null)}
<div class="kpi"><p class="bignum num">${tr(total)}</p><p class="bignum-label">triệu ₫<br>Thu 11 tháng</p>
<div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="42"/><circle class="prg" cx="50" cy="50" r="42" pathLength="100" stroke-dasharray="${ratio} 100"/></svg><p><b class="num">${ratio}%</b>đã chi</p></div></div>
<figure class="chart art" style="--art:var(--cm-art-money);flex:1" role="img" aria-label="Thu từng tháng năm 2026, cao nhất tháng 9 với 93 triệu">
<figcaption class="chart-legend"><span>Thu từng tháng, triệu ₫</span></figcaption>
<div class="plot-line"><svg viewBox="0 0 120 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="cm-area" x1="0" y1="0" x2="0" y2="1"><stop class="s0" offset="0"/><stop class="s1" offset="1"/></linearGradient></defs><path class="area" d="${curve} L105,100 L5,100 Z"/><path class="line" d="${curve}"/></svg></div>
${months(11)}
</figure>
</section>

<section class="part wide glass" aria-labelledby="p-toast"><h2 id="p-toast">Thông báo nhỏ sau khi lưu</h2>
<div class="toasts">
<div class="toast back2" aria-hidden="true"></div><div class="toast back1" aria-hidden="true"></div>
<div class="toast" role="status">${ic('circle-check-big')}<p><b>Đã lưu Nguyễn Thị Mai Anh</b>Số điện thoại mới đã được ghi vào hồ sơ.</p><button class="btn" type="button">Hoàn tác</button></div>
</div>
</section>

<section class="part wide glass" aria-labelledby="p-cmd"><h2 id="p-cmd">Tìm nhanh (Ctrl+K)</h2>
<div class="cmdk" role="dialog" aria-labelledby="p-cmd">
<label class="cmdk-in">${ic('search')}<span class="sr">Tìm nhanh</span><input type="search" value="mai" aria-controls="cmdk-list"></label>
<ul class="cmdk-list" id="cmdk-list" role="listbox">
<li class="cmdk-group" role="presentation">Người</li>
<li role="option" aria-selected="true">${face(1)}<span>Nguyễn Thị Mai Anh</span>${badge('in', 'Tín hữu')}</li>
<li role="option" aria-selected="false">${initials('Xuân Phúc')}<span>Mai Xuân Phúc</span>${badge('out', 'Thân hữu')}</li>
<li class="cmdk-group" role="presentation">Việc cần làm</li>
<li role="option" aria-selected="false"><span class="ichip">${ic('notebook-pen')}</span><span>Ghi lần thăm cho Mai Anh</span></li>
</ul>
</div>
</section>
</div>`,
})

const PAGES = { 'dashboard.html': dashboard, 'people.html': people, 'person.html': person, 'parts.html': parts }
for (const [dir, name] of DIRECTIONS) for (const [file, make] of Object.entries(PAGES)) writeFileSync(join(root, dir, file), make(name))
console.log(`built ${Object.keys(PAGES).length} pages x ${DIRECTIONS.length} directions`)
