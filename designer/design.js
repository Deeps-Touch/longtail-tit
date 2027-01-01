import {validateParts} from './fittings.js?v=14';
import * as G from './surface.js';
import {types} from './constraints.js?v=14';
export const fresh=()=>({items:[],hidden:[],mount:{},rules:{density:1.24,buffer:0,wall:2.4,gap:2,ribGap:1.2,radius:46}});
export const id=()=>crypto.randomUUID();
export function example(b){
 const doc=fresh(),k=b.key,h=['hy','hz'].includes(k);
 const origin=h?'r:1':'r:0',beam=G.fromOriginal(b,origin);
 beam.path[4][1]-=2.2;beam.width=h?17:8.2;beam.height=2.5;beam.round=1.45;
 const t=G.hole(h?[0,63]:[0,105]);
 Object.assign(t,{cols:5,rows:3,dx:25,dy:22,grad:20,size:14,flip:true,round:2});
 const plate=G.plate(h?[0,-67]:[0,-96]);
 plate.text='山雀';plate.w=43;plate.h=15;
 doc.items=[{...beam,id:id(),name:'拱筋 · 走向修订'},{...t,id:id(),name:'渐变阵列'},{...plate,id:id(),name:'山雀 · 凹字'}];
 const clear=(q,c,w,h)=>Math.abs(q[0]-c[0])<w&&Math.abs(q[1]-c[1])<h;
 b.holes.forEach((x,i)=>{if(clear(x.uv,t.uv,90,52)||clear(x.uv,plate.uv,53,31))doc.hidden.push('h:'+i)});
 return doc
}
export function validate(doc,b){
 const error=()=>{throw Error('方案数据不完整或参数不在允许范围')};
 const scalar=(x,a=-10000,z=10000)=>{if(!Number.isFinite(x)||x<a||x>z)error()};
 const vector=(v,size=2)=>{if(!Array.isArray(v)||v.length!==size)error();v.forEach(x=>scalar(x,size===2?-260:-10000,size===2?260:10000))};
 if(doc.revision!=null&&(!['276','277','278'].includes(doc.revision)||b.key!=='hy'))error();
 validateParts(b,doc.mount);
 const r=doc.rules;
 if(!r||!Array.isArray(doc.items)||doc.items.length>300||!Array.isArray(doc.hidden))error();
 scalar(r.density,.3,3);scalar(r.buffer,0,16);scalar(r.gap,.6,12);scalar(r.ribGap,.4,10);scalar(r.wall,.8,6);scalar(r.radius,12,90);
 const original=key=>{if(typeof key!=='string'||!/^[hr]:\d+$/.test(key)||!(key[0]==='h'?b.holes:b.originals)[+key.slice(2)])error()};
 doc.hidden.forEach(original);
 const ids=new Set(),origins=new Set(doc.hidden);
 for(const t of doc.items){
  if(!t||!Object.hasOwn(types,t.kind)||typeof t.id!=='string'||typeof t.name!=='string'||t.name.length>100||!/^[-a-z0-9]{5,64}$/i.test(t.id)||ids.has(t.id))error();ids.add(t.id);
  if(t.origin){
   original(t.origin);
   if((t.origin[0]==='h'?'hole':b.originals[+t.origin.slice(2)].kind)!==t.kind||origins.has(t.origin))error();
   origins.add(t.origin)
  }
  if(['hole','block','plate'].includes(t.kind)){vector(t.uv);scalar(t.angle,-180,180);scalar(t.round,0,16)}
  if(t.kind==='hole'){
   scalar(t.size,3,55);scalar(t.cols,1,12);scalar(t.rows,1,12);scalar(t.grad,-65,75);
   scalar(t.dx,6,60);scalar(t.dy,6,60);scalar(t.edge,0,1.2);
   if(!Number.isInteger(t.cols)||!Number.isInteger(t.rows)||!Array.isArray(t.skip)||!['profile','circle','triangle'].includes(t.shape))error();
   if(t.shape==='profile'&&!t.profile)error();
   if(t.profile){if(!Array.isArray(t.profile)||t.profile.length>400)error();t.profile.forEach(q=>vector(q));scalar(t.refSize,2,60)}
  }
  if(t.kind==='plate'||t.kind==='block'){scalar(t.w,5,100);scalar(t.h,4,65)}
  if(t.kind==='plate'){
   if(typeof t.text!=='string'||t.text.length>24||!['Microsoft YaHei','SimSun','KaiTi','Arial','Times New Roman'].includes(t.font))error();
   scalar(t.size,2,20);scalar(t.height,.4,5);scalar(t.tracking,0,6);scalar(t.depth,.15,3);
   if(t.glyphs){let n=0;for(let g of t.glyphs){for(let p of g){vector(p);n++}}if(n>45000)error()}
  }
  if(t.kind==='rib'){
   if(!Array.isArray(t.path)||!t.path.length||t.path.length>120)error();
   t.path.forEach(q=>vector(q));scalar(t.width,1.5,32);scalar(t.top,35,100);scalar(t.height,.5,8);scalar(t.round,0,4);
   if(t.path.some((p,j)=>j&&G.dist(p,t.path[j-1])>240))error()
  }
  if(t.kind==='fit'||t.kind==='note'){
   vector(t.xyz,3);if(typeof t.memo!=='string'||t.memo.length>180)error();
   if(t.kind==='fit'){if(!Array.isArray(t.basis)||t.basis.length!==3||!['slot','tongue','seat','rim','hinge'].includes(t.part))error();
    if(t.anchor&&!Object.hasOwn(b.anchors||{},t.anchor))error();
    if(t.part==='tongue'){scalar(t.tip??4.4,1,9);scalar(t.shoulder??8.83,1,18)}t.basis.forEach(x=>vector(x,3));for(let k of ['dx','dy'])scalar(t[k],-12,12);scalar(t.dz,-5,5);scalar(t.angle,-30,30);scalar(t.w,2,76);scalar(t.h,1,34);scalar(t.round,0,8);scalar(t.safe,2,21);scalar(t.pitch,12,35)}
  }
 }
 return doc
}
