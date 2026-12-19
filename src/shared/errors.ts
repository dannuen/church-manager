// Error codes and their plain sentences (PLAN.md, "Error codes and their plain sentences"; Rules check 14).
// Main turns every error into `cm:<code>|<note>|<note>`; the screens turn that back into a sentence. Raw text never shows.
import { noteName } from '../core/links'

export type Plain = { text: string; retry: boolean }

const OTHER: Plain = { text: 'Không làm được việc này. Không có gì bị mất. Hãy thử lại; nếu vẫn lỗi, hãy đóng rồi mở lại ứng dụng.', retry: true }

const CHURCH: Record<string, Plain> = {
  not_a_package: { text: 'Thư mục này không phải là một Hội Thánh. Hãy chọn đúng thư mục "Hội Thánh <tên>" mà ứng dụng đã tạo, không chọn thư mục bên trong nó.', retry: false },
  exists: { text: 'Đã có thư mục Hội Thánh với tên này. Hãy đặt tên khác hoặc chọn thư mục khác. Không có gì bị ghi đè.', retry: false },
  onedrive: { text: 'Không thể tạo Hội Thánh trong OneDrive. Hãy chọn một thư mục ngoài OneDrive, ví dụ trong ổ C: hoặc D:.', retry: false },
  bad_name: { text: 'Tên Hội Thánh không được trống, không kết thúc bằng dấu chấm và không có các ký tự \\ / : * ? " < > |. Hãy sửa tên rồi thử lại.', retry: false },
  bad_path: { text: 'Không thể lưu ở chỗ này trong Hội Thánh. Hãy chọn thư mục khác. Không có gì thay đổi.', retry: false },
  bad_list: { text: 'Không đọc được danh sách Hội Thánh trong thư mục Hub, nên ứng dụng không ghi đè lên nó. Hãy mở tệp _app\\churches.json trong thư mục Hub để sửa, hoặc chọn thư mục Hub khác.', retry: true },
  note_has_error: { text: 'Ghi chú này đang bị lỗi nên ứng dụng không ghi vào để khỏi làm mất chữ. Hãy mở và sửa nó trong Obsidian, rồi thử lại.', retry: true },
  note_changed: { text: 'Ghi chú vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới và chưa thay đổi gì. Hãy xem lại rồi thử lại.', retry: true },
  not_found: { text: 'Không tìm thấy ghi chú này nữa, có thể nó đã bị chuyển hoặc xoá bên ngoài ứng dụng. Danh sách đã được làm mới.', retry: false },
  media_outside: { text: 'Thư mục ảnh của Hội Thánh này (dòng media trong tệp Vault\\_app\\church.json) không ở chỗ được phép, nên ứng dụng không mở và không hiện tệp nào trong đó. Thư mục ảnh phải nằm trong thư mục Hội Thánh nhưng không nằm trong thư mục Vault, ví dụ thư mục Ảnh & Video. Hãy sửa dòng media cho đúng, rồi mở lại Hội Thánh. Không có gì bị thay đổi.', retry: false },
  // Tài liệu (plan 8 decisions 7 to 9; docs/plans/error-codes.md).
  drop_folder: { text: 'Chỉ kéo được tệp vào đây, không kéo được thư mục. Hãy mở thư mục đó rồi kéo các tệp bên trong vào. Chưa có tệp nào được chép.', retry: false },
  open_refused: { text: 'Ứng dụng không mở loại tệp này để giữ an toàn cho máy tính. Nếu bạn tin tệp này, hãy mở nó trong File Explorer.', retry: false },
  bb_protected: { text: 'Biên bản không xoá ở đây. Hãy mở trang Biên bản, bấm Khác rồi chọn Xoá biên bản. Không có gì bị xoá.', retry: false },
  trash_failed: { text: 'Không chuyển được tệp vào Thùng rác của Windows, nên tệp vẫn còn nguyên. Hãy đóng chương trình đang mở tệp rồi thử lại.', retry: true },
  // Biên bản from photos (plan 8 decision 12; docs/plans/error-codes.md).
  bad_month: { text: 'Tháng chưa đúng. Hãy gõ năm và tháng, ví dụ 2025-01.', retry: false },
  no_photo: { text: 'Hãy bấm Chọn ảnh… để chọn ít nhất một ảnh rồi bấm Tạo biên bản.', retry: false },
  // openWeb refused a link (plan 9 decision 5): not reachable by a normal click, so the any-other sentence.
  bad_link: OTHER,
  // Ảnh & Video viewer (plan 9 decision 12, docs/plans/error-codes.md): a .heic that cannot be decoded; shown in place of the photo.
  photo_unreadable: { text: 'Không mở được', retry: false },
  // Xoá ảnh (plan 9 decision 15): the media folder is on a drive with no Recycle Bin; nothing was touched.
  no_recycle: { text: 'Ổ chứa thư mục Ảnh & Video không có Thùng rác của Windows (ổ mạng hoặc ổ rời), hoặc lúc này Windows chưa cho biết đó là loại ổ nào, nên ứng dụng không xoá ảnh ở đây để ảnh khỏi mất hẳn. Không có tệp nào bị xoá. Hãy thử lại sau một lát; nếu chắc chắn, hãy xoá trong File Explorer.', retry: false },
  // Xếp vào album (plan 9 decision 16): the new album name is refused by albumName; nothing was made.
  bad_album: { text: 'Tên album chưa dùng được. Tên không được trống, dài quá 120 chữ, có các dấu \\ / : * ? " < > |, bắt đầu bằng dấu chấm hay kết thúc bằng dấu chấm hoặc khoảng trắng, hay là tên Windows giữ riêng như CON, NUL. Hãy đặt tên khác. Chưa có thư mục nào được tạo.', retry: false },
  photo_outside: { text: 'Ảnh này không nằm trong thư mục Ảnh & Video của Hội Thánh, nên ứng dụng chưa điền vào. Hãy chép ảnh vào thư mục đó rồi bấm Chọn ảnh… lần nữa. Ứng dụng không chép, không chuyển và không xoá tệp nào.', retry: false }
}

// Lịch phục vụ, trashRoster (plan 10a "Main and bridge", T-413): nothing was changed.
const ROSTER: Record<string, Plain> = {
  no_recycle: { text: 'Ổ chứa tệp lịch hoặc thư mục tạm của Windows không có Thùng rác (ổ mạng hoặc ổ rời), hoặc lúc này Windows chưa cho biết đó là loại ổ nào, nên ứng dụng chưa đổi gì để lịch cũ khỏi mất hẳn. Hãy thử lại sau một lát.', retry: true },
  bad_path: { text: 'Tệp này không phải tệp lịch của ứng dụng nên ứng dụng không chuyển nó vào Thùng rác. Không có gì thay đổi.', retry: false },
}

// Thêm biên bản: the month's PDF is already there (plan 8 decision 12).
const BIENBAN: Record<string, Plain> = {
  not_found: { text: 'Không tìm thấy biên bản của tháng này nữa, có thể nó đã bị chuyển hoặc xoá bên ngoài ứng dụng. Danh sách đã được làm mới.', retry: false },
  exists: { text: 'Tháng này đã có biên bản. Hãy mở biên bản đó, hoặc gõ tháng khác. Không có gì bị ghi đè.', retry: false },
  trash_half: { text: 'Bản PDF đã được chuyển vào Thùng rác của Windows, nhưng ghi chú của tháng này chưa chuyển được nên vẫn còn nguyên. Hãy đóng chương trình đang mở ghi chú (ví dụ Obsidian), rồi bấm Khác và chọn Xoá biên bản lần nữa.', retry: true }
}
/** A biên bản note section with a `# ` or `## ` line (core setBBSection). */
export const BB_NOTE: Plain = { text: 'Mục ghi chú không được có dòng bắt đầu bằng # hoặc ##, vì đó là tiêu đề mục. Hãy dùng ### hoặc bỏ dấu # rồi bấm Lưu ghi chú.', retry: false }

// The Tài liệu page: a missing document is a file, not a ghi chú (review T-301 finding 2).
const DOC: Record<string, Plain> = {
  not_found: { text: 'Không tìm thấy tệp này nữa, có thể nó đã bị chuyển hoặc xoá bên ngoài ứng dụng. Danh sách đã được làm mới.', retry: false }
}

const NOTE: Record<string, Plain> = {
  exists: { text: 'Đã có ghi chú tên này. Hãy chọn tên khác. Không có gì thay đổi.', retry: false },
  bad_name: { text: 'Tên ghi chú không được trống và không có các ký tự [ ] # | ^ < > " ? * \\, dấu Tab hay ký tự ẩn khác. Hãy sửa tên rồi thử lại.', retry: false }
}

/** A person's name that cannot be a file name (core `personNameError`; T-81 findings 1-3). */
export const PERSON_NAME: Record<'bad_name' | 'too_long', Plain> = {
  bad_name: { text: 'Họ tên và chữ phân biệt không được có các ký tự : * ? " < > | [ ] # ^, không được kết thúc bằng dấu chấm, không được chỉ có dấu chấm và không được là tên Windows giữ riêng như CON, PRN, AUX, NUL, COM1, LPT1. Hãy sửa rồi bấm Lưu lại.', retry: false },
  too_long: { text: 'Họ tên quá dài. Họ tên (cùng chữ phân biệt) chỉ được dài tối đa 120 chữ cái. Hãy rút ngắn rồi bấm Lưu lại.', retry: false }
}

// A new note from createNote (docs/plans/plan-3.md decision 2).
const CREATE: Record<string, Plain> = {
  exists: { text: 'Đã có một ghi chú tên này. Hãy thêm năm sinh hoặc một chữ ngắn để phân biệt.', retry: false },
  ...PERSON_NAME
}

/** A family or Chi phái name (core `personNameError`, docs/plans/plan-4.md decision 9): says Tên, not Họ tên. */
export const GROUP_NAME: Record<'bad_name' | 'too_long', Plain> = {
  bad_name: { text: 'Tên không được có các ký tự / \\ : * ? " < > | [ ] # ^, không được kết thúc bằng dấu chấm, không được chỉ có dấu chấm và không được là tên Windows giữ riêng như CON, PRN, AUX, NUL, COM1, LPT1. Hãy sửa rồi bấm Lưu lại.', retry: false },
  too_long: { text: 'Tên quá dài. Tên chỉ được dài tối đa 120 chữ cái. Hãy rút ngắn rồi bấm Lưu lại.', retry: false }
}

// A new family or Chi phái from createNote (docs/plans/plan-4.md decision 9).
export const GROUP: Record<string, Plain> = {
  exists: { text: 'Đã có một gia đình hoặc Chi phái tên này. Hãy đặt tên khác, ví dụ thêm tên đường hoặc một chữ ngắn để phân biệt. Không có gì bị ghi đè.', retry: false },
  ...GROUP_NAME
}

// A new ministry from createNote (plan 5 decision 11).
const MINISTRY: Record<string, Plain> = {
  exists: { text: 'Đã có một ban hoặc một ghi chú khác tên này. Hãy đặt tên khác. Không có gì bị ghi đè.', retry: false },
  ...GROUP_NAME
}

// A new or renamed term from createNote / renameNote or the page's own check (plan 5 decisions 13, 15).
const TERM: Record<string, Plain> = {
  exists: { text: 'Đã có một nhiệm kỳ (hoặc một ghi chú khác) cùng tên. Hãy đổi năm, hoặc mở nhiệm kỳ đó để sửa. Không có gì bị ghi đè.', retry: false },
  ...GROUP_NAME
}

/** Nhiệm kỳ mới and Sửa ngày (plan 5 decision 12): a month box is not YYYY-MM, or Đến tháng is not after Từ tháng. */
export const TERM_MONTH: Plain = { text: 'Tháng chưa đúng. Hãy gõ năm và tháng, ví dụ 2025-01.', retry: false }
export const TERM_END = (from: string): Plain => ({ text: `Tháng kết thúc phải sau tháng bắt đầu (${from}). Hãy gõ một tháng sau ${from}.`, retry: false })

/** T-160: an open form or question whose term or person changed outside the app writes nothing and says so. */
export const TERM_SWAPPED: Plain = { text: 'Trang vừa chuyển sang nhiệm kỳ khác vì có sửa bên ngoài ứng dụng. Chưa có gì được lưu. Hãy xem lại rồi làm lại.', retry: false }
export const GONE_FROM = (who: string, where: string): Plain => ({ text: `${who} không còn trong ${where} (đã được sửa bên ngoài ứng dụng). Chưa có gì được lưu.`, retry: false })

/** Thêm ban and Sửa độ tuổi: not two whole numbers 0 to 150 in order (plan 5 decision 3). */
export const MIN_AGE: Plain = { text: 'Tuổi chưa đúng. Hãy gõ một số nguyên từ 0 đến 150, ví dụ 18.', retry: false }
export const NO_GENDER: Plain = { text: 'Hãy chọn Nam hoặc Nữ.', retry: false }
export const AGE_RANGE: Plain = { text: 'Độ tuổi chưa đúng. Hãy gõ hai số nguyên từ 0 đến 150, số đầu không lớn hơn số sau, ví dụ 12 và 17.', retry: false }

/** A date box that takes a partial date (core `realDate`); each box keeps its own example. */
export const badDate = (example = '2026-11'): Plain => ({ text: `Ngày chưa đúng. Hãy gõ năm, năm-tháng hoặc năm-tháng-ngày, ví dụ ${example}.`, retry: false })
/** Ghi lần thăm (plan 6 decision 4): the date is not a real YYYY-MM-DD day, or it is after today. */
export const VISIT_DATE: Plain = { text: 'Ngày chưa đúng. Hãy gõ năm-tháng-ngày, ví dụ 2026-12-03.', retry: false }
export const VISIT_FUTURE: Plain = { text: 'Ngày này chưa tới. Chỉ ghi lần thăm đã đi; hãy gõ hôm nay hoặc một ngày trước đó.', retry: false }
/** Đánh dấu cần thăm (plan 6 decision 7): Khác with no reason, or a reason over 200 letters. */
export const FLAG_REASON: Plain = { text: 'Hãy gõ lý do cần thăm, tối đa 200 chữ cái.', retry: false }
/** Cài đặt (plan 6 decision 6): Số lần thăm mỗi tuần is not a whole number 1 to 20. */
export const PER_WEEK: Plain = { text: 'Số lần thăm mỗi tuần chưa đúng. Hãy gõ một số nguyên từ 1 đến 20.', retry: false }
/** Cài đặt: the church's settings file was broken and moved aside to `file` (a notice, not a refusal). */
export const SETTINGS_MOVED = (file: string): Plain => ({ text: `Tệp cài đặt của Hội Thánh này bị lỗi nên ứng dụng đã cất nó sang ${file} trong thư mục Hub (_app\\settings) và dùng cài đặt mặc định. Không có gì bị xoá. Hãy chọn lại cài đặt rồi bấm Lưu.`, retry: false })
// Tài chính (plan 7 decision 12).
export const MONEY_AMOUNT: Plain = { text: 'Hãy nhập số tiền bằng đồng, ví dụ 52400000', retry: false }
export const MONEY_NOTE: Plain = { text: 'Ghi chú tháng không được có dòng bắt đầu bằng # hoặc ##, vì đó là tiêu đề tháng. Hãy dùng ### hoặc bỏ dấu # rồi bấm Lưu.', retry: false }
export const MONEY_YEAR: Plain = { text: 'Năm chưa đúng. Hãy gõ năm có 4 chữ số, ví dụ 2027.', retry: false }
/** A notice under a row: the file holds a Thu or Chi value that is not whole đồng; it is not counted. */
export const MONEY_FILE = (value: string): Plain => ({ text: `Số ${value} trong tệp không phải số đồng nguyên nên chưa được tính. Hãy gõ lại số đúng rồi bấm Lưu.`, retry: false })
// Quỹ (plan: tiền đầu kỳ + quỹ).
export const FUND: Record<string, Plain> = {
  exists: { text: 'Đã có một quỹ tên này. Hãy đặt tên khác, ví dụ thêm năm. Không có gì bị ghi đè.', retry: false },
  main: { text: 'Quỹ Tự trị là quỹ chung luôn có sẵn. Hãy đặt tên khác cho quỹ mới.', retry: false },
  FUND_CLOSED: { text: 'Quỹ này đã gộp nên không sửa được nữa.', retry: false },
  FUND_SHAPE: { text: 'Tệp của quỹ này có phần số liệu không đúng dạng nên ứng dụng không ghi vào để khỏi làm mất chữ. Hãy sửa tệp trong Obsidian.', retry: false },
  FUND_TARGET: { text: 'Hãy chọn Quỹ Tự trị hoặc một quỹ khác đang mở để gộp vào.', retry: false },
  FUND_LEFT: { text: 'Quỹ còn tiền nên phải chọn một quỹ để gộp số còn lại vào.', retry: false },
  FUND_DAY: { text: 'Ngày chưa đúng. Hãy chọn ngày.', retry: false },
  FUND_EMPTY: { text: 'Hãy nhập số tiền Thu hoặc Chi (chỉ một trong hai).', retry: false },
  // T-229 (the pastor's yes of 2026-12-06; PLAN Open questions 4, 8, 11).
  FUND_EARLY: { text: 'Ngày gộp sớm hơn ngày mở quỹ hoặc ngày của một khoản trong quỹ. Hãy chọn ngày từ khoản cuối cùng trở đi. Chưa có gì được ghi.', retry: false },
  FUND_LOOP: { text: 'Quỹ này và một quỹ khác đang gộp vào nhau (do sửa tay) nên số tiền gộp chưa được tính vào quỹ nào. Hãy sửa dòng chuyen_vao của quỹ này trong Obsidian.', retry: false },
  FUND_LOST: { text: 'Quỹ được gộp vào không có trong danh sách quỹ nên số tiền này chưa được tính vào quỹ nào. Hãy sửa dòng chuyen_vao của quỹ này trong Obsidian thành tu-tri hoặc tên một quỹ đang có.', retry: false },
  FUND_MERGE_DAY: { text: 'Ngày gộp trong tệp không đúng dạng năm-tháng-ngày (ví dụ 2026-11-25) nên số tiền này chưa được tính vào Quỹ Tự trị. Hãy sửa dòng dong của quỹ này trong Obsidian.', retry: false },
  FUND_WARN: { text: 'Quỹ có một khoản ứng dụng không đọc được nên chưa gộp được (số tiền sẽ bị thiếu). Hãy sửa khoản đó trong Obsidian rồi gộp lại. Chưa có gì được ghi.', retry: false },
  blank: { text: 'Hãy gõ tên quỹ rồi bấm Tạo quỹ.', retry: false },
  // The GROUP_NAME sentences, but the button here is Tạo quỹ (T-227 minor 2).
  bad_name: { text: GROUP_NAME.bad_name.text.replace('bấm Lưu lại', 'bấm Tạo quỹ lại'), retry: false },
  too_long: { text: GROUP_NAME.too_long.text.replace('bấm Lưu lại', 'bấm Tạo quỹ lại'), retry: false }
}
// Lịch sử Hội Thánh video (plan 9 decision 4; docs/plans/error-codes.md): shown in place of the video; the article still shows.
export const VIDEO_OUTSIDE = (v: string): Plain => ({ text: `Video phải là tệp nằm trong thư mục Ảnh & Video. Đường dẫn ${v} đi ra ngoài thư mục đó nên không được mở. Hãy sửa ô video.`, retry: false })
export const VIDEO_SCHEME = (v: string): Plain => ({ text: `Ô video chỉ nhận một tệp trong thư mục Ảnh & Video hoặc một link web bắt đầu bằng https://. ${v} không phải loại đó nên không được mở. Hãy sửa ô video.`, retry: false })
export const VIDEO_TYPE = (v: string): Plain => ({ text: `Tệp ${v} không phải video mà ứng dụng chạy được (mp4, webm, mov, m4v). Hãy chọn một tệp video.`, retry: false })
export const VIDEO_FAILED = (v: string): Plain => ({ text: `Không mở được video ${v}. Hãy xem tệp có trong thư mục Ảnh & Video không, và có phải video mp4 hoặc webm không.`, retry: false })
/** Viết bản mới / Viết bản đầu tiên: a version for that year is already there (plan 9 decision 3); nothing is written. */
export const HIST_EXISTS = (year: number): Plain => ({ text: `Đã có bản lịch sử đến năm ${year}. Hãy chọn năm khác. Không có gì bị ghi đè.`, retry: false })
/** Ảnh & Video: a scan failed (an onPhotos `error` event, plan 9 decision 9); shown above the last list, which stays. */
export const PHOTO_SCAN: Plain = { text: 'Không quét được thư mục Ảnh & Video lúc này. Danh sách ảnh đang hiện là lần quét trước. Hãy xem thư mục còn đó không, rồi bấm Quét lại.', retry: true }
/** The same when no list was ever made, so there is no last list to speak of (review T-371). */
export const PHOTO_SCAN_FIRST: Plain = { text: 'Không quét được thư mục Ảnh & Video lúc này. Hãy xem thư mục còn đó không, rồi bấm Quét lại.', retry: true }
/** Xoá ảnh (plan 9 decision 15): the files trashPhotos did not delete, by name. `trash_failed`: the Recycle Bin refused it
 *  (held by another program); any other code: the file is gone, changed, or not the one listed (board notes of T-357), so
 *  it was not touched. `photo_ambiguous`: two files in one folder carry that name (they differ only in how the accents are
 *  stored, review T-370), so neither is touched (T-380). `some`: other photos of the same click were deleted. */
const those = (names: string[], cap = false): string => (names.length === 1 ? (cap ? 'Tệp đó' : 'tệp đó') : (cap ? 'Các tệp đó' : 'các tệp đó'))
export function PHOTO_TRASH_SOME(failed: { name: string; code: string }[], some: boolean): Plain {
  const of = (c: (code: string) => boolean) => failed.filter(f => c(f.code)).map(f => f.name)
  const held = of(c => c === 'trash_failed'), twin = of(c => c === 'photo_ambiguous'), odd = of(c => c !== 'trash_failed' && c !== 'photo_ambiguous')
  const parts = [
    held.length ? `Không chuyển được ${held.length} tệp vào Thùng rác nên ${those(held)} vẫn còn nguyên: ${held.join(', ')}. Hãy đóng chương trình đang mở ${those(held)} rồi thử lại.` : '',
    twin.length ? `Ứng dụng không xoá ${twin.join(', ')} vì trong thư mục có hai tệp cùng tên này, nên không biết bạn muốn xoá tệp nào. Không tệp nào trong hai tệp đó bị đụng tới. Hãy đổi tên một trong hai tệp trong File Explorer, rồi bấm Quét lại.` : '',
    odd.length ? `Ứng dụng không xoá ${odd.length} tệp vì tệp đã bị đổi, chuyển đi, hoặc trùng tên với tệp khác: ${odd.join(', ')}. ${those(odd, true)} không bị đụng tới. Hãy bấm Quét lại rồi xem lại.` : '',
    some ? 'Các ảnh khác đã được xoá.' : ''
  ]
  return { text: parts.filter(Boolean).join(' '), retry: held.length > 0 }
}
/** Xếp vào album (plan 9 decision 16): the picker's refusal of a new album name, the same sentence main's bad_album gives. */
export const ALBUM_NAME: Plain = CHURCH.bad_album!
/** Xếp vào album: files left in their old place because the album already has a file of that name (a notice). */
export const PHOTO_MOVE_SKIPPED = (album: string, names: string[]): Plain =>
  ({ text: `Album '${album}' đã có tệp trùng tên nên ${names.length} tệp này được giữ nguyên chỗ cũ, không ghi đè: ${names.join(', ')}.`, retry: false })
/** Xếp vào album: files movePhotos did not move, by name. `move_failed`: held by another program, or the drive cannot
 *  move it this way; `photo_ambiguous`: two files in one folder carry that name; any other code: the file is gone,
 *  changed or not the one listed (board note of T-359). Every one of them stays in its old place. */
export function PHOTO_MOVE_SOME(failed: { name: string; code: string }[]): Plain {
  const of = (c: (code: string) => boolean) => failed.filter(f => c(f.code)).map(f => f.name)
  const held = of(c => c === 'move_failed'), twin = of(c => c === 'photo_ambiguous'), odd = of(c => c !== 'move_failed' && c !== 'photo_ambiguous')
  return { text: [
    held.length ? `Không chuyển được ${held.length} tệp nên ${those(held)} vẫn ở chỗ cũ: ${held.join(', ')}. Hãy đóng chương trình đang mở ${those(held)} rồi thử lại.` : '',
    twin.length ? `Ứng dụng không chuyển ${twin.join(', ')} vì trong thư mục có hai tệp cùng tên này, nên không biết bạn muốn chuyển tệp nào. Không tệp nào trong hai tệp đó bị đụng tới. Hãy đổi tên một trong hai tệp trong File Explorer, rồi bấm Quét lại.` : '',
    odd.length ? `Ứng dụng không chuyển ${odd.length} tệp vì tệp đã bị đổi, chuyển đi, hoặc trùng tên với tệp khác: ${odd.join(', ')}. ${those(odd, true)} không bị đụng tới. Hãy bấm Quét lại rồi xem lại.` : ''
  ].filter(Boolean).join(' '), retry: held.length > 0 }
}
/** Xoá ảnh: Windows gave no answer within the limit (T-388). The delete may still finish, so never say "still there". */
export const PHOTO_TRASH_SLOW: Plain = { text: 'Windows chưa trả lời sau 60 giây, nên chưa biết ảnh đã vào Thùng rác chưa. Việc xoá có thể vẫn xong sau đó. Bạn có thể rời trang này; lát nữa hãy bấm Quét lại ở trang Ảnh & Video rồi xem lại.', retry: false }
export const MONEY_SHAPE =(year: number | string): Plain => ({ text: `Tệp Tài chính/${year}.md có phần số liệu không đúng dạng nên ứng dụng không ghi vào để khỏi làm mất chữ. Hãy sửa tệp này trong Obsidian.`, retry: false })

const WITH_NOTES:Record<string, (n: string | null, k?: number) => Plain> = {
  bad_photo: n => ({ text: `Ứng dụng không đọc được ảnh ${n ?? ''}. Hãy bỏ ảnh đó hoặc chọn một ảnh JPG hoặc PNG khác. Chưa có gì được ghi.`, retry: false }),
  note_locked: n => ({ text: `Chưa có gì thay đổi. Một chương trình khác đang mở ${n ?? 'một ghi chú trong Hội Thánh'}. Hãy đóng chương trình đó rồi thử lại.`, retry: true }),
  // The rename DID happen; only some links are left (never say it failed).
  // T-96: the guard refused; the note is fine. `n` is the first note refused, `k` how many.
  note_unsafe: (n, k = 1) => ({ text: k > 1
    ? `Chưa lưu gì. Ứng dụng không lưu được ${k} ghi chú một cách an toàn (ghi chú đầu tiên là ${n}), vì muốn lưu thì phải đổi cả những phần bạn không sửa. Chữ bạn vừa gõ vẫn còn đây. Nếu cần, hãy sửa các ghi chú này trong Obsidian.`
    : `Chưa lưu gì. Ứng dụng không lưu được ghi chú ${n ?? 'này'} một cách an toàn, vì muốn lưu thì phải đổi cả những phần bạn không sửa. Chữ bạn vừa gõ vẫn còn đây. Nếu cần, hãy sửa ghi chú này trong Obsidian.`, retry: false }),
  links_not_fixed: n => ({ text: `Ghi chú đã được đổi tên. Nhưng các ghi chú này vẫn dùng tên cũ: ${n ?? ''}. Hãy đóng chương trình đang mở chúng (hoặc sửa ghi chú bị lỗi trong Obsidian) rồi bấm Thử lại.`, retry: true })
}

// T-98: after a rename, notes the write guard refused (`?` before the path; no file name has `?`). Thử lại can never fix them.
const UNSAFE_LINKS = (u: string) => `ứng dụng không sửa được liên kết trong ${u} một cách an toàn, vì muốn sửa thì phải đổi cả những phần khác của ghi chú, nên ghi chú vẫn dùng tên cũ. Hãy mở và sửa tên cũ thành tên mới trong Obsidian.`
function linksNotFixed(list: string[]): Plain {
  const left = list.filter(n => !n.startsWith('?')).map(noteName), unsafe = list.filter(n => n.startsWith('?')).map(n => noteName(n.slice(1)))
  if (!unsafe.length) return WITH_NOTES.links_not_fixed(left.length ? left.join(', ') : null)
  if (!left.length) return { text: `Ghi chú đã được đổi tên. Nhưng ${UNSAFE_LINKS(unsafe.join(', '))}`, retry: false }
  return { text: `${WITH_NOTES.links_not_fixed(left.join(', ')).text} Ngoài ra, ${UNSAFE_LINKS(unsafe.join(', '))}`, retry: true }
}

const CODES = new Set([...Object.keys(CHURCH), ...Object.keys(NOTE), ...Object.keys(CREATE), ...Object.keys(BIENBAN), ...Object.keys(WITH_NOTES)])

/** Main process: an Error whose message carries only a known code (and note paths), never raw text. */
export function encodeError(e: unknown): Error {
  const code = e instanceof Error && CODES.has(e.message) ? e.message : 'other'
  const notes: unknown = (e as any)?.notes
  const unsafe: unknown = (e as any)?.unsafe
  const ok = (n: unknown): n is string => typeof n === 'string' && !n.includes('|')
  const list = [...(Array.isArray(notes) ? notes.filter(ok) : []), ...(Array.isArray(unsafe) ? unsafe.filter(ok).map(n => '?' + n) : [])]
  return new Error(['cm:' + code, ...list].join('|'))
}

/** Screens: the plain sentence for any error. `kind` picks the note wording for codes shared with church actions. */
/** A save error from main: was it the outside-edit refusal (note_changed)? Only then may a form take the newer copy as its base (T-136). */
export const changed = (e: unknown) => /cm:note_changed(\||$)/.test(e instanceof Error ? e.message : '')

// T-138: on an edit form (person Sửa, family Sửa, Sửa ghi chú) the next Lưu saves over the outside text in the same box; say so.
const AGAIN = 'Nếu bấm Lưu lần nữa, chữ bạn gõ sẽ thay chữ mới sửa ngoài ứng dụng ở cùng ô.'

/** `edit`: as `note`, but an outside-edit refusal also says what a second Lưu does (T-138). */
export function plainError(e: unknown, kind: 'church' | 'note' | 'create' | 'group' | 'ministry' | 'term' | 'edit' | 'doc' | 'bienban' | 'roster' = 'church'): Plain {
  if (kind === 'edit' && changed(e)) return { text: `${CHURCH.note_changed.text} ${AGAIN}`, retry: true }
  const m = /cm:(\w+)((?:\|[^|]*)*)$/.exec(e instanceof Error ? e.message : '')
  if (!m) return OTHER
  const code = m[1], notes = m[2] ? m[2].slice(1).split('|').map(noteName).join(', ') : null
  const list = m[2] ? m[2].slice(1).split('|').map(noteName) : []
  if (code === 'note_unsafe') return WITH_NOTES[code](list[0] ?? null, list.length)
  if (code === 'links_not_fixed') return linksNotFixed(m[2] ? m[2].slice(1).split('|') : [])
  if (WITH_NOTES[code]) return WITH_NOTES[code](notes)
  return (kind === 'create' && CREATE[code]) || (kind === 'group' && GROUP[code]) || (kind === 'ministry' && MINISTRY[code]) || (kind === 'term' && TERM[code]) || (kind === 'doc' && DOC[code]) || (kind === 'bienban' && BIENBAN[code]) || (kind === 'roster' && ROSTER[code]) || (kind !== 'church' && kind !== 'doc' && kind !== 'bienban' && NOTE[code]) || CHURCH[code] || OTHER
}

/** The notes a stopped saveMany did not write (held or changed first, then the ones not reached); [] for any other error. */
export function manyLeft(e: unknown): string[] {
  const m = /cm:(note_locked|note_changed)((?:\|[^|]*)*)$/.exec(e instanceof Error ? e.message : '')
  return m?.[2] ? m[2].slice(1).split('|') : []
}

/** A saveMany error: when note_locked names fewer notes than were sent, some were already saved (docs/plans/plan-3.md decision 6).
 *  `button` is the button that finishes the save on that page (the visit form has only Lưu, T-182 note 2). */
export function plainManyError(e: unknown, total: number, button = 'Thử lại'): Plain {
  const m = /cm:(note_locked|note_changed)((?:\|[^|]*)*)$/.exec(e instanceof Error ? e.message : '')
  const left = manyLeft(e)
  // Nothing written: note_locked names the held note first, then the ones not reached; only the first is open elsewhere.
  if (left.length >= total && m![1] === 'note_locked') return plainError(new Error(`cm:note_locked|${left[0]}`), 'note')
  // Nothing written: main names the note changed outside first, then the rest of the batch (gop-y-1 decision 6).
  if (left.length >= total && m![1] === 'note_changed') return { text: `Chưa có gì thay đổi. Ghi chú ${noteName(left[0])} vừa được sửa bên ngoài ứng dụng. Ứng dụng đã đọc lại bản mới. Hãy xem lại rồi bấm ${button}.`, retry: true }
  if (!left.length || left.length >= total) return plainError(e, 'note')
  // note_changed: main names the changed note first, then the ones not reached.
  if (m![1] === 'note_changed') return { text: `Đã lưu một phần. Ghi chú ${noteName(left[0])} vừa được sửa bên ngoài ứng dụng nên ứng dụng dừng lại. Các tệp đã lưu vẫn được giữ. Hãy xem lại rồi bấm ${button} để làm nốt.`, retry: true }
  // Only the first note left is held; the others were not reached (the T-181 rule), so only it is named (gop-y-1 decision 6).
  return { text: `Đã lưu một phần. Một chương trình khác đang mở ${noteName(left[0])}, nên còn ${left.length} ghi chú chưa được lưu. Hãy đóng chương trình đó rồi bấm ${button} để làm nốt.`, retry: true }
}

/** An open form whose note cannot be read right now: the typed text stays, Lưu is off until it reads again. */
export const UNREADABLE_NOW: Plain = { text: 'Ứng dụng đang không đọc được ghi chú này. Chữ bạn gõ vẫn còn. Nút Lưu sẽ dùng lại được khi ghi chú đọc được; nếu chờ lâu, hãy xem ghi chú trong Obsidian.', retry: false }

/** An end date before the start of the entry it closes (T-121 finding 3): Rời gia đình, Đổi Chi phái, Đổi Trưởng Chi phái. */
export const EARLY_END = (since: string): Plain => ({ text: `Ngày này sớm hơn ngày bắt đầu (từ ${since}). Hãy gõ một ngày từ ${since} trở về sau.`, retry: false })

/** A Chi phái date earlier than the latest date in a family's Chi phái history (gop-y-1 decision 14): Thêm gia đình, and with
 *  `pick` false the family page's Đổi Chi phái and Sửa, which have no tick to undo (T-333). */
export const EARLY_MOVE = (family: string, since: string, pick = true): Plain =>
  ({ text: `Ngày này sớm hơn ngày ghi gần nhất trong lịch sử Chi phái của ${family} (${since}). Hãy gõ một ngày từ ${since} trở về sau${pick ? ', hoặc bỏ chọn gia đình đó' : ''}.`, retry: false })

/** Family `Sửa` has no date box: a Chi phái it cannot start this month is sent to `Đổi Chi phái`, which has one (T-342). */
export const EARLY_MOVE_EDIT = (family: string, since: string): Plain =>
  ({ text: `Lịch sử Chi phái của ${family} có ngày ${since}, sau tháng này, nên ở đây không chọn được Chi phái. Hãy để ô Chi phái là "Chưa có Chi phái", rồi bấm Đổi Chi phái trên trang gia đình và gõ một ngày từ ${since} trở về sau.`, retry: false })

/** A name change whose file rename stopped after `ho_ten` was saved (T-83 finding 1): say what was saved and that Thử lại finishes it. */
/** `label`: what was saved, `Tên` for a family or Chi phái (T-107). */
export function plainRenameError(e: unknown, label = 'Họ tên'): Plain {
  const m = /cm:(\w+)((?:\|[^|]*)*)$/.exec(e instanceof Error ? e.message : '')
  const notes = m?.[2] ? m[2].slice(1).split('|').map(noteName).join(', ') : null
  const head = `Đã lưu một phần. ${label} mới đã được lưu, nhưng tên tệp và các liên kết vẫn là tên cũ`
  if (m?.[1] === 'links_not_fixed') return plainError(e, 'note')
  if (m?.[1] === 'note_locked') return { text: `${head}, vì một chương trình khác đang mở ${notes ?? 'một ghi chú trong Hội Thánh'}. Hãy đóng chương trình đó rồi bấm Thử lại để làm nốt.`, retry: true }
  if (m?.[1] === 'note_changed') return { text: `${head}, vì một ghi chú vừa được sửa bên ngoài ứng dụng. Hãy xem lại rồi bấm Thử lại để làm nốt.`, retry: true }
  if (m?.[1] === 'exists') return { text: `${head}, vì đã có một ghi chú mang tên mới. Hãy sửa ${label.toLowerCase()} (hoặc thêm một chữ ngắn để phân biệt) rồi bấm Lưu.`, retry: false }
  return { text: `${head}. Hãy bấm Thử lại để làm nốt; nếu vẫn lỗi, hãy đóng rồi mở lại ứng dụng.`, retry: true }
}
// Lịch phục vụ (plan 10a "New error codes"; docs/plans/error-codes.md): a roster file the app only reads, never writes.
export const ROSTER_BROKEN = (file: string): Plain => ({ text: `Đầu tệp ${file} (phần giữa hai dòng ---) bị lỗi nên ứng dụng chỉ đọc, không ghi. Hãy mở trong Obsidian và sửa.`, retry: false })
export const ROSTER_TABLE = (buoi: string, file: string): Plain => ({ text: `Bảng ${buoi} trong ${file} có số cột khác với cách đặt lịch, nên ứng dụng chỉ đọc bảng này. Hãy sửa dòng tiêu đề bảng trong Obsidian.`, retry: false })
export const ROSTER_NEWER: Plain = { text: 'Tệp lịch này do một bản ứng dụng mới hơn tạo. Hãy cập nhật ứng dụng.', retry: false }
export const ROSTER_NOT_OURS = (file: string): Plain => ({ text: `Tệp ${file} trong thư mục Lịch phục vụ không do ứng dụng tạo nên ứng dụng không ghi vào. Hãy chuyển nó ra chỗ khác.`, retry: false })
// The import page (T-415): a question, not an error; and a file with no date column.
export const ROSTER_IMPORTED = (ngay: string): Plain => ({ text: `Tệp này đã được nhập ngày ${ngay}. Nhập lại sẽ thêm một lần nữa.`, retry: false })
export const ROSTER_NO_TABLE: Plain = { text: 'Không thấy bảng có cột ngày trong tệp này. Hãy chọn tệp khác.', retry: false }
// The setup steps (T-410); rows in docs/plans/error-codes.md.
export const ROSTER_COUNT: Plain = { text: 'Số người phải từ 1 đến 50.', retry: false }
export const ROSTER_SITTINGS: Plain = { text: 'Số lễ phải từ 1 đến 12.', retry: false }
export const ROSTER_NAME: Plain = { text: 'Tên phải có từ 1 đến 120 chữ.', retry: false }
