// T-153 check. Run: npx tsx evidence/T-153/throw-on-screen.ts
// If the core guard throw ever reached a page, savePerson's catch gives it to plainError(e, 'note').
// This prints the sentence the pastor would see: it must be plain words, never "cm:early_end".
import { plainError } from '../../src/shared/errors'
const p = plainError(new Error('cm:early_end'), 'note')
console.log(JSON.stringify(p))
process.exit(/cm:|early_end/.test(p.text) ? 1 : 0)
