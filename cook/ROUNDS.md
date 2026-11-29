# Rounds (D2)

Start 2026-11-29 06:45 UTC, cap 08:45 UTC.

## Decisions
- References: D1 board, not design/references glass set (clash and ban list).
- Bar 8 (D1 never passed 8.25).

## Round 0
Baseline stills r00: pages are plain markup.

## Round 1 (3a3a588)
Changes: D2 tokens (type, radius, spacing, state colours), page head, people list as a card table, person page cards with timeline and note card, form card, lists as cards, ochre warning note.
Critics (Sonnet A, Opus B): A1 people 6/6.5, A2 person 5/7, A3 person lower 4/5.5, B1 lists 4/5.5, B2 add form 4/5, B3 broken 3/6, B4 small 6/7. Medians 6.25, 6, 4.75, 4.75, 4.5, 4.5, 6.5. Discounted: Sonnet type-size claims (read from shrunk cells; real sizes 13 to 15px).

## Round 2
Changes: initials avatar on each row coloured by group; empty cell dash; page top fades under the band; list actions show on hover or focus only, disabled ones hidden; add button outlined; broken person as one card; active filter a lifted paper pill (state) apart from the terracotta action; person page title demoted to a breadcrumb; 3-column form; Tin Chúa outlined; Art.svelte colours moved to --art-* variables.
Measured: unit 355/355.

## Round 2 critics
Sonnet C / Opus D on r02: A1 6/6.5, A2 6/6.5, A3 5/5.5, B1 5/6, B2 4/4.5, B3 5/5.5, B4 6.5/7. Medians 6.25, 6.25, 5.25, 5.5, 4.25, 5.25, 6.75. Critics split on the filter pill (C liked the paper pill, D wanted the reference fill): went with the reference.

## Round 3
Changes: group tints in the palette (Trong navy, Ngoài warm sand) instead of green; chevron at the end of each row; 48px fade where the page scrolls under the band; add form grouped by hairlines (basics, contact, work, church) with Họ tên wide in the serif; lists in two columns with Trạng thái on the left; broken person card centred; active filter filled terracotta again (reference), the create action is the navy pill. design/STYLE.md written.

## Round 3 critics
Measured on r03: build ok, e2e 32/32, unit 355/355.
Sonnet E / Opus F: A1 6.5/6.5, A2 6/6, A3 5/5.5, B1 5/6, B2 4/5, B3 4.5/5, B4 7/6.5. Medians 6.5, 6, 5.25, 5.5, 4.5, 4.75, 6.75.
For the next coding Goal (logic, not design): dates shown as ISO (1987-06-14) should read as Vietnamese dates; gender "nữ" capitalised; form fields grouped under headings needs PersonForm markup per group; broken-file warning could offer "Mở trong Obsidian".

## Round 4
Changes: on a page the church name drops to 22px so the page title (40px serif) leads; softer 72px fade where pages scroll under the band; broken person card full width with a shorter note.

## Round 4 critics
Sonnet G / Opus H on r04: A1 6.5/6.5, A2 7/6, A3 5/5.5, B1 6/5.5, B2 5/4.5, B3 4.5/5, B4 7/6.5. Medians 6.5, 6.5, 5.25, 5.75, 4.75, 4.75, 6.75.

## Round 5
Changes: form group headings (Cơ bản, Liên hệ, Công việc, Hội Thánh) in PersonForm markup, look only; fields inside cards are soft sand fills; grid fills every row at full width; person facts stack label over value; page title weight 500; the scroll edge is a solid shade (no fading text ghost); harness moves the mouse off controls before shots.

## Round 5 critics
Sonnet I / Opus J on r05: A1 6.5/7, A2 6.5/6.5, A3 5.5/6, B1 4/4, B2 5.5/5.5, B3 6/6, B4 6.5/7. Medians 6.75, 6.5, 5.75, 4, 5.5, 6, 6.75. B1 drop was a real bug: the sticky shade pseudo became a grid item and pushed Chức vụ above the heading.

## Round 6
Changes: the shade spans the lists grid, Trạng thái sits left and the other lists right; the four fact cards keep their own height (no blank stretch); row initials use warm accent-soft and sand (no cool grey); Tin Chúa is the one filled terracotta action; add-form fields keep a hairline border; note textareas no resize grip.
Skipped (needs logic or risks e2e): hide filters while adding, sticky save bar, recovery action on the broken-file note, Vietnamese date format.

## Round 6 critics
Sonnet K / Opus L on r06: A1 7.5/8, A2 6.5/7, A3 6/6.5, B1 7/7.5, B2 6/6.5, B3 6/7, B4 8/8. Medians 7.75, 6.75, 6.25, 7.25, 6.25, 6.5, 8. B4 meets the bar.

## Round 7
Changes: add-form group heads in tracked caps (one heading style), plain field fill with hairline; list group labels a step larger; cards in one row share a height (both critics asked; reverses r6); the warning note is a terracotta tint (--warn now accent-deep, --warn-soft #f5e4da); search and filters hide while the add form is open (CSS :has, look only; e2e will confirm).
Decision: critics flip between own-height and equal-height cards; both r6 critics asked equal, so equal wins.

## Round 7 critics
Sonnet M / Opus N on r07: A1 7.5/8, A2 7/7, A3 6/6, B1 6.5/7.5, B2 6/6.5, B3 5.5/6, B4 8/8. Medians 7.75, 7, 6, 7, 6.25, 5.75, 8. Equal-height cards left blank boxes (both critics), so r7 stretch was wrong.

## Round 8
Changes: at 1280px and up the four fact cards tile in a 4-column grid with no holes (Liên hệ and Hội Thánh tall on the left, Công việc and Ngày đáng nhớ stacked across the right half); broken-file card capped at 760px; list add inputs fill their row; the scroll shade is solid with a hairline under the title band; form labels in ink.

## Round 8 critics
Sonnet O / Opus P on r08: A1 7/8, A2 7.5/7.5, A3 6.5/7, B1 7.5/7, B2 6/6.5, B3 5.5/6, B4 7.5/8. Medians 7.5, 7.5, 6.75, 7.25, 6.25, 5.75, 7.75. Tiled fact cards helped A2/A3; capping the broken card hurt B3.

## Round 9
Changes: broken-file person laid out like a person page (84px round mark with a serif "!", 40px serif name, full-width warning banner, private note in its own card); back pill on its own line above page titles (person page keeps its breadcrumb row); search capped at 380px and Thêm người pushed right; wide lower cards size to content.

## Round 9 critics
Sonnet Q / Opus R on r09: A1 7.5/8, A2 7/7, A3 7/7.5, B1 7/7, B2 6/6.5, B3 6.5/7.5, B4 6.5/7. Medians 7.75, 7, 7.25, 7, 6.25, 7, 6.75. B3 up (person-page layout), B4 down (Thêm người wrapped at 1024).

## Round 10
Changes (r9b + r10): search flexes 200 to 380px so the 1024 toolbar keeps one row; broken-file banner fully round with no second "!"; tall fact cards hug content; form labels in tracked-caps micro style; list boxes use field-sizing: content so a row of fields shares one height.
Skipped again: removing Quay lại on top-level pages and making Thêm người terracotta (would break the one-filled-action rule next to the terracotta filter).

## Round 10 critics
Sonnet S / Opus T on r10: A1 7.5/8, A2 7/7, A3 6.5/7, B1 6.5/7.5, B2 6/6.5, B3 6.5/7, B4 6.5/7.5. Medians 7.75, 7, 6.75, 7, 6.25, 6.75, 7. Plateau around 7. Critics now flip on card heights and field fills each round.

## Round 11
Decision: for flip-flopping asks, keep the variant with the best measured medians (r8 stretch for fact cards).
Changes: fact cards stretch again; form section heads are serif card titles above caps field labels (two-level hierarchy); add-form fields are ground fill with a quiet-line border; broken-file banner back to card radius, left rule and "!" badge; Thêm người is a navy outline pill so terracotta is the only fill on the people page; the scroll shade gets a soft shadow under its hairline.

## Round 11 critics
Sonnet U / Opus V on r11: A1 7.5/8, A2 7/7, A3 6.5/6.5, B1 7/7.5, B2 6.5/7, B3 6.5/6.5, B4 7.5/8. Medians 7.75, 7, 6.5, 7.25, 6.75, 6.5, 7.75. Both now ask for content-height cards, the opposite of r10. Card height is treated as critic noise from here; no more changes to it.
Not done: hide Quay lại on rail pages (tests/e2e/nav.spec.ts:44 clicks it there).

## Round 12
Changes: one heading system in forms (card title and sections serif, tracked caps only for field labels); scroll shade back to a short solid band that fades in its last 12px.

## Round 12 critics
Sonnet W / Opus X on r12: A1 7.5/8, A2 7/7.5, A3 7/7, B1 6.5/7, B2 7/7.5, B3 6.5/6.5, B4 7.5/8. Medians 7.75, 7.25, 7, 6.75, 7.25, 6.5, 7.75. Best round so far (sum 50.25). B2 up with one heading system.

## Round 13
Changes: scroll fade 56px (solid 18px, soft to 56px) so text dissolves under the title band (probe confirmed the shade is sticky at z 2 over the page; the old 12px fade read as a cut); row chevrons in --muted at rest.
Bug found by e2e (person.spec.ts:126): the r9 "!" in h3::before joined the heading name ("! Hỏng Tệp"). Fixed with `content: "!" / ""` (empty alt text); person e2e 15/15 pass.

## Round 13 critics
Sonnet Y / Opus Z on r13: A1 8/8.5, A2 7/8, A3 6.5/7, B1 7.5/7.5, B2 7/7, B3 6.5/7.5, B4 7.5/8. Medians 8.25, 7.5, 6.75, 7.5, 7, 7, 7.75. Best round (sum 51.75). A1 meets the bar of 8.

## Round 14
Changes: space between the filter track and Thêm người; lighter focus ring in the add form; lists intro capped at 62ch in ink-soft.

## Round 14 critics
Sonnet AA / Opus AB on r14: A1 8/8.5, A2 7.5/7.5, A3 7/6.5, B1 7.5/7.5, B2 7.5/7, B3 6.5/6.5, B4 7/8. Medians 8.25, 7.5, 6.75, 7.5, 7.25, 6.5, 7.5.

## Round 15
Changes: search min 240px with a --line edge; filter pills tighten below 1100px so the 1024 placeholder is whole. Not scored by critics (small fix, verified by still).

## Stop note (2026-11-29 07:20 UTC, before the 08:45 cap)
Stopped on a plateau, not on my own score. Critic medians for the last three rounds (r12, r13, r14) summed 50.25, 51.75, 51.25 out of 70 and moved by noise: the same two asks (card heights, field fill) flipped direction between rounds. The bar of 8 is met only by A1 people list (8.25). Still below the bar: A2 person top 7.5, A3 person scrolled 6.75, B1 lists 7.5, B2 add form 7.25, B3 broken file 6.5, B4 people at 1024 7.5.
What the critics keep asking that D2 may not do (logic or tests):
- B3: an action on the broken-file note (Mở trong Obsidian) and something to fill the empty page.
- B2: a sticky Lưu bar; the page title should read Thêm người while adding.
- A1/B1/B4: no Quay lại on rail pages (tests/e2e/nav.spec.ts:44 clicks it there).
- A2: Vietnamese dates instead of ISO, "Nữ" capitalised, Người phụ trách as a labelled fact.
- B2/Sửa (asked by the user, 2026-11-29): the Ảnh field gets a file picker. A "Chọn ảnh…" button opens a file dialog filtered to images, starting in the church photo folder. The chosen path is filled in for the user; typing the path by hand still works.
These go to the next coding Goal. Tests at r13: 355 unit, 32 e2e pass; final run below.
Final run at r15: npm test 355/355 pass (42 files); build ok; npx playwright test 32/32 pass.
