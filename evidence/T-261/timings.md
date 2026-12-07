# T-261 timings (i5-12500H, 16 threads, 16 GB; vitest 5.1.2, default workers)

## Before (ff15e76)

| Test | Alone | In full unit run | Limit |
|---|---|---|---|
| money-reading seeded (6 tests, 2,000 file parses each) | 109-138 ms each | 862-4,010 ms (`before-full-vitest-1.log`); 5,108 ms timed out in `evidence/orchestrator-final/part1.log` | 5,000 ms |
| fake-church-lists (builds its own 1,000-person church) | 2,507 ms | 25,966 ms (`before-full-vitest-1.log`); 30,761 ms timed out in `part1.log` | 30,000 ms |

"Alone" is `npx vitest run tests/core/money-reading.test.ts tests/main/fake-church-lists.test.ts` on ff15e76 (first run of this Task, console output, not saved to a file).

## Cause

1. Seven test files (fake-bcs, fake-care, fake-families, fake-ministries, fake-church-lists, guard-t94, speed warm load)
   each built their own 1,000-person fake church: about 1,600 files and 2 s of CPU each (`makeFakeChurch` 1.6-1.8 s wall,
   1.16 s user + 0.94 s system CPU, profiled alone). Run side by side they took 23-26 s each.
2. While they ran, every other worker was starved: the seeded money test is pure sync CPU (130 ms alone) but took up to
   35 times longer. Free memory stayed above 1.5 GB during a full run (sampled every second), but that does not rule out memory pressure:
   Claude Code later killed check:part1 run 1 because the PC was critically low on memory. Why the worker is starved is NOT proven.
   Using 8 workers instead of 15 did not help (`exp-maxworkers-8.log`); excluding guard-t94 did not help (`exp-no-guard.log`).
3. fake-church-lists also read its 1,000 files with one `await readFile` per file (about 2 s under load; one
   `Promise.all` read of the same files takes about 150 ms).
4. One seeded test parsed 2,000 small YAML files (4 written forms x 500 numbers), so one starved test needed over 5 s.

## Fix

- `tests/fake-church-setup.ts` (vitest globalSetup): one 1,000-person fake church per run, in `os.tmpdir()`, `today` = 2026-12-03
  (`FAKE_TODAY`, the date fake-bcs, fake-care and fake-ministries already used). The seven read-only tests `inject('fakeChurch')`.
- fake-church-lists reads the 1,000 files with one `Promise.all`. Its 30 s limit is unchanged.
- Money seeded part: one test per written form (plain, dotted, spaced, quoted-dotted) over the same 500 seeded numbers per field,
  same seeds (250 + field index), same 6 fields, same file and box reads, same expects. 6 tests become 24; no case is dropped.
- speed.test.ts "package shape": the named build has 0 people (no 300 visit files); the people checks run on the shared
  1,000-person church instead of 50 people. It ran 3.3-5.4 s (failed once at 5,372 ms in `after-full-vitest-2.log`) and is 450 ms alone now.

- watch.test.ts "a burst of 200 new files": the first commit attempt's hook failed it (0 refreshes after a fixed 1 s wait;
  `commit-hook-attempt1.log`; also once in `exp-no-guard.log`). It now waits for the refresh, then 1 s more, and still
  expects exactly one refresh with 200 added.

## After (this commit)

| Test | Alone (`after-alone.log`) | In full unit run (`after-full-vitest-3.log`) | Limit |
|---|---|---|---|
| money-reading seeded (24 tests, 500 file parses each) | 33-58 ms each | max 1,341 ms | 5,000 ms |
| fake-church-lists (shared church, parallel read) | 467 ms | 899 ms | 30,000 ms |

Full unit run: 48.6 s before, 41.7 s after (`before-full-vitest-1.log`, `after-full-vitest-3.log`). check:part1 is NOT green: run 1 (`check-part1-run1.log`) passed 783 unit tests, then had 7 e2e failures and 24 not run, and was
killed for low memory. Run 2 was not started. The in-suite numbers above are one run, taken before the last edits to speed.test.ts and watch.test.ts.

## Red mutations (T-250), shown again on the new layout

- `red-decimal.diff` / `red-decimal.log`: `readMoney` lets a file decimal round. 27 failed (as T-250 `red.log`: 27), including all 6 "written dotted" seeded tests.
- `red-alias.diff` / `red-alias.log`: the alias step off (`live` always false). 13 failed, including the T-250 alias test.
- Both files were restored from a copy; `git diff --quiet` on each was clean afterwards.
