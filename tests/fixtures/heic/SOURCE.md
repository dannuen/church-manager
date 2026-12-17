# .heic fixtures (plan 9 decision 12)

Copied unchanged by T-358 on 2026-12-18 from the test fixtures of the exifr repository (MIT licence):
https://github.com/MikeKovarik/exifr/tree/master/test/fixtures

| File | From | Camera | Date taken (EXIF DateTimeOriginal) | SHA-256 |
|---|---|---|---|---|
| `heic-iphone.heic` | `test/fixtures/heic-iphone.heic` | iPhone XS Max | 2019:08:21 10:57:23 | `4a77750547ae1d54bd009ac037b48307b20322cff5ed1fde55ac289469350a0b` |
| `heic-iphone7.heic` | `test/fixtures/heic-iphone7.heic` | iPhone 7 | 2019:10:20 18:34:30 | `599f04081cac8d3682a0f06a46f892744beb86356fb2b74f0afc79414272fdba` |

`scripts/fake-church.ts` copies them into the fake church's `Ảnh & Video/` and makes the broken `ảnh hỏng.heic` from the
first 4 KB of `heic-iphone7.heic`.
