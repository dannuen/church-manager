import { parseNote, serializeNote } from 'F:/Church Manager App/src/core/note'
let bad=0
const ck=(n:string,c:boolean,x?:any)=>{console.log((c?'PASS ':'FAIL ')+n+(c?'':' => '+JSON.stringify(x)));if(!c)bad++}
const rt=(n:string,raw:string)=>{const p=parseNote(raw);ck('roundtrip '+n,!p.error&&serializeNote(p,{...p.data},p.body)===raw,serializeNote(p,{...p.data},p.body))}
const people=`---\nTên: Nguyễn Văn Ân\nSinh: 1990-05-04\nĐiện thoại: 0912345678 # zalo\nTag: [a, b]\nNhóm:\n  - "[[Thanh niên]]"\nGhi chú: 'có dấu: hai chấm'\n---\nThân bài\n\nDòng 2 [[Lê Thị Bích|Bích]]\n`
rt('LF',people); rt('CRLF',people.replace(/\n/g,'\r\n')); rt('BOM','\ufeff'+people)
rt('no frontmatter','chỉ có nội dung\n'); rt('empty',''); rt('empty fm','---\n---\nbody'); rt('no trailing nl','---\na: 1\n---\nx')
rt('NFD name', ('---\nTên: Nguyễn\n---\n').normalize('NFD'))
rt('hr in body',people+'\n---\nmore\n---\n')
// edits
let p=parseNote(people)
let o=serializeNote(p,{...p.data,'Tên':'Nguyễn Văn B'},p.body)
ck('edit keeps other lines',o===people.replace('Nguyễn Văn Ân','Nguyễn Văn B'),o)
o=serializeNote(p,{...p.data,Mới:'x'},p.body); ck('new key last, rest same',o===people.replace('---\nThân','Mới: x\n---\nThân'),o)
const {Sinh,...rest}=p.data as any; o=serializeNote(p,rest,p.body); ck('delete key',!o.includes('Sinh')&&o.includes('# zalo'),o)
o=serializeNote(p,p.data,'body mới'); ck('body change only',o===people.replace(/Thân bài[\s\S]*/,'body mới'),o)
const c=people.replace(/\n/g,'\r\n'); const pc=parseNote(c); o=serializeNote(pc,{...pc.data,'Tên':'X'},pc.body); ck('CRLF edit no lone LF',!/[^\r]\n/.test(o),o)
const pb=parseNote('\ufeff'+people); o=serializeNote(pb,{...pb.data,'Tên':'X'},pb.body); ck('BOM kept',o.startsWith('\ufeff---'))
o=serializeNote(null,{Tên:'Á'},'b'); ck('new note',o==='---\nTên: Á\n---\nb',o)
o=serializeNote(null,{},'b'); ck('new note empty data',o==='b',o)
// numbers
const pn=parseNote('---\nSĐT: 0912345678\nBig: 12345678901234567890\nHex: 0x1F\nEmpty:\nT: yes\n---\n'); o=serializeNote(pn,{...pn.data,X:1},pn.body); ck('number text kept',o.includes('0912345678')&&o.includes('12345678901234567890')&&o.includes('0x1F')&&o.includes('Empty:\n')&&o.includes('T: yes'),o)
o=serializeNote(pn,{...pn.data,SĐT:'0987'},pn.body); ck('number edited',o.includes('SĐT: 0987')||o.includes("SĐT: '0987'"),o)
// dates
const pd=parseNote('---\nSinh: 2020-01-02\nX: 2020-01-02T10:00:00Z\n---\n'); o=serializeNote(pd,{...pd.data,Y:1},pd.body); ck('date kept',o.includes('Sinh: 2020-01-02\n')&&o.includes('2020-01-02T10:00:00Z'),o)
// broken
for(const [n,r] of [['bad yaml','---\na: [1\n---\nx'],['unclosed','---\na: 1\nbody'],['alias','---\nt: *quan\n---\n'],['list top','---\n- a\n- b\n---\n'],['tab','---\na:\n\t- b\n---\n'],['scalar','---\njust text\n---\n'],['dup key','---\na: 1\na: 2\n---\n']] as const){const q=parseNote(r);let t=false;try{serializeNote(q,{},'')}catch{t=true};ck('broken '+n,!!q.error&&t,q.error)}
// edge
rt('only comments','---\n# c\n---\nx'); rt('trailing spaces on ---','---  \na: 1\n---  \nx'); rt('long',`---\na: ${'x'.repeat(5000)}\n---\n${'y'.repeat(100000)}`)
rt('anchors','---\na: &x 1\nb: *x\n---\n'); rt('multiline','---\na: |\n  l1\n  l2\nb: >\n  f\n---\n')
console.log('bad',bad)
