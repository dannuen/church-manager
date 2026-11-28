import { extractLinks as ex, renameLinks as rn, noteName as nn } from 'file:///F:/Church%20Manager%20App/src/core/links.ts'
const BS = String.fromCharCode(92)
const t = `[[Người${BS}Lê Thị B]]`
console.log('extract backslash', JSON.stringify(ex(t)))
console.log('rename backslash', JSON.stringify(rn(t, 'Lê Thị B', 'C')))
console.log('noteName backslash', JSON.stringify(nn(`Người${BS}Lê Thị B.MD`)))
