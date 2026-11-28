# Asset sources and licenses

Everything here is a local file. No page loads anything from the web.

## Photos

All from Pexels, under the Pexels License (free to use and modify, no attribution required):
https://www.pexels.com/license/

Fetched 2026-11-28, resized by the Pexels image server. The people in the face photos are stock models:
the names in the mockups are made up and have nothing to do with them.

| File | Photographer | Source |
|------|--------------|--------|
| `photos/scene-morning.jpg` | Tom Fisk | https://www.pexels.com/photo/a-lone-tree-in-a-field-with-fog-27592918/ |
| `photos/scene-dusk.jpg` | Andreas Ebner | https://www.pexels.com/photo/fog-over-the-water-and-mountains-in-distance-at-sunset-14871683/ |
| `photos/gathering.jpg` | Tima Miroshnichenko | https://www.pexels.com/photo/group-of-people-praying-in-the-living-room-6860385/ |
| `photos/hands.jpg` | T Leish | https://www.pexels.com/photo/close-up-photo-of-an-elderly-couple-holding-hands-6975092/ |
| `photos/hymnal.jpg` | Freek Wolsink | https://www.pexels.com/photo/open-hymnal-on-church-pulpit-in-warm-light-33120490/ |
| `faces/f1.jpg`, `faces/f1-large.jpg` | Vietnam Hidden Light | https://www.pexels.com/photo/portrait-of-smiling-woman-in-sunlit-park-31716100/ |
| `faces/f2.jpg` | Hoang NC | https://www.pexels.com/photo/candid-portrait-of-an-elderly-man-indoors-29244965/ |
| `faces/f3.jpg` | Quý Nguyễn | https://www.pexels.com/photo/smiling-woman-in-traditional-conical-hat-33727529/ |
| `faces/f4.jpg` | Võ Văn Tiến | https://www.pexels.com/photo/elderly-vietnamese-man-smiling-in-h-i-an-29521717/ |
| `faces/f5.jpg` | cottonbro studio | https://www.pexels.com/photo/a-young-woman-in-purple-hoodie-smiling-6214726/ |
| `faces/f6.jpg` | Son Hoa Nguyen | https://www.pexels.com/photo/portrait-of-a-smiling-man-in-lao-cai-vietnam-33944801/ |
| `faces/f7.jpg` | Pro5 vn | https://www.pexels.com/photo/smiling-man-sitting-in-suit-25884720/ |
| `faces/f8.jpg` | Hiyang HP Chothe | https://www.pexels.com/photo/an-elderly-man-wearing-button-up-brown-polo-5247626/ |

## Fonts

All under the SIL Open Font License 1.1 (license texts are next to the font files, `fonts/OFL-*.txt`).
Fetched from the Google Fonts repository: https://github.com/google/fonts (folder `ofl/`).
All five cover Vietnamese.

| File | Family | Used by |
|------|--------|---------|
| `fonts/BeVietnamPro-Regular.ttf`, `-Medium.ttf`, `-SemiBold.ttf` | Be Vietnam Pro | Nắng Sớm (body), index page |
| `fonts/NotoSerifDisplay-VF.ttf` | Noto Serif Display (variable) | Nắng Sớm (headline, numbers) |
| `fonts/BricolageGrotesque-VF.ttf` | Bricolage Grotesque (variable) | Mặt Hồ (headline, titles, numbers) |
| `fonts/Inter-VF.ttf` | Inter (variable) | Mặt Hồ (body) |
| `fonts/Lexend-VF.ttf` | Lexend (variable) | Ánh Nến (all text) |

The files are full TrueType fonts, as shipped by Google Fonts. The real app can ship smaller WOFF2 copies.

## Icons

Lucide 0.469.0, ISC License (`icons/LICENSE-lucide.txt`): https://lucide.dev
Fetched from the `lucide-static` package. The build script copies each SVG into the page, so icons take
the text color and work when a page is opened from disk.

## Art

`art/grain.svg`, `art/orb-lake.svg` and `art/orb-ember.svg` were drawn for these mockups. The tile art in
Mặt Hồ and Ánh Nến is CSS gradients inside each `theme.css`.
