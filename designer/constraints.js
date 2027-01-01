import {keepouts,inKeepout} from './fittings.js?v=12';
import {fromOriginal,sample,thick,inside,position,axes,outline,ribSections,holesOf,plus,mul,minus,mix,len,dist,clamp,segment} from './surface.js';
export function fail(s){throw new Error(s)}
export const types={hole:'轻量孔',rib:'加强筋',plate:'字牌',block:'禁开区',note:'批注',fit:'装配提案'};
export function title(t){return t.name||types[t.kind]}
function boundaryPoints(g,step=1.1){
 const pts=[];
 g.forEach((p,i)=>{const q=g[(i+1)%g.length],n=Math.ceil(dist(p,q)/step);for(let j=0;j<n;j++)pts.push(mix(p,q,j/n))});
 return pts
}
const circle=g=>{
 const c=mul(g.reduce((v,p)=>plus(v,p),g[0].map(()=>0)),1/g.length);
 return {c,r:Math.max(...g.map(p=>dist(c,p)))};
};
function shape(b,g,tag,id){
 const edge=boundaryPoints(g),world=edge.map(q=>position(b,q,0));
 return {edge,g,tag,id,world,...circle(world)};
}
function gap(a,b,req){
 if(dist(a.c,b.c)>a.r+b.r+req)return Infinity;
 if(a.edge.some(q=>inside(q,b.g))||b.edge.some(q=>inside(q,a.g)))return 0;
 let res=Infinity;
 for(const p of a.world){
  for(let j=0;j<b.world.length;j++){
   const q=b.world[j],u=p[0]-q[0],v=p[1]-q[1],w=p[2]-q[2];
   res=Math.min(res,u*u+v*v+w*w)
  }
 }
 return Math.sqrt(res)
}
export function assess(b,doc){
 const edits=doc.items.filter(t=>{
  if(t.off)return false;
  if(t.kind==='hole'&&t.origin&&t.shape==='profile'&&t.rows*t.cols===1&&t.angle===0){
   const original=fromOriginal(b,t.origin);
   if(Math.abs(t.size-original.size)<.0001&&dist(t.uv,original.uv)<.0001)return false;
  }
  return true
 }),settings=doc.rules;
 const removed=new Set([...doc.hidden,...edits.map(t=>t.origin).filter(Boolean)]);
 let warnings=[],issues=[],holes=[],ribs=[],plates=[],walls=[],zones=[],skipped=[],thin=Infinity;
 let originalH=b.holes.map((h,i)=>removed.has('h:'+i)?null:shape(b,h.path,'原孔 '+String(i+1).padStart(2,'0'))).filter(Boolean);
 let replaced=b.originals.filter((_,i)=>removed.has('r:'+i));
 const origAt=q=>replaced.find(r=>inside(q,r.edge));
 const baseAt=q=>{const r=origAt(q);return r?(r.kind==='plate'?5.5:b.thickness):thick(b,q)};
 const locked=(q,extra=true)=>{
  if(sample(b,q)[3]<2.92)return true;
  if(extra&&settings.buffer>0)for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   if(sample(b,plus(q,[Math.cos(a)*settings.buffer,Math.sin(a)*settings.buffer]))[3]<2.92)return true
  }
  return false
 };
 const reserved=keepouts(b,doc.mount);
 const safety=(s,points,avoidRibs=false)=>{
  for(const w of s.world){
   const reason=inKeepout(reserved,w);
   if(reason)return '进入'+reason;
  }
  for(const p of points){
   if(locked(p))return '触及锁座、转轴、口沿或未授权面';
   if(zones.some(z=>inside(p,z.g)))return '进入自设禁开区';
   const d=baseAt(p);
   if(d<settings.wall-.015)return '局部壁厚低于设定值';
   if(avoidRibs&&d>b.thickness+.42)return '与原筋或原字牌相交';
  }
  for(const z of zones)if(gap(z,s,.55)<.55)return '与禁开区相交';
  return null
 };
 const noteMin=pts=>{for(const p of pts)thin=Math.min(thin,baseAt(p))};
 for(const t of edits){
  if(t.kind==='block')zones.push(shape(b,outline(t).map(axes(b,t.uv,t.angle).map),title(t),t.id));
 }
 const conflict=(s,others,limit)=>{
  for(const p of others)if(gap(s,p,limit+.15)<limit+.065)return '距'+p.tag+'不足 '+limit+' mm';
  return null
 };
 for(const t of edits){
  try{
   if(t.kind==='rib'){
    if(t.path.length<2||t.path.length>120||t.path.some((p,j)=>j&&dist(p,t.path[j-1])<.8))fail('相邻控制点间距过小');
    const r=ribSections(b,t,1.35),w=t.width/2;
    for(let j=1;j<r.length;j++){
     const d=dist(r[j].side,r[j-1].side);
     if(d*w>dist(r[j-1].p,r[j].p)*1.5)fail('弯折太急，请拉开控制点或减小筋宽');
    }
    const poly=r.map(a=>a.at(-w)).concat(r.map(a=>a.at(w)).reverse());
    const g=shape(b,poly,title(t),t.id);
    const probes=r.flatMap(a=>[a.p,a.at(-w),a.at(w)]);
    const reason=safety(g,probes)||conflict(g,originalH,settings.ribGap);
    if(reason)fail(reason);
    noteMin(probes);ribs.push({t,g});
   }
   if(t.kind==='plate'){
    const m=axes(b,t.uv,t.angle).map;
    const g=shape(b,outline(t).map(m),title(t),t.id);
    const probes=[t.uv,...g.edge];
    const reason=safety(g,probes)||conflict(g,originalH,settings.ribGap)||conflict(g,plates.map(p=>p.g),.5);
    if(reason)fail(reason);
    if(t.engrave&&t.depth>t.height-.18)fail('凹字深度应比台高至少少 0.18 mm');
    if(!t.glyphs?.length&&t.text.trim())fail('文字未生成，请换用本机已安装的字体');
    if(t.glyphs)for(const g0 of t.glyphs)for(const p of g0)if(!inside(p,outline(t,-.48)))fail('文字超出牌面，请减小字号或增大字牌');
    noteMin(probes);plates.push({t,g})
   }
  }catch(e){issues.push(title(t)+' · '+e.message)}
 }
 const obstacles=[...ribs,...plates].map(x=>x.g);
 for(const {t,g} of plates){
  const reason=conflict(g,ribs.map(p=>p.g),.3);
  if(reason)issues.push(title(t)+' · '+reason);
 }
 for(const t of edits.filter(t=>t.kind==='hole')){
  try{
   const list=holesOf(b,t);
   let valid=0;
   for(const t0 of list){
    if(t.skip?.includes(t0.id)){skipped.push({id:t.id,index:t0.id,why:'手动屏蔽'});continue}
    const p=shape(b,t0.poly,title(t),t.id);
    let probes=[...p.edge,t0.uv,...p.edge.filter((_,i)=>!(i%2)).map(q=>mix(q,t0.uv,.5))];
    let why=safety(p,probes,true);
    // A few native vents sit at a thick transition. A concentric reduction
    // can keep that transition intact. Require every adjacent original
    // triangle to survive the boolean, in addition to the standard guards.
    if(why==='与原筋或原字牌相交'&&t.origin&&t.shape==='profile'&&list.length===1&&t.angle===0){
     const native=b.holes[+t.origin.slice(2)],ref=fromOriginal(b,t.origin);
     if(t0.size<ref.size&&dist(t0.uv,native.uv)<.0001&&p.edge.every(q=>inside(q,native.path))){
      why=safety(p,probes,false);t0.retainRim=true;
     }
    }
    why=why||conflict(p,obstacles,settings.ribGap)||conflict(p,originalH,settings.gap)||conflict(p,holes.map(h=>h.g),settings.gap);
    if(why){
     if(list.length===1)fail(why);
     skipped.push({id:t.id,index:t0.id,why});continue
    }
    valid++;noteMin(probes);holes.push({t:t0,g:p});
   }
   if(!valid)fail('阵列全部被屏蔽，请调整位置、大小或间距');
  }catch(e){issues.push(title(t)+' · '+e.message)}
 }
 if(skipped.length)warnings.push('跳过 '+skipped.length+' 个阵列位置');
 if(holes.length>160)issues.push('单个方案最多新增 160 孔');
 return {removed,issues,skipped,warnings,ribs,holes,plates,thin,baseAt};
}
