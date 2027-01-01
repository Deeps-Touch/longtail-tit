import {cross,dot,minus,dist,plus,mul,len} from './surface.js';
import {intersections} from './check.js';
// Never move any original or unchanged vertex. Retriangulate local slivers at
// the new seam, then, only when necessary, relax the new weld by <=0.012 mm.
export function cleanup(V,F,changed,freeze,trace=()=>{}){
 let hits=intersections(V,F,changed,180),initial=hits.length;
 if(!initial)return {initial,hits,moved:0};
 const work=new Set(changed);
 const start=V.slice();
 let moved=0,flips=0;
 const vec=(i,v=V)=>[v[i*3],v[i*3+1],v[i*3+2]];
 const triangle=i=>[F[i*3],F[i*3+1],F[i*3+2]];
 for(let pass=0;pass<9&&hits.length;pass++){
  const bad=new Set(hits.flat()),vertices=new Set();
  for(const i of bad)for(const q of triangle(i))vertices.add(q);
  const linked=new Map();
  for(const i of changed){
   const a=triangle(i);
   for(const x of a)if(vertices.has(x)){if(!linked.has(x))linked.set(x,[]);linked.get(x).push(i)}
  }
  const todo=new Set(Array.from(linked.values()).flat());
  let changedThis=new Set();
  const proposals=[];
  for(const i of todo){
   const ids=triangle(i);
   const a=ids.map(j=>vec(j)),d=ids.map((_,j)=>dist(a[j],a[(j+1)%3])),L=Math.max(...d),k=d.indexOf(L);
   const A=ids[k],B=ids[(k+1)%3],C=ids[(k+2)%3],u=vec(A),v=vec(B),w=vec(C);
   const h=len(cross(minus(v,u),minus(w,u)))/L;
   if(h>.004)continue;
   let j=(linked.get(A)||linked.get(B)||[]).find(j=>j!==i&&triangle(j).includes(A)&&triangle(j).includes(B));
   if(j===undefined||!work.has(j))continue;
   let D=triangle(j).find(x=>x!==A&&x!==B);
   if(D===undefined||D===C||!linked.has(C)||linked.get(C).some(z=>triangle(z).includes(D)))continue;
   const z=vec(D),N=cross(minus(u,v),minus(z,v)),x=cross(minus(z,w),minus(v,w)),y=cross(minus(w,z),minus(u,z));
   const score=Math.min(len(x),len(y))/L;
   if(score<Math.max(h*1.25,1e-5)||dot(x,N)<=0||dot(y,N)<=0)continue;
   proposals.push({h,i,j,one:[C,D,B],two:[D,C,A]})
  }
  for(const {i,j,one,two} of proposals.sort((a,b)=>a.h-b.h)){
   if(changedThis.has(i)||changedThis.has(j))continue;
   F.set(one,i*3);F.set(two,j*3);changedThis.add(i);changedThis.add(j);flips++
  }
  if(!changedThis.size||pass>=2){
   let updates=[];
   for(const x of vertices){
    if(freeze[x]||!linked.has(x))continue;
    const ring=linked.get(x),p=vec(x),q=vec(x,start);
    let v=[0,0,0];
    for(const face of ring)for(const t of triangle(face))if(t!==x)v=plus(v,minus(vec(t),p));
    let d=mul(v,1/(2*ring.length)),max=[.00012,.0003,.0008,.0016,.0025,.004,.006,.009,.012][pass];
    let target=plus(p,mul(d,Math.min(.18,max/(len(d)||1))));
    const offset=minus(target,q);
    if(len(offset)>max)target=plus(q,mul(offset,max/len(offset)));
    updates.push([x,target]);moved=Math.max(moved,dist(q,target))
   }
   for(const [i,p] of updates)V.set(p,i*3);
  }
  trace(pass,hits.length,flips,moved);
  hits=intersections(V,F,changed,180)
 }
 return {initial,hits,moved,flips}
}
