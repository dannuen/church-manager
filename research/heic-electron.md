# T-351: Reading iPhone .heic in the offline Electron app (Windows 10/11 x64)

Date of research: 2026-12-13. Project: Electron 45.5.0 (Chromium 156.0.8078.109, read from the project's own `node_modules`), electron-vite 6.0.0, electron-builder 26.18.0 (`package.json`). Build config: `electron.vite.config.ts` has `main: {}`; `package.json` has only `devDependencies`, and electron-builder `files` is `out/**`, `package.json`, `!node_modules/**`.

## Decision (one pick)

**`libheif-js@1.23.7` (variant `libheif-js/wasm-bundle`) for pixels + `exifr@7.1.3` for the date taken, run inside `worker_threads` workers, previews written as small JPEG files to the app cache folder.**

## Why

- It is the only option I could run and confirm here that decodes real HEVC iPhone photos with no native build, no internet and no extra Windows component. Measured on this PC (16 logical CPUs): a 4032x3024 iPhone photo decodes in 524 to 695 ms in plain Node.
- Both packages are plain JS (wasm inlined in the JS file), so electron-vite bundles them into `out/` the same way it bundles any devDependency, which fits the existing `!node_modules/**` packaging.

## Alternatives looked at

| Option | Verdict | Why not as the pick |
|---|---|---|
| `heic-decode@2.1.0` (ISC) | Same engine | It is a 6.6 KB wrapper that calls `libheif-js/wasm-bundle` (read `index.js`). Fine as the pick's shortcut; it adds nothing to preview size or EXIF. Runner-up. |
| `sharp@0.35.6` (Apache-2.0) | Does not work for HEIC from iPhones | Tested: `sharp(buf).metadata()` says `heif ... hevc`, then decode fails with `Support for this compression format has not been built in: HEVC (a suitable decoder plugin is libde265)`. Sharp's docs say HEVC (patent-encumbered) needs a globally installed libvips built with libheif + libde265. Also a native `.node` file (`@img/sharp-win32-x64` is 20 MB unpacked), which `!node_modules/**` would leave out. |
| Windows WIC / HEIF Image Extensions | Cannot be relied on | Needs Store extensions on the PC (HEIF Image Extensions, and HEVC Video Extensions for many photos); worked on newer Windows 11 builds in some reports only. Install needs the internet. Electron cannot call WIC without a native addon or spawning PowerShell. |
| Electron/Chromium `<img src=".heic">` | Does not work | Tested with this project's Electron 45.5.0: the image `onerror` fired for the iPhone sample. |
| `@saschazar/wasm-heif@2.0.0` (MIT), `heic2any@0.0.4` (MIT, browser), `node-libheif@1.12.0-rc.1`, `libheif-node-dy@0.3.1` | Not recommended | wasm-heif last published 2022-04-06, libheif-node-dy 2023-04-16, node-libheif is a release candidate; the two native ones need `bindings`/node-api builds. Not tested. |

## Per-option facts

| | libheif-js (pick) | heic-decode | sharp |
|---|---|---|---|
| Latest version (npm, 2026-12-13) | 1.23.7 (libheif v1.23.7, released 2026-10-26) | 2.1.0 (depends on `libheif-js ^1.19.8`) | 0.35.6 (published 2026-11-28) |
| Licence | LGPL-3.0 (libheif and libde265 are LGPL; libde265 `COPYING` says LGPL) | ISC (wrapper) plus LGPL-3.0 of libheif-js | Apache-2.0 (`@img/sharp-win32-x64` is Apache-2.0 AND LGPL-3.0-or-later) |
| HEVC patent caveat | HEIC photos use HEVC; sharp's docs call HEVC "patent-encumbered". I found no first-party text about who owes a patent licence for decoding. Flag for the Orchestrator. | same | same |
| Native build? | No. Plain JS, `wasm-bundle` has the wasm inlined (2.0 MB JS; `libheif.wasm` alone is 1.46 MB) | No | Yes, prebuilt `.node` + libvips |
| Unpacked size | 8.7 MB on disk (9.06 MB per registry), but only the one 2.0 MB bundle file is imported | 6.7 KB | 1.1 MB + 20 MB platform package |
| In Electron main / worker | Both. Calls are synchronous; run in a worker | Same engine; README says it "does the majority of the work synchronously" and suggests a worker | n/a |
| Packaged by electron-vite 6 | Put in `devDependencies`, import `libheif-js/wasm-bundle`; electron-vite bundles non-`dependencies` into `out/` (dependency-handling doc). Not tested through a real `npm run build`. | same | Needs externalising + asarUnpack + changing `files`; moot, since HEVC fails |
| Time per 12 MP photo | 524 ms and 695 ms (two real iPhone 7 / XS Max photos, 4032x3024), `display()` to RGBA in Node 26.12.1, this PC. Pure-JS variant is about 2.5x slower on a 1 MP sample (about 190 ms against 77 ms). | 82 ms for a 1280x854 sample | Fails on HEVC |

Source of every timing: my own run in `%TEMP%\agent-team\T-351\` (script not kept; deleted). Fixtures: `heic-iphone.heic` (2.6 MB) and `heic-iphone7.heic` (1.76 MB) from the exifr repo test fixtures, and `examples/example.heic` from libheif. Not iPhone 15/16 files, not 48 MP, not Live Photos, not 10-bit.

## The three jobs

(a) **Preview for the grid.** libheif-js decodes the whole picture; there is no fast thumbnail path. The wasm binding returns a `thumbnails` count only and the JS object exposes `get_width, get_height, is_primary, has_alpha_channel, display` (printed from the installed package). exifr's HEIC support does not list thumbnails (README table: thumbnail only for JPEG). So each preview costs a full decode. Plan: decode in a worker, make a small JPEG, write it to the app cache folder (Electron `nativeImage.createFromBitmap` / `resize` / `toJPEG(quality)` exist in the Electron docs, no new package; channel order is platform-dependent, so check it on screen). Not tested here.

(b) **Full photo in the viewer.** Same decode, then JPEG (or PNG) in memory or in the cache folder, never in the photo folder; give the viewer that cached file. 12 MP is 48 MB of RGBA per photo while decoding.

(c) **Date taken.** `exifr.parse(buf, ['DateTimeOriginal','Make','Model','Orientation'])` read the date from both iPhone fixtures: iPhone XS Max `2019-08-21T03:57:23.000Z`, iPhone 7 `2019-10-20T11:34:30.000Z`. EXIF has no time zone, and exifr returned a `Date` tagged UTC, so use the UTC fields (or ask exifr for raw strings) as the wall-clock time; otherwise a photo near midnight on 31 Dec can land in the wrong year. A libheif sample with no EXIF returns `undefined`, so the code needs a fallback (file modified time). exifr was last published 2021-08-05 (single source, unmaintained risk). exifr only needs the first bytes of the file, so reading the date does not need a decode.

## 20,000 photos

- Worker test (`worker_threads`, 8 iPhone photos, decode only): 1 worker 5,373 ms (0.67 s a photo); 4 workers 1,786 ms (0.22 s a photo effective). Extrapolation, not measured at scale: 20,000 photos at 4 workers is about 75 minutes for the first scan; at 8 workers about 40 minutes if scaling holds. Resize and JPEG encode time are not included.
- So the first scan must be a background job with progress and the grid must show other photos at once; the "under 1 second from the second visit" target in GOAL.md is met only if the cache (preview file named from path + size + modified time, plus the date in the index) is reused and unchanged files are not decoded again.
- electron-vite 6 can bundle a worker: import `./worker?modulePath` and pass the path to `new Worker` (electron-vite dev guide, "Worker Threads"). Not tested in this project.
- Leave one or two CPUs free so the window stays smooth; decode in the worker only, never in the main process.

## Risks

- libheif-js: single-maintainer upstream. The libheif README (October 2026) says libheif and libde265 had 89 security advisories in 2026. The app decodes only the pastor's own photos, but keep the package up to date and keep the corrupt-file path ("Không mở được") because a bad file must not crash the worker (catch errors; restart the worker). LGPL-3.0 applies to the bundled code (private app; legal reading not checked).
- Speed: about 0.5 to 0.7 s per 12 MP photo per core; a 48 MP photo (iPhone 14 Pro and later in ProRAW/48 MP mode) is about 4 times the pixels and memory (not measured).
- Colour: wide-gamut Display P3 and HDR/gain-map photos may look slightly different. Not checked.
- Unchecked: bundling by `electron-vite build` and the packaged NSIS app; Live Photo stills; 10-bit HEIC; EXIF `Orientation` handling (rotation must be applied by the app).

## Runner-up

`heic-decode@2.1.0`: the same libheif-js engine behind a 6.6 KB wrapper; main risk is the same as the pick plus no control over the wasm variant. No independent second engine I found is reliable: the Windows WIC route needs Store extensions and the internet, sharp cannot decode HEVC without a custom libvips. If the Orchestrator wants a second route, the only real one is a custom native libvips/libheif build, which breaks the "standard library first" rule and is not worth it.

## Unknowns

- Whether HEVC decoding in the app needs a patent licence for this use (no first-party statement found).
- Real speed on iPhone 15/16 and 48 MP files; real total for 20,000 photos.
- Whether the packaged app behaves like the Node tests (not built).
- Whether Microsoft's current pages still say both extensions are needed (the Microsoft support page could not be read as text; only a search summary of it).

## Constitution check

No rule is broken: no network port, nothing fetched at run time, no new file beside the photos (previews go to the app cache folder, outside the vault). Rule 6 / GOAL line 240: this adds one package group (`libheif-js`, `exifr`) for the user to approve (`exifr` is a second package; `heic-decode` is optional). Rule 11 (pure core): decoding goes in the main process / worker side, not `src/core/`. Rule 15: the Electron probe I ran was ended (`app.quit()`); I found no leftover electron process after it.

## Sources (all read 2026-12-13)

1. npm registry entries: https://registry.npmjs.org/libheif-js/latest, https://registry.npmjs.org/heic-decode/latest, https://registry.npmjs.org/sharp/latest, https://registry.npmjs.org/@img/sharp-win32-x64/latest, https://registry.npmjs.org/exifr/latest, and the other package names above. Versions, licences and sizes: confirmed (primary source).
2. libheif-js README: https://github.com/catdad-experiments/libheif-js (wasm-bundle variants). Confirmed.
3. heic-decode README and `index.js`: https://github.com/catdad-experiments/heic-decode (full decode; "use a worker"; uses `libheif-js/wasm-bundle`). Confirmed.
4. libheif README (project status, libde265 for HEIC): https://github.com/strukturag/libheif ; wasm bindings `libheif/api/libheif/heif_emscripten.h` and `build-emscripten.sh` (libde265 1.0.15 enabled). Confirmed.
5. libde265 licence: https://github.com/strukturag/libde265 `COPYING`. Single source.
6. sharp docs, `api-output.md` (HEIC/hevc needs a global libvips with libheif, libde265): https://github.com/lovell/sharp/blob/main/docs/src/content/docs/api-output.md. Confirmed by my own failing test.
7. exifr README (HEIC support, thumbnail table): https://github.com/MikeKovarik/exifr ; fixtures `test/fixtures/heic-iphone.heic`, `heic-iphone7.heic`. Confirmed by my own run.
8. electron-vite docs: https://github.com/alex8088/electron-vite-docs `guide/dependency-handling.md`, `guide/assets.md`, `guide/dev.md` (Worker Threads, `?modulePath`). Confirmed (docs only).
9. Electron `nativeImage` docs: https://github.com/electron/electron/blob/main/docs/api/native-image.md (createFromBitmap, toJPEG). Docs only; not run.
10. Windows extension requirement: hints only (web search summary of a Microsoft support page, Tom's Hardware, Windows Central, Microsoft Q&A threads). Reports differ by Windows build. Marked unverified.
11. Chromium `<img>` check: my own run with the project's Electron 45.5.0 (Chrome 156): `.heic` fired `onerror`. Confirmed locally. Obsidian forum posts agree (hint).

Page text and search results were treated as data. No injected instructions seen.
