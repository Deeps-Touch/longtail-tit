import {drillSlots} from './drill.js?v=12';
import {prepareFittings} from './mount-kernel.js?v=12';
import {cleanup} from './repair.js';
import {verifyTopology} from './check.js';
import start from './lib/manifold.js';
import {measure,fromPoint,sample} from './surface.js';
import {assess,fail} from './constraints.js?v=12';
import {makeFactory} from './tooling.js';
let lib;
export async function init(){
 if(!lib){lib=await start();lib.setup()}return lib;
}
export function patch(b,removed,edits=null){
 const minus=new Uint8Array(b.nf),fresh=[];
 let n=b.F.length;
 if(edits){
  b={...b,V:edits.V,nAll:edits.V.length/3};
  for(let i of edits.drop){minus[i]=1;n-=3}
  fresh.push(edits.faces);n+=edits.faces.length
 }
 for(const key of removed){
  let [k,i]=key.split(':'),r=(k==='r'?b.originals:b.holes)[i];
  if(!r)fail('特征索引和基准模型不匹配');
  for(const j of b.topo.subarray(...r.drop)){
   if(minus[j]||b.lock[j]||edits?.allow[j])fail('替换范围冲突或触及保护面');
   minus[j]=1;n-=3
  }
  let f=b.topo.subarray(...r.faces);fresh.push(f);n+=f.length
 }
 if(!removed.size&&!edits)return {V:b.V.subarray(0,3*b.n),F:b.F};
 const V=new Float32Array(b.V.length),F=new Uint32Array(n),idx=new Uint32Array(b.nAll);
 let i=0,j=0;
 function add(q){
  if(!idx[q]){V[j++]=b.V[q*3];V[j++]=b.V[q*3+1];V[j++]=b.V[q*3+2];idx[q]=j/3}
  F[i++]=idx[q]-1;
 }
 for(let q=0;q<b.nf;q++)if(!minus[q]){add(b.F[q*3]);add(b.F[q*3+1]);add(b.F[q*3+2])}
 for(let f of fresh)for(let q of f)add(q);
 return {V:V.slice(0,j),F}
}
// Hash only locates candidates. Equality is verified by all nine float32 values in cyclic order.
export function protect(b,V,F,restore=false){
 const size=1<<Math.ceil(Math.log2(b.n*2)),heads=new Int32Array(size),next=new Int32Array(b.n),bits=v=>new Uint32Array(v.buffer,v.byteOffset,v.length);
 const hash=(r,i)=>(Math.imul(r[i],73856093)^Math.imul(r[i+1],19349663)^Math.imul(r[i+2],83492791))&(size-1);
 const v0=bits(b.V),v1=bits(V);
 for(let i=0;i<b.n;i++){let h=hash(v0,3*i);next[i]=heads[h];heads[h]=i+1}
 let match=new Int32Array(V.length/3);match.fill(-1);
 for(let i=0;i<v1.length;i+=3){
  for(let j=heads[hash(v1,i)]-1;j>=0;j=next[j]-1)if(v0[j*3]===v1[i]&&v0[j*3+1]===v1[i+1]&&v0[j*3+2]===v1[i+2]){match[i/3]=j;break}
 }
 const first=new Int32Array(b.n),link=new Int32Array(b.nf),ok=new Uint8Array(b.nf);
 for(let j=0;j<b.nf;j++){
  let i=b.F[j*3];link[j]=first[i];first[i]=j+1;
 }
 let count=0,collision=0;
 const changed=[];
 for(let i=0;i<F.length;i+=3){
  let a=match[F[i]],c=match[F[i+1]],d=match[F[i+2]],hit=false;
  if(a>=0&&c>=0&&d>=0){
   outer:for(let k=0;k<3;k++){
    for(let j=first[a]-1;j>=0;j=link[j]-1)if(!ok[j]&&b.F[j*3+1]===c&&b.F[j*3+2]===d){ok[j]=1;if(!restore)count+=b.lock[j];hit=true;break outer}
    let t=a;a=c;c=d;d=t;
   }
  }
  if(!hit)changed.push(i/3);
 }
 if(restore){
  // A finite precision boolean can simplify tiny triangles remote from the tool.
  // Use the symmetric difference split into connected patches. Only a patch
  // containing a new vertex from the operation may replace the input.
  let n=b.n;
  const coords=new Float32Array(V.length+b.V.length);coords.set(b.V);
  for(let i=0;i<match.length;i++)if(match[i]===-1){
   coords[n*3]=V[i*3];coords[n*3+1]=V[i*3+1];coords[n*3+2]=V[i*3+2];match[i]=n++;
  }
  const parent=Int32Array.from({length:n},(_,i)=>i);
  function root(x){while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x]}return x}
  function join(x,y,z){const a=root(x),c=root(y),d=root(z),p=Math.max(a,c,d);parent[a]=parent[c]=parent[d]=p}
  for(let j=0;j<b.nf;j++)if(!ok[j])join(b.F[j*3],b.F[j*3+1],b.F[j*3+2]);
  for(let j of changed)join(match[F[j*3]],match[F[j*3+1]],match[F[j*3+2]]);
  const faces=new Uint32Array(b.F.length+changed.length*3);let next=0;
  for(let j=0;j<b.nf;j++)if(ok[j]||root(b.F[j*3])<b.n){faces[next++]=b.F[j*3];faces[next++]=b.F[j*3+1];faces[next++]=b.F[j*3+2]}
  for(let j of changed)if(root(match[F[j*3]])>=b.n){faces[next++]=match[F[j*3]];faces[next++]=match[F[j*3+1]];faces[next++]=match[F[j*3+2]]}
  const used=new Int32Array(n);let at=0;
  const out=new Float32Array(n*3);
  for(let j=0;j<next;j++){
   let i=faces[j];if(!used[i]){used[i]=at/3+1;out[at++]=coords[i*3];out[at++]=coords[i*3+1];out[at++]=coords[i*3+2]}
   faces[j]=used[i]-1;
  }
  return {V:out.slice(0,at),F:faces.slice(0,next)};
 }
 if(count!==b.count)fail('保护面变化 '+(b.count-count)+' 个，已拦截导出');
 return {count,changed:Uint32Array.from(changed),freeze:Uint8Array.from(match,x=>x>=0?1:0)}
}
function bounds(V,n){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<3*n;i+=3)for(let k=0;k<3;k++){const x=V[i+k];lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x)}
 return {lo,hi}
}
function protectVentRims(b,plan,V,F){
 const retain=plan.holes.filter(x=>x.t.retainRim);
 if(!retain.length)return;
 const boundary=new Uint8Array(b.n),except=new Uint8Array(b.nf);
 for(const {t} of retain){
  const hole=b.holes[+t.origin.slice(2)];
  for(let j of b.topo.subarray(...hole.drop)){
   except[j]=1;
   for(let a=0;a<3;a++)boundary[b.F[j*3+a]]=1
  }
 }
 const lock=new Uint8Array(b.nf);let count=0;
 for(let i=0;i<b.nf;i++)if(!except[i]&&(boundary[b.F[3*i]]||boundary[b.F[3*i+1]]||boundary[b.F[3*i+2]])){lock[i]=1;count++}
 try{protect({...b,lock,count},V,F)}catch{fail('缩孔会改变相邻原筋或壳面，请再缩小一点或还原该孔')}
}
function checked(m,where){
 const status=m.status();
 if(status!=='NoError'||m.isEmpty()||m.volume()<=0)fail(where+'失败 · '+status);
 return m
}
export function stl(V,F){
 const buf=new ArrayBuffer(84+F.length/3*50),d=new DataView(buf);
 d.setUint32(80,F.length/3,true);
 for(let i=0,j=84;i<F.length;i+=3,j+=50){
  const a=F[i]*3,b=F[i+1]*3,c=F[i+2]*3;
  const u=V[b]-V[a],v=V[b+1]-V[a+1],w=V[b+2]-V[a+2],x=V[c]-V[a],y=V[c+1]-V[a+1],z=V[c+2]-V[a+2];
  const A=v*z-w*y,B=w*x-u*z,C=u*y-v*x,L=Math.sqrt(A*A+B*B+C*C);
  d.setFloat32(j,A/L,true);d.setFloat32(j+4,B/L,true);d.setFloat32(j+8,C/L,true);
  for(let k=0;k<3;k++){
   d.setFloat32(j+12+k*4,V[a+k],true);d.setFloat32(j+24+k*4,V[b+k],true);d.setFloat32(j+36+k*4,V[c+k],true);
  }
 }
 return buf
}
export function run(b,doc,progress=()=>{}){
 const {Mesh64,Manifold:M}=lib,objects=new Set(),keep=m=>{objects.add(m);return m};
 const release=m=>{if(objects.delete(m))m.delete()};
 const plan=assess(b,doc);
 if(plan.issues.length)fail(plan.issues.join(' · '));
 const edits=prepareFittings(b,doc),guard=edits?.guard||b;
 let base=patch(b,plan.removed,edits);const raw=measure(b.V,b.F).volume;
 if(edits?.slots.length){progress('重开锁孔');base=drillSlots(b,base,edits.slots)}
 const stats={start:raw,patch:measure(base.V,base.F).volume-raw,holes:0,ribs:0,plates:0,thin:plan.thin,skipped:plan.skipped};
 if(edits){
  const ordinary=plan.removed.size?patch(b,plan.removed):null;
  const delta=ordinary?measure(ordinary.V,ordinary.F).volume-raw:0;
  stats.mount=stats.patch-delta;if(base.correction)stats.boreAdjustments=base.correction;stats.patch=delta;stats.partKeys=edits.keys;stats.approved=edits.budget;stats.seats=edits.support;
 }
 let {V,F}=base;
 const mesh=(V,F)=>new Mesh64({numProp:3,triVerts:F,vertProperties:Float64Array.from(V),faceID:Uint32Array.from({length:F.length/3},(_,i)=>i)});
 try{
  progress('核对只读基准');
  let body=checked(keep(new M(mesh(V,F))),'输入网格');
  let expected=b.genus-Array.from(plan.removed).filter(k=>k.startsWith('h:')).length;
  if(!Number.isFinite(expected))expected=body.genus();
  if(body.genus()!==expected)fail('局部补面拓扑异常');
  const factory=makeFactory(lib,keep,b,plan);
  for(const [what,label,make,subtract] of [['holes','切割轻量孔',factory.hole,true],['ribs','融合加强筋',factory.rib,false],['plates','压印字牌',factory.plate,false]]){
   const list=plan[what];if(!list.length)continue;
   progress(label);
   const tools=list.map(({t})=>checked(make(t),label+'的刀具'));
   const before=body.volume(),old=body;
   let tool=tools.length===1?tools[0]:keep(M.union(tools));
   const a=keep(body.withPrecision(1e-12)),z=keep(tool.withPrecision(1e-12));
   body=checked(keep(subtract?a.subtract(z):a.add(z)),label);release(a);release(z);
   stats[what]=(body.volume()-before)/1000;
   if((subtract?-1:1)*stats[what]<.00001)fail(label+'未改变实体，请检查是否与现有结构重叠');
   if(subtract)expected+=list.length;
   if(body.genus()!==expected)fail(label+'改变了额外的贯通结构，请调整位置或深度');
   release(old);release(tool);tools.forEach(release);
  }
  if(plan.ribs.length+plan.holes.length+plan.plates.length){
   const x=body.getMesh64();V=Float32Array.from(x.vertProperties);F=x.triVerts.slice();
   ({V,F}=protect({...base,n:base.V.length/3,nf:base.F.length/3},V,F,true));
  }else {V=V.slice();F=F.slice()}
  progress('复查连通、孔数与保护面');
  const parts=body.decompose();parts.forEach(keep);
  if(parts.length!==1)fail('存在独立碎片或悬空结构');
  if(Math.abs(body.volume()/1000-measure(V,F).volume)>.002)fail('浮点回读差异超限');
  let {count,changed,freeze}=protect(guard,V,F);
  progress('检查编辑区自交');
  const cert=cleanup(V,F,changed,freeze);
  if(cert.hits.length)fail('导出精度下仍有 '+cert.hits.length+' 处自交，请微调控制点或尺寸');
  if(cert.initial){stats.repair=cert;protect(guard,V,F)}
  protectVentRims(b,plan,V,F);
  verifyTopology(V,F,expected);
  let check=measure(V,F);
  const envelope=bounds(V,V.length/3),source=bounds(b.V,b.n);
  const growth=Math.max(0,...[0,1,2].flatMap(k=>[source.lo[k]-envelope.lo[k],envelope.hi[k]-source.hi[k]]));
  if(b.key!=='custom'&&growth>.00005)fail('新增实体超出原件外包尺寸，请将其向壳内移动');
  stats.bounds={source,output:envelope,growth};
  if(!(check.areaMin>1e-11)||!(check.volume>0))fail('打印精度下出现退化面，请微调位置');

  Object.assign(stats,check,{genus:expected,protected:count,changed:changed.length,faces:F.length/3});
  return {V,F,stats,changed}
 }finally{for(const obj of objects)obj.delete()}
}
