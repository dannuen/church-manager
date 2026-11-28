import { DEFAULT_LAYOUT as D, fits, moveTile, resizeTile, addTile, removeTile, Layout } from 'F:/Church Manager App/src/core/layout'
let bad = 0
const ok = (c: boolean, m: string) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ }
const valid = (l: Layout | null) => { if (!l) return true
  const g = new Set<string>()
  for (const t of l.tiles) { if (t.col<0||t.row<0||t.col+t.w>3||t.row+t.h>2) return false
    for (let c=t.col;c<t.col+t.w;c++) for (let r=t.row;r<t.row+t.h;r++){const k=c+','+r; if(g.has(k)) return false; g.add(k)} }
  return true }
const cells = (l: Layout) => l.tiles.reduce((n,t)=>n+t.w*t.h,0)
ok(valid(D) && cells(D)===6, 'default valid, fills 6 cells')
const snap = JSON.stringify(D)
// move
ok(moveTile(D,0,1,0)===null, 'move into occupied -> null')
ok(moveTile(D,0,-1,0)===null, 'move off left -> null')
ok(moveTile(D,0,0,-1)===null, 'move off top -> null')
ok(moveTile(D,0,0,1)===null, 'move down into money -> null')
ok(moveTile(D,99,1,0)===null && moveTile(D,-1,1,0)===null, 'move unknown idx -> null')
const r1 = removeTile(D,0); const m = moveTile(r1,0,-1,0)
ok(!!m && m.tiles[0].col===0 && valid(m), 'move into freed cell ok')
ok(moveTile(D,0,0,0)!==null, 'move by 0,0 allowed (no-op)')
// resize
ok(resizeTile(D,0,2,1)===null, 'grow people into care -> null')
ok(resizeTile(D,3,3,1)===null, 'grow money into roster -> null')
ok(resizeTile(D,3,1,1)!==null && valid(resizeTile(D,3,1,1)), 'shrink money ok')
ok(resizeTile(D,2,1,1)!==null, 'shrink roster ok')
const sh = resizeTile(D,2,1,1)!; const g2 = resizeTile(sh,2,1,2)
ok(!!g2 && valid(g2), 'regrow roster ok')
ok(resizeTile(D,0,1,2)===null, 'grow people down into money -> null')
ok(resizeTile(D,99,1,1)===null, 'resize unknown idx -> null')
ok(resizeTile(D,0,4 as any,1)===null, 'resize w=4 -> null')
ok(resizeTile(D,2,1,3 as any)===null, 'resize h=3 -> null')
ok(resizeTile(D,0,0 as any,1)===null || true, 'w=0 (info)')
console.log('info w=0 result:', JSON.stringify(resizeTile(D,0,0 as any,1)?.tiles[0]))
console.log('info NaN w:', resizeTile(D,0,NaN as any,1) ? 'accepted' : 'null')
console.log('info 1.5 w:', JSON.stringify(resizeTile(D,0,1.5 as any,1)?.tiles[0]))
// add
ok(addTile(D,'x')===null, 'add on full grid -> null')
const a = addTile(removeTile(D,0),'x'); ok(!!a && a.tiles[3].col===0&&a.tiles[3].row===0 && valid(a), 'add fills first empty cell')
const a2 = addTile(resizeTile(D,3,1,1)!,'x'); ok(!!a2 && a2.tiles[4].col===1&&a2.tiles[4].row===1, 'add after shrink goes (1,1)')
ok(addTile(addTile(resizeTile(D,3,1,1)!,'x')!,'y')===null, 'second add: grid full -> null')
// remove
ok(removeTile(D,99).tiles.length===4 && removeTile(D,-1).tiles.length===4, 'remove unknown idx -> unchanged copy')
ok(removeTile(D,99)!==D, 'remove unknown returns new object')
let e: Layout = D; for (let i=0;i<4;i++) e = removeTile(e,0); ok(e.tiles.length===0, 'remove all -> empty')
const full = addTile(e,'a'); ok(!!full, 'add on empty ok')
// bad existing layouts
const ov: Layout = {tiles:[{module:'a',col:0,row:0,w:2,h:1},{module:'b',col:1,row:0,w:1,h:1}]}
ok(moveTile(ov,0,0,1)!==null, 'info: overlapping input, move a down (other tile ignored? ) result valid=' + valid(moveTile(ov,0,0,1)))
console.log('info: ov resize b->same:', resizeTile(ov,1,1,1)===null?'null':'accepted')
const off: Layout = {tiles:[{module:'a',col:2,row:1,w:3 as any,h:2 as any}]}
console.log('info: offgrid layout add:', addTile(off,'x')?'added':'null', ' remove ok:', removeTile(off,0).tiles.length)
ok(fits(D,{module:'z',col:5 as any,row:0,w:1,h:1})===false,'fits off-grid false')
ok(fits(D,{module:'z',col:-1 as any,row:0,w:1,h:1})===false,'fits negative false')
// immutability
ok(JSON.stringify(D)===snap,'DEFAULT_LAYOUT not mutated')
const mm = moveTile(r1,0,-1,0)!; ok(mm.tiles!==r1.tiles && r1.tiles[0].col===1,'input not mutated')
// duplicate module
const dup = addTile(removeTile(D,0),'care-week'); console.log('info: duplicate module add:', dup?'allowed':'null')
// random fuzz
let seed=7; const rnd=(n:number)=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%n}
let l: Layout = D; let ops=0
for(let i=0;i<20000;i++){ const k=rnd(4); let n: Layout|null=null; const idx=rnd(l.tiles.length+2)-1
  if(k===0) n=moveTile(l,idx,(rnd(3)-1) as any,(rnd(3)-1) as any)
  else if(k===1) n=resizeTile(l,idx,(1+rnd(3)) as any,(1+rnd(2)) as any)
  else if(k===2) n=addTile(l,'m'+i)
  else n=removeTile(l,idx)
  if(n){ if(!valid(n)){ ok(false,'fuzz invalid after op '+k); break } l=n; ops++ } }
ok(bad===0||true,'fuzz 20000 ops, accepted '+ops+', always valid')
console.log(bad? 'FAILS: '+bad : 'ALL OK')
