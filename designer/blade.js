import {fittingFrame,smooth} from './fittings.js?v=13';
import {clamp,minus,len,mix,plus,mul} from './surface.js';
import {shoulder,restoreLip} from './shoulder.js?v=13';
const W=24.05,K=2.25226;
const tx=[0,4,8,12,16,18,21.5,W],tz=[4.40,4.396,4.335,4.10,3.72,3.54,3.36,3.30];
function h(i){return tx[i+1]-tx[i]}
function slope(i){return (tz[i+1]-tz[i])/h(i)}
function tan(i){
 const n=tx.length-1;
 if(i===0)return Math.min(0,((2*h(0)+h(1))*slope(0)-h(0)*slope(1))/(h(0)+h(1)));
 if(i===n)return ((2*h(n-1)+h(n-2))*slope(n-1)-h(n-1)*slope(n-2))/(h(n-1)+h(n-2));
 let a=2*h(i)+h(i-1),b=h(i)+2*h(i-1);return (a+b)/(a/slope(i-1)+b/slope(i))
}
function depth(x){
 let i=0;while(i<6&&x>tx[i+1])i++;
 let t=clamp((x-tx[i])/h(i),0,1),q=1-t;
 return tz[i]*q*q*(1+2*t)+tz[i+1]*t*t*(3-2*t)+h(i)*t*q*(q*tan(i)-t*tan(i+1))
}
export function bladeShape(b,p){
 const hy=b.key==='hy',w=p.width/2,angle=Math.tan(p.pitch*Math.PI/180),ref0=hy?4.4:3.5,ref1=hy?3.3:3.5;
 const baseline=s=>(hy?.30-.08*s*s:0);
 const off=s=>(p.bow-K)*(1-s*s)-p.lower-p.fall*smooth(1-(1-Math.abs(s))*w/p.band);
 const thickness=s=>{
  const t=smooth((Math.abs(s)-.14)/.86);
  return (hy?depth(W*Math.abs(s)):3.5)+(p.center-ref0)*(1-t)+(p.sides-ref1)*t;
 };
 function arch(x){
  let s=x/w;
  return p.shoulder+(1-s*s)*(p.reach-p.shoulder-.27526*s+1.83724*s*s)
 }
 // Circular tangent between the arched nose outline and the vertical flank.
 function arc(sign){
  const r=(sign<0?p.planL:p.planH)?p.planR:0;
  if(!r)return null;
  const xc=(w-r)*sign;
  let x=xc,m=0;
  for(let i=0;i<10;i++){
   m=(arch(x+.0001)-arch(x-.0001))/.0002;
   x=xc-m*r/Math.hypot(1,m);
  }
  return {xc,r,x,y:arch(x)-r/Math.hypot(1,m)}
 }
 const L=arc(-1),H=arc(1);
 const measured=b.fittings?.tongue?.outline;
 const exact=measured&&p.reach===15.754&&p.shoulder===8.83&&p.width===48.1&&p.planR===1.55&&p.planL&&p.planH;
 const ringX=i=>i<57?(W-.20)*i/57:W-.20+.20*Math.sin((i-57)*Math.PI/10);
 function end(x){
  if(exact){
   const a=Math.abs(x),sign=x<0?-1:1;
   let i=1;while(i<62&&ringX(i)<a)i++;
   const z0=ringX(i-1),z1=ringX(i),t=clamp((a-z0)/(z1-z0),0,1);
   return measured[62+(i-1)*sign]*(1-t)+measured[62+i*sign]*t
  }
  let c=x<0?L:H;
  return c&&Math.abs(x)>Math.abs(c.x)?c.y+Math.sqrt(Math.max(0,c.r*c.r-(x-c.xc)**2)):arch(x)
 }
 function face(x,y,front,side=true){
  const s=clamp(x/w,-1,1),r=p.edgeR;
  const roll=side&&(x<0?(front?p.topL:p.backL):(front?p.topH:p.backH))?r-Math.sqrt(Math.max(0,r*r-Math.max(0,Math.abs(x)-w+r)**2)):0;
  return p.bow*(1-s*s)-baseline(s)-p.lower-p.fall*smooth(1-(1-Math.abs(s))*w/p.band)+y*angle+(front?-roll:roll-thickness(s))
 }
 function warp([x,y,z]){
  const s=clamp(x/W,-1,1),q=Math.abs(s),dz=K*(1-s*s)-.13*Math.max(0,-y-1);
  const side=1-smooth((Math.abs(x)-W)/5.4),tail=1-smooth((-y-.8)/15.5),wall=1-smooth((z-dz-.16)/2.4);
  const f=side*tail*wall*smooth((z+11)/4);
  if(f<1e-9)return null;
  const thick=hy?depth(Math.abs(s)*W):3.50;
  const back=smooth((dz-baseline(s)-z-.27)/(thick-.54));
  const dz1=off(s)+Math.max(y,-1.6)*angle-(thickness(s)-thick)*back;
  return [x+(p.shift+(w-W)*s)*f,y,z+dz1*f]
 }
 return {w,angle,arch,end,face,warp,thickness}
}
function sew(A,B,q){
 for(let i=0;i<A.length;i++){
  let j=(i+1)%A.length;
  q.tri(A[i],A[j],B[j]);q.tri(A[i],B[j],B[i])
 }
}
// Zipper a clipped legacy section onto the new structured section. Both loops
// start at the visible top-left corner and wind clockwise in the XZ plane.
function zipper(A,B,q){
 function scale(ids){
  let s=[0];
  for(let i=0;i<ids.length;i++)s.push(s[i]+len(minus(q.get(ids[i]),q.get(ids[(i+1)%ids.length]))));
  return s.map(v=>v/s.at(-1))
 }
 const a=scale(A),b=scale(B);let j=0,k=0;
 while(j<A.length||k<B.length){
  if(k===B.length||(j<A.length&&a[j+1]<b[k+1])){q.tri(A[j],A[(j+1)%A.length],B[k%B.length]);j++}
  else{q.tri(A[j%A.length],B[(k+1)%B.length],B[k%B.length]);k++}
 }
}
export function changeBlade(b,p,q){
 const aux=b.fittings.tongue,F=fittingFrame(b,'tongue'),m=bladeShape(b,p),{w}=m;
 for(const id of aux.zone){
  const base=F.local(q.get(id)),c=m.warp(base);
  if(c){restoreLip(base,c,p);q.move(id,F.global(c))}
 }
 shoulder(b,p,q,F,m);
 for(const i of aux.drop)q.drop(i);
 let root=aux.root;
 if(aux.cut){
  let more=aux.cut.map(a=>{let t=F.local(a);return q.put(F.global(m.warp(t)||t))});
  let index=i=>i<0?more[-i-1]:i;
  for(let f of aux.remain)q.tri(...f.map(index));
  root=root.map(index);
 }
 let xx=[];
 for(let i=-62;i<=62;i++){
  const r=p.edgeR,j=Math.abs(i);
  const a=j<57?(w-r)*j/57:w-r+r*Math.sin((j-57)*Math.PI/10);
  xx.push(i<0?-a:a)
 }
 // Resolve each horizontal shoulder on the unchanged root. The adjustable
 // longitudinal edge break develops over the first ~1 mm of inserted length.
 let last=root;const first=aux.cut?.90:0;
 const rolling=p.noseTop||p.noseBack,steps=13,N=rolling?6:0;
 for(let i=1;i<=steps+N;i++){
  const row=[];
  for(const front of [true,false]){
   for(let j=0;j<xx.length;j++){
    const x=xx[front?j:xx.length-1-j],Y=m.end(x);
    const round=front?p.noseTop:p.noseBack;
    let y,z,offset=0;
    if(i<=steps)y=first+(Y-first-(rolling?p.noseR:0))*(i/steps);
    else{
     const t=(i-steps)/N;
     y=Y-p.noseR*(1-(round?Math.sin(t*Math.PI/2):t));
     if(round)offset=p.noseR*(1-Math.cos(t*Math.PI/2))*(front?-1:1)
    }
    z=m.face(x,y,front)+offset;
    row.push(q.put(F.global([x+p.shift,y,z])))
   }
  }
  if(i===1&&aux.cut)zipper(last,row,q);
  else sew(last,row,q);
  last=row
 }
 const n=xx.length;
 for(let i=0;i<n-1;i++){
  const j=2*n-1-i;
  q.tri(last[i],last[i+1],last[j-1]);q.tri(last[i],last[j-1],last[j]);
 }
}
