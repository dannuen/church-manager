// first-Sunday round first, then the other Sundays. mode: none=one plain round; skip=only what Dan said; count=a first Sunday always counts as the turn
const sundays=y=>{const o=[];for(let d=new Date(y,0,1,12);d.getFullYear()===y;d=new Date(y,d.getMonth(),d.getDate()+1,12))if(!d.getDay())o.push(d);return o};
function run(y,n,mode,st){const ds=sundays(y),F=ds.map(d=>d.getDate()<=7),P=[...Array(n).keys()],out=[];let q=st.q,fq=st.fq,skips=0;
 const to=(a,p)=>a.filter(x=>x!==p).concat(p);
 if(mode!=='none'){let prev=-1;ds.forEach((d,i)=>{if(F[i]){const p=fq.find(p=>p!==prev);out[i]=p;fq=to(fq,p);prev=p}})}
 const done=new Set();
 ds.forEach((d,i)=>{if(mode==='none'){out[i]=q[0];q=to(q,q[0]);return}
  if(F[i]){if(mode==='count'&&!done.has(i))q=to(q,out[i]);return}
  let nx=i+1;while(nx<ds.length&&!F[nx])nx++;
  const last=i?out[i-1]:st.last;
  for(let g=0;g<3*n;g++){const p=q.find(p=>p!==last);           // not two weeks running: waits, keeps the turn
   if(nx<ds.length&&p===out[nx]&&!done.has(nx)){q=to(q,p);done.add(nx);skips++;continue}   // Dan: skip, the first Sunday is the turn
   if(nx===i+1&&p===out[nx]){const r=q.find(x=>x!==last&&x!==out[nx]);out[i]=r;q=to(q,r);break}
   out[i]=p;q=to(q,p);break}});
 return{out,F,skips,st:{q,fq,last:out[out.length-1]}}}
for(const n of [6,8,9,10,12])for(const mode of ['none','skip','count']){let st={q:[...Array(n).keys()],fq:[...Array(n).keys()],last:-1},ts=0,tm=0,fs=0,fz=0,con=0,sk=0,Y=40;const all=Array(n).fill(0),fa=Array(n).fill(0);
 for(let y=2026;y<2026+Y;y++){const prev=st.last,r=run(y,n,mode,st);st=r.st;sk+=r.skips;const t=Array(n).fill(0),f=Array(n).fill(0);r.out.forEach((p,i)=>{t[p]++;all[p]++;if(r.F[i]){f[p]++;fa[p]++}if(i?r.out[i-1]===p:prev===p)con++});const s=Math.max(...t)-Math.min(...t);ts+=s;tm=Math.max(tm,s);fs=Math.max(fs,Math.max(...f)-Math.min(...f));fz+=f.filter(x=>!x).length}
 console.log(n,'người',mode.padEnd(5),'| tổng/năm chênh tb',(ts/Y).toFixed(1),'max',tm,'| đầu tháng chênh max',fs,'| người-năm không có đầu tháng',fz,'| hai tuần liền',con,'| skip/năm',(sk/Y).toFixed(1),'| 40 năm chênh',Math.max(...all)-Math.min(...all),'/',Math.max(...fa)-Math.min(...fa))}
