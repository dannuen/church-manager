const M = require('F:/Church Manager App/src/core/ministries.ts')
const d = { ban_nganh: [{ ten: '[[Thiếu niên]]', tu: '2020' }, { ten: '[[Thanh niên]]', vai: 'Thư ký', tu: '2025' }] }
console.log('move into a ministry already joined:', JSON.stringify(M.moveMinistry(d, 'Thiếu niên', 'Thanh niên', '2026-12').ban_nganh))
