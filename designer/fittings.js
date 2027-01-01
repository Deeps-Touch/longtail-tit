// Assembly parameters in millimetres, in the measured local frame of a single part.
// UI permissions are session-only. Stored projects contain values, never unlock flags.
import {plus,minus,mul,mix,dot,unit,cross,len,clamp,rot} from './surface.js';
export const fitTitle={tongue:'锁舌',rightEar:'A 侧耳后',leftEar:'B 侧耳后',rightCrown:'A 侧前沿',leftCrown:'B 侧前沿',neck:'后颈口沿',right0:'A1 锁孔',right1:'A2 锁孔',left0:'B1 锁孔',left1:'B2 锁孔'};
export const fitKeys=b=>Object.keys(fitTitle).filter(key=>b?.fittings?.[key]);
export const isEar=k=>k.endsWith('Ear'),isSlot=k=>/[01]$/.test(k),side=k=>k.startsWith('right')?'right':'left',station=k=>k.endsWith('1')?10.5:-10.5;
export const isBand=k=>k==='neck'||k.endsWith('Crown');
export const kindOf=k=>isBand(k)?'band':isEar(k)?'arc':isSlot(k)?'bore':'blade';
export const numberRanges={
 blade:{lower:[-1,2.1,.05],pitch:[-6,6,.1],shift:[-1.6,1.6,.05],width:[45,51,.1],reach:[12,19,.05],shoulder:[6.5,11,.05],center:[3,5.5,.05],sides:[2.4,4.5,.05],fall:[0,1.2,.05],band:[3,14,.1],bow:[1,3.3,.05],planR:[.25,3,.05],edgeR:[.1,.75,.05],noseR:[.1,.85,.05]},
 band:{start:[0,95,.5],finish:[5,100,.5],blend:[1,12,.5],outer:[0,.7,.05],inner:[0,.7,.05]},
 arc:{pull:[-1.5,3,.05],inset:[-1.5,2,.05],station:[10,97,.5],span:[7,58,.5],feather:[.15,.95,.05],depth:[8,17,.5],outer:[0,.7,.05],inner:[0,.7,.05]},
 bore:{u:[-5,5,.05],v:[-3,4,.05],angle:[-90,90,.5],length:[2.4,10,.05],width:[2.4,7,.05],r:[0,3.5,.05],safe:[3,55,.5],land:[1.2,4,.1]}
};
export const edgeFlags={blade:['planL','planH','topL','topH','backL','backH','noseTop','noseBack'],band:[],arc:[],bore:['c0','c1','c2','c3']};
export function neutral(b,k){
 if(k==='tongue'){
  const hy=b.key==='hy';
  return {...(hy?{hardL:false,hardH:false}:{}),lower:0,pitch:0,shift:0,width:48.1,reach:15.754,shoulder:8.83,center:hy?4.40:3.50,sides:hy?3.30:3.50,fall:0,band:7.5,bow:2.25226,planR:1.55,edgeR:.20,noseR:.25,planL:true,planH:true,topL:true,topH:true,backL:true,backH:true,noseTop:false,noseBack:false}
 }
 if(isBand(k))return {start:0,finish:100,blend:4,outer:.30,inner:.30};
 if(isEar(k))return {pull:0,inset:0,station:43,span:40,feather:.7,depth:14,outer:.30,inner:.30};
 return {u:0,v:0,angle:0,length:5.8,width:3.6,r:1.8,safe:7.6,land:1.5,c0:true,c1:true,c2:true,c3:true}
}
export const isDifferent=(b,k,p)=>Object.entries(neutral(b,k)).some(([a,x])=>p?.[a]!=null&&p[a]!==x);
export const activePart=(b,m,k)=>({...neutral(b,k),...m?.[k]});
export function validateParts(b,mount={}){
 if(!mount||typeof mount!=='object'||Array.isArray(mount))throw Error('装配参数格式错误');
 const allowed=fitKeys(b),out={};
 for(const [k,t] of Object.entries(mount)){
  if(!allowed.includes(k))throw Error('该基准没有对应的装配区');
  if(!t||typeof t!=='object'||Array.isArray(t))throw Error('装配参数不完整');
  const p=neutral(b,k),kind=kindOf(k);
  for(const [a,x] of Object.entries(t)){
   if(!Object.hasOwn(p,a))throw Error('不支持的装配参数');
   if(typeof p[a]==='boolean'){if(typeof x!=='boolean')throw Error('边线状态无效')}
   else{
    const r=numberRanges[kind][a];
    if(!Number.isFinite(x)||x<r[0]-1e-8||x>r[1]+1e-8)throw Error(fitTitle[k]+' · 尺寸超出局部可调范围');
   }
   p[a]=x
  }
  if(isBand(k)&&p.finish-p.start<5)throw Error('选边范围需至少保留整段长度的 5%');
  if(isEar(k)&&!b.fittings[k].profile&&(p.inner!==.30||p.outer!==.30))throw Error('该壳没有可逐边恢复的原始截面');
  if(isSlot(k)&&(p.width>p.length||slotShape(k,p).some(([x,y])=>Math.hypot(x-p.u-station(k),y-p.v)>p.safe+1e-6)))throw Error(fitTitle[k]+' · 总长需不小于孔宽，安全半径需覆盖孔形');
  if(isDifferent(b,k,p))out[k]=p
 }
 return out
}
export const rev276={tongue:{lower:.85,pitch:1.4,fall:.50,band:7.5,center:4.35,sides:2.85},rightEar:{pull:1.05,inset:.35,station:42.5,span:40,feather:.70,depth:14}};
export const rev277={tongue:{...rev276.tongue,hardL:true,hardH:true},rightEar:{...rev276.rightEar}};
export const rev278={tongue:{...rev277.tongue},rightEar:{...rev277.rightEar},leftEar:{...rev277.rightEar}};
export const revisionData=d=>d?.revision==='278'?rev278:d?.revision==='277'?rev277:d?.revision==='276'?rev276:null;
export function fittingFrame(b,k){
 const a=b.anchors[k==='tongue'?k:side(k)];
 let [u,v,z]=a.basis.map(r=>[...r]);z=mul(z,-1);
 if((b.key==='zl'||b.key==='hz')&&side(k)==='right')v=mul(v,-1);
 let center=k==='tongue'?plus(a.xyz,mul(v,-7.875)):[...a.xyz];
 const global=([x,y,w])=>plus(center,plus(mul(u,x),plus(mul(v,y),mul(z,w))));
 const local=p=>{const r=minus(p,center);return [dot(r,u),dot(r,v),dot(r,z)]};
 return {u,v,z,center,global,local,hand:dot(cross(u,v),z)>0?1:-1};
}
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export const weight=(s,p,total)=>p.start!=null?Math.min(smooth((s-p.start*total/100)/p.blend),smooth((p.finish*total/100-s)/p.blend)):Math.min(smooth(s/4),smooth((total-s)/4),smooth((p.span-Math.abs(s-p.station))/(p.span*p.feather)));
export function earLine(b,k,p,displaced=true){
 const arr=b.fittings[k].rail;
 return arr.map(row=>{
  const pos=row.slice(1,4),out=row.slice(4,7),into=row.slice(7,10),factor=weight(row[0],p,arr.at(-1)[0]);
  const adj=displaced?plus(pos,mul(minus(mul(into,p.pull||0),mul(out,p.inset||0)),factor)):pos;
  return {pos:adj,out,into,factor,s:row[0]}
 })
}
export function bandFrame(b,k,p){
 const line=earLine(b,k,p,false),mid=(p.start+p.finish)*line.at(-1).s/200;
 const index=clamp(line.findIndex(r=>r.s>=mid),1,line.length-2),a=line[index];
 const z=unit(a.out),u=unit(cross(a.into,z)),v=unit(cross(z,u));
 const s=dot(minus(line[index+1].pos,line[index-1].pos),u)>0?1:-1;
 const ends=[a.s,line.at(-1).s-a.s].map(x=>Math.min(26,x+1.2));
 if(s<0)ends.reverse();
 return {center:a.pos,u,v,z,hand:1,ends}
}
export function slotShape(k,p,clearance=0){
 const poly=[],theta=p.angle*Math.PI/180;
 const a=p.length/2+clearance,c=p.width/2+clearance;
 for(let i=0;i<4;i++){
  const r=(p['c'+i]?Math.min(p.r,p.width/2,p.length/2):0)+clearance;
  const x=(i===1||i===2?-1:1)*(a-r),y=(i>=2?-1:1)*(c-r);
  const N=r>0?Math.max(8,Math.ceil(10*r)):0;
  for(let j=0;j<=N;j++){
   const t=(i+(N?j/N:0))*Math.PI/2;
   const d=plus([station(k)+p.u,p.v],rot([x+r*Math.cos(t),y+r*Math.sin(t)],theta));
   if(!poly.length||len(minus(d,poly.at(-1)))>1e-5)poly.push(d)
  }
 }
 if(len(minus(poly[0],poly.at(-1)))<.00001)poly.pop();
 return poly
}
export const cutSlot=(b,k,p)=>Object.entries(neutral(b,k)).some(([n,v])=>!['safe','land'].includes(n)&&p[n]!==v);
export function keepouts(b,mount={}){
 return fitKeys(b).filter(isSlot).map(k=>{
  const p=activePart(b,mount,k),q=fittingFrame(b,k);
  return {k,p,q,center:[station(k)+p.u,p.v],r:p.safe,xyz:q.global([station(k)+p.u,p.v,-1])}
 })
}
export function inKeepout(list,pt){
 for(const {xyz,k,r,q,center} of list){
  if(Math.abs(xyz[0]-pt[0])>r+16||Math.abs(xyz[1]-pt[1])>r+16||Math.abs(xyz[2]-pt[2])>r+16)continue;
  const [x,y,z]=q.local(pt);
  if(Math.abs(z)<16&&Math.hypot(x-center[0],y-center[1])<=r+.15)return fitTitle[k]+'安全区'
 }
 return ''
}
