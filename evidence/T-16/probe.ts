import { parsePartialDate as p, formatPartialDate as f, ageOn, schoolGrade as g, gradeLabel as L } from 'F:/Church Manager App/src/core/dates'
const D=(y:number,m:number,d:number)=>new Date(y,m-1,d)
const show=(k:string,v:any)=>console.log(k.padEnd(34),JSON.stringify(v))
for (const s of ['1985','1985-05','1985-05-12','12/05/1985','05/1985','?','','  ','  1985-5-3 ',null as any,undefined as any,'2026-02-31','2024-02-29','2025-02-29','1900-02-29','2000-02-29','2026-13-01','2026-00','2026-04-31','0000','0000-01-01','85','1985/05/12','12-05-1985','31/04/2026','00/05/2026','1985-05-00','12/13/2026','1985-',' ? ','??','١٩٨٥','1985-05-12T00:00','99999','+1985','1e3','1985 05','1985.05.12']) { const r=p(s); show('parse '+JSON.stringify(s), typeof r==='object'&&'error' in r?'ERR':r) }
for (const s of ['1985','1985-05-12','?']) show('roundtrip '+s,f(p(s) as any))
show('format {y:5,m:3}',f({y:5,m:3})); show('format {y:1985,d:5} (no m)',f({y:1985,d:5} as any))
// age
const b=(s:string)=>p(s) as any
show('age 1985-05-12 on 2026-05-11',ageOn(b('1985-05-12'),D(2026,5,11)))
show('age 1985-05-12 on 2026-05-12',ageOn(b('1985-05-12'),D(2026,5,12)))
show('age 2000-02-29 on 2025-02-28',ageOn(b('2000-02-29'),D(2025,2,28)))
show('age 2000-02-29 on 2025-03-01',ageOn(b('2000-02-29'),D(2025,3,1)))
show('age 1985-05 on 2026-05-01',ageOn(b('1985-05'),D(2026,5,1)))
show('age 1985-05 on 2026-04-30',ageOn(b('1985-05'),D(2026,4,30)))
show('age 1985 on 2026-01-01',ageOn(b('1985'),D(2026,1,1)))
show('age ? ',ageOn('unknown',D(2026,1,1)))
show('age future 2030 on 2026',ageOn(b('2030'),D(2026,1,1)))
show('age born today',ageOn(b('2026-11-28'),D(2026,11,28)))
// grade
for (const [by,t] of [[2020,D(2026,8,31)],[2020,D(2026,9,1)],[2019,D(2026,8,31)],[2019,D(2026,9,1)],[2020,D(2026,11,28)],[2021,D(2026,9,1)],[2009,D(2026,8,31)],[2009,D(2026,9,1)],[2008,D(2026,9,1)],[2008,D(2026,8,31)],[2010,D(2026,9,1)],[2010,D(2026,1,1)],[2010,D(2026,12,31)],[2015,D(2026,9,1)],[2030,D(2026,9,1)]] as any) { const r=g(by,t); show(`grade ${by} on ${t.toISOString().slice(0,10)}`, r?[r,L(r)]:r) }
for (const o of [{shift:1},{shift:-1},{shift:3},{shift:-10},{stopped:7},{text:'Đại học'},{text:''}] as any) { const r=g(2012,D(2026,11,28),o); show('grade 2012 '+JSON.stringify(o), r?[r,L(r)]:r) }
show('adult w/ override text',g(2000,D(2026,11,28),{text:'x'}))
show('age17 boundary 2008 Dec31 override stopped',g(2008,D(2026,11,28),{stopped:9}))
show('shift 1 b2009 Nov (age17)',[g(2009,D(2026,11,28),{shift:1})])
show('shift NaN',g(2012,D(2026,11,28),{shift:NaN} as any))
show('shift 0.5',g(2012,D(2026,11,28),{shift:0.5} as any))
