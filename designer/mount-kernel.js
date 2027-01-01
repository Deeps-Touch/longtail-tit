import {plus,minus,mul,dot,unit,mix,cross,clamp,rot,dist} from './surface.js';
import {validateParts,fitTitle,activePart,side,station,fittingFrame,isEar,isSlot,isBand,weight,smooth,slotShape,cutSlot} from './fittings.js?v=14';
import {changeBlade} from './blade.js?v=14';
const fail=why=>{throw Error(why)};
function moveArc(b,k,p,q){
 const {rail,ids,profile}=b.fittings[k],last=rail.at(-1)[0];
 const pos=new Map();
 for(const [i,t,depth] of ids){
  const index=Math.floor(t),r=mix(rail[index],rail[index+1],t-index);
  const w=weight(r[0],p,last)*(1-smooth((depth-2)/Math.max(p.depth-2,1)));
  if(w<=1e-10)continue;
  const d=mul(minus(mul(unit(r.slice(7,10)),p.pull),mul(unit(r.slice(4,7)),p.inset)),w);
  if(profile&&depth===0)pos.set(i,d);
  if(p.pull||p.inset)q.move(i,plus(q.get(i),d));
 }
 if(profile&&(p.outer!==.30||p.inner!==.30)){
  for(let j=0;j<profile.length;j++){
   const ids=profile[j],w=weight(rail[j][0],p,last);
   if(!w)continue;
   for(const outer of [true,false]){
    const r=outer?p.outer:p.inner;
    if(r===.30)continue;
    const at=a=>ids[outer?a:7-a],v=a=>q.orig(at(a));
    const n=unit(minus(v(3),v(4))),c=plus(v(3),mul(n,.30)),d=unit(minus(v(0),c));
    for(let i=0;i<=3;i++){
     let a=i*Math.PI/6;
     // An exact corner uses distinct collinear samples on the two flats,
     // so the handoff to a neighbouring rounded section stays manifold.
     let value=r>0?plus(c,plus(mul(d,r*(1-Math.sin(a))),mul(n,r*(Math.cos(a)-1)))):
       i===0?v(0):i===1?c:i===2?minus(c,mul(n,.15)):v(3);
     let id=at(i);
     q.move(id,plus(mix(v(i),value,w),pos.get(id)||[0,0,0]))
    }
   }
  }
 }
}
// Shoot in the measured slot frame. Both sheets must continue beyond the
// requested cutting contour by the user's material allowance.
function checkSupport(k,p,patch){
 const rim=slotShape(k,p,p.land);
 let min=Infinity;
 for(let i=0;i<rim.length;i++){
  const a=rim[i],c=rim[(i+1)%rim.length],n=Math.ceil(dist(a,c)/.35);
  for(let j=0;j<n;j++){
   const [x,y]=mix(a,c,j/n),zs=[];
   for(const [v0,v1,v2] of patch){
    const [x0,y0,z0]=v0,[x1,y1,z1]=v1,[x2,y2,z2]=v2;
    if(x<Math.min(x0,x1,x2)-1e-6||x>Math.max(x0,x1,x2)+1e-6||y<Math.min(y0,y1,y2)-1e-6||y>Math.max(y0,y1,y2)+1e-6)continue;
    const D=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);
    if(Math.abs(D)<1e-10)continue;
    const u=((y1-y2)*(x-x2)+(x2-x1)*(y-y2))/D,v=((y2-y0)*(x-x2)+(x0-x2)*(y-y2))/D;
    if(u< -1e-5||v< -1e-5||u+v>1.00001)continue;
    const z=u*z0+v*z1+(1-u-v)*z2;
    if(!zs.some(h=>Math.abs(h-z)<.00008))zs.push(z);
   }
   if(zs.length!==2||Math.max(...zs.map(Math.abs))>9.5||Math.abs(zs[0]-zs[1])<2.5)fail(fitTitle[k]+' · 不满足孔边留料，请向锁座内移或缩小孔');
   min=Math.min(min,Math.abs(zs[0]-zs[1]))
  }
 }
 return min
}
function slot(b,k,p,q,mount){
 const aux=b.fittings[k],frame=fittingFrame(b,k),h=station(k),u=h+p.u,y=p.v,other=activePart(b,mount,side(k)+(h<0?1:0));
 if(Math.abs(u+h-other.u)-(other.length+p.length)/2<Math.max(other.land,p.land))fail(fitTitle[k]+' · 与相邻锁孔间距不足');
 const cut=cutSlot(b,k,p);
 const patch=[],cur=new Set(aux.wall),saved=new Map();
 const get=i=>{if(!saved.has(i))saved.set(i,frame.local(q.orig(i)));return saved.get(i)};
 for(const seal of aux.seals){
  const middle=cut?q.put(seal.xyz):null,a=seal.loop;
  for(let j=0;j<a.length;j++){
   let i=a[j],n=a[(j+1)%a.length];
   patch.push([get(i),get(n),frame.local(seal.xyz)]);
   if(cut)q.tri(i,n,middle)
  }
 }
 if(cut)for(let j of cur)q.drop(j);
 for(const j of aux.near){
  if(cur.has(j))continue;
  const pts=[get(b.F[j*3]),get(b.F[j*3+1]),get(b.F[j*3+2])];
  patch.push(pts);
  if(!cut||pts.every(v=>v[2]>10)||pts.every(v=>v[2]<-10))continue;
  const xy=pts.map(([x0,y0])=>rot([x0-u,y0-y],-p.angle*Math.PI/180));
  if([0,1].some(axis=>{
   let limit=(axis?p.width:p.length)/2+.09;
   return xy.every(v=>v[axis]>limit)||xy.every(v=>v[axis]<-limit)
  }))continue;
  q.allow(j)
 }
 const support=checkSupport(k,p,patch);
 if(cut)q.slots.push({k,p,support});
 return support
}
export function prepareFittings(b,doc){
 const mount=validateParts(b,doc.mount);
 if(!Object.keys(mount).length)return null;
 const moved=new Uint8Array(b.n),allow=new Uint8Array(b.nf),drop=new Set(),added=[],faces=[],slots=[],support={};
 const V=b.V.slice(),orig=i=>[b.V[3*i],b.V[3*i+1],b.V[3*i+2]];
 const q={orig,slots,
  get(i){if(i<b.nAll)return [V[3*i],V[3*i+1],V[3*i+2]];const a=(i-b.nAll)*3;return added.slice(a,a+3)},
  put(v){const index=b.nAll+added.length/3;added.push(...v);return index},
  move(i,v){
   if(i>=b.n||i<0||!v.every(Number.isFinite))fail('该位置不允许变形');
   if(dist(v,orig(i))>6)fail('局部改变量过大');
   V.set(v,3*i);
   if(V[3*i]!==b.V[3*i]||V[3*i+1]!==b.V[3*i+1]||V[3*i+2]!==b.V[3*i+2])moved[i]=1
  },
  drop(i){if(drop.has(i))fail('两个局部编辑范围重叠');drop.add(i);allow[i]=1},
  allow(i){allow[i]=1},
  tri(i,j,k){faces.push(i,j,k)}
 };
 for(const [k,p] of Object.entries(mount)){
  if(k==='tongue')changeBlade(b,p,q);
  else if(isEar(k)||isBand(k))moveArc(b,k,p,q);
  else if(isSlot(k))support[k]=slot(b,k,p,q,mount)
 }
 const lock=b.lock.slice();let count=0,changed=0;
 for(let j=0;j<b.nf;j++){
  if(allow[j]||moved[b.F[3*j]]||moved[b.F[3*j+1]]||moved[b.F[3*j+2]]){
   if(lock[j])changed++;
   lock[j]=0;allow[j]=1
  }
  count+=lock[j]
 }
 const all=new Float32Array(V.length+added.length);
 all.set(V);all.set(added,V.length);
 return {V:all,drop,faces,slots,allow,guard:{...b,lock,count},budget:changed,support,keys:Object.keys(mount)}
}
