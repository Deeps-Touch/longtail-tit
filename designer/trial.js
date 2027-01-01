// Print a small flat-bottom sample from the latest verified solid. The
// construction box changes neither registration nor scale of a contact face.
import {fitTitle,fittingFrame,isSlot,isEar,isBand,bandFrame,neutral,side} from './fittings.js?v=14';
import {verifyTopology,intersections} from './check.js';
import {measure} from './surface.js';
export function trial(lib,b,source,k,settings=neutral(b,k)){
 if(!b.fittings?.[k])throw Error('未找到试件区域');
 const {Mesh64,Manifold:M}=lib,items=new Set();
 const use=a=>{items.add(a);return a};
 const blade=k==='tongue',arc=isEar(k);
 const f=isBand(k)?bandFrame(b,k,settings):fittingFrame(b,k);
 const V=new Float64Array(source.V.length),F=source.F.slice();
 for(let i=0;i<V.length;i+=3){
  const x=source.V[i]-f.center[0],y=source.V[i+1]-f.center[1],z=source.V[i+2]-f.center[2];
  V[i]=x*f.u[0]+y*f.u[1]+z*f.u[2];
  V[i+1]=x*f.v[0]+y*f.v[1]+z*f.v[2];
  V[i+2]=x*f.z[0]+y*f.z[1]+z*f.z[2];
 }
 if(f.hand<0)for(let i=0;i<F.length;i+=3){let t=F[i];F[i]=F[i+2];F[i+2]=t}
 let cause;
 try{
  const m=use(new M(new Mesh64({numProp:3,vertProperties:V,triVerts:F})));
  if(m.status()!=='NoError')throw Error('当前实体无法截取试件');
  const [lower,upper]=isBand(k)?[[-f.ends[0],-28,-22],[f.ends[1],19,22]]:blade?[[-62,-35,-35],[62,22,13]]:arc?[[-23,-79,-40],[102,18,11]]:[[-23,-20,-14],[23,17,14]];
  // Alternate crop boundaries avoid coincident section planes. They touch
  // only the sacrificial foot, outside the contact / screw features.
  for(const offset of [0,.06,-.08,.15,-.16])try{
  const lo=lower.map(x=>x-offset),hi=upper.map(x=>x+offset);
  const dims=hi.map((n,i)=>n-lo[i]);
  const cube=use(use(M.cube(dims)).translate(lo));
  const piece=use(m.intersect(cube));
  if(piece.status()!=='NoError'||piece.isEmpty())throw Error('当前试件未通过求交检查');
  const parts=piece.decompose();parts.forEach(use);
  if(parts.length!==1)throw Error('此修改使试件出现独立碎片，可导出整壳后自行裁切');
  const data=piece.getMesh64(),v=data.vertProperties,I=data.triVerts.slice(),P=new Float32Array(v.length);
  for(let i=0;i<P.length;i+=3){
   P[i]=v[i];P[i+1]=blade?-v[i+2]:v[i+2];
   const z=blade?v[i+1]-lo[1]:hi[1]-v[i+1];
   P[i+2]=Math.abs(z)<.00001?0:z
  }
  verifyTopology(P,I,piece.genus());
  const a=measure(P,I);
  if(a.areaMin<1e-11||a.volume<=0||Math.abs(a.volume-piece.volume()/1000)>.002)throw Error('试件精度复核未通过');
  if(intersections(P,I,Uint32Array.from({length:I.length/3},(_,i)=>i),1).length)throw Error('试件截面存在自交，可改用整壳 STL');
  return {V:P,F:I,...a,offset,genus:piece.genus(),label:isBand(k)?fitTitle[k]+'试件':blade?'锁舌试件':(side(k)==='right'?'A侧':'B侧')+(arc?'耳后双孔试件':'双孔锁座试件')}
  }catch(e){cause=e}
  throw cause
 }finally{for(const m of items)m.delete()}
}
