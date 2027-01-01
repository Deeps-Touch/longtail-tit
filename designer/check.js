// Inspect the same float32 triangles written by the binary STL exporter.
// Bounding-box grid followed by triangle/triangle plane and interval tests.
import {minus,cross,dot} from './surface.js';
import {fail} from './constraints.js';
function point(v,i){return [v[i*3],v[i*3+1],v[i*3+2]]}
function overlap2(a,b,n){
 const ax=n.map(Math.abs),k=ax.indexOf(Math.max(...ax)),i=(k+1)%3,j=(k+2)%3;
 for(const t of [a,b]){
  for(let s=0;s<3;s++){
   const x=t[s],y=t[(s+1)%3];
   const d=(v)=>(v[i]-x[i])*(y[j]-x[j])-(v[j]-x[j])*(y[i]-x[i]);
   const p=a.map(d),q=b.map(d);
   if(Math.max(...p)<=Math.min(...q)||Math.max(...q)<=Math.min(...p))return false;
  }
 }
 return true
}
function part(t,d,k){
 let a=Infinity,b=-Infinity;
 for(let i=0;i<3;i++){
  const j=(i+1)%3;
  let x=t[i][k];
  if(d[i]===0){}
  else if(d[i]*d[j]<0)x+=(t[j][k]-x)*(d[i]/(d[i]-d[j]));
  else continue;
  a=Math.min(a,x);b=Math.max(b,x)
 }
 return [a,b]
}
function intersect(V,F,i,j){
 let ia=F[3*i],ib=F[3*i+1],ic=F[3*i+2],ja=F[3*j],jb=F[3*j+1],jc=F[3*j+2];
 const common=(x)=>x===ia||x===ib||x===ic;
 let shares=Number(common(ja))+Number(common(jb))+Number(common(jc));
 if(shares===3)return true;
 const a=[point(V,ia),point(V,ib),point(V,ic)],b=[point(V,ja),point(V,jb),point(V,jc)];
 const n=cross(minus(a[1],a[0]),minus(a[2],a[0]));
 function sign(p,z,n){
  const x=(p[0]-z[0])*n[0],y=(p[1]-z[1])*n[1],w=(p[2]-z[2])*n[2];
  let d=x+y+w;
  return Math.abs(d)<2e-14*(Math.abs(x)+Math.abs(y)+Math.abs(w))?0:d
 }
 const db=[common(ja)?0:sign(b[0],a[0],n),common(jb)?0:sign(b[1],a[0],n),common(jc)?0:sign(b[2],a[0],n)];
 if(db[0]===0&&db[1]===0&&db[2]===0)return overlap2(a,b,n);
 if(shares===2||Math.min(...db)>0||Math.max(...db)<0)return false;
 const m=cross(minus(b[1],b[0]),minus(b[2],b[0]));
 const da=a.map((p,id)=>{let x=F[i*3+id];return x===ja||x===jb||x===jc?0:sign(p,b[0],m)});
 if(Math.min(...da)>0||Math.max(...da)<0)return false;
 const r=cross(m,n).map(Math.abs),k=r.indexOf(Math.max(...r));
 if(!r[k])return false;
 const x=part(a,da,k),y=part(b,db,k),d=Math.min(x[1],y[1])-Math.max(x[0],y[0]);
 return shares?d>1e-12:d>=0
}
export function intersections(V,F,changed,limit=8){
 if(!changed.length)return [];
 const N=F.length/3,box=new Float32Array(N*6),active=new Uint8Array(N),last=new Int32Array(N);
 const bins=new Map(),found=[];
 for(let i=0;i<N;i++){
  for(let k=0;k<3;k++){
   let p=V[F[3*i]*3+k],q=V[F[3*i+1]*3+k],r=V[F[3*i+2]*3+k];
   box[6*i+k]=Math.min(p,q,r);box[6*i+3+k]=Math.max(p,q,r);
  }
 }
 const size=3;
 function visit(i,insert){
  const u=i*6,a=Math.floor(box[u]/size),b=Math.floor(box[u+1]/size),c=Math.floor(box[u+2]/size),d=Math.floor(box[u+3]/size),e=Math.floor(box[u+4]/size),f=Math.floor(box[u+5]/size);
  if((d-a+1)*(e-b+1)*(f-c+1)>150000)fail('输入面跨度过大，请检查 STL 单位或重新细分');
  for(let x=a;x<=d;x++)for(let y=b;y<=e;y++)for(let z=c;z<=f;z++){
   const id=(x*16384+y)*16384+z,arr=bins.get(id);
   if(insert){if(arr)arr.push(i);else bins.set(id,[i]);continue}
   if(!arr)continue;
   for(let j of arr){
    if(last[j]===i+1||(active[i]&&j<=i))continue;
    last[j]=i+1;
    let v=j*6;
    if(box[u]>box[v+3]||box[u+1]>box[v+4]||box[u+2]>box[v+5]||box[v]>box[u+3]||box[v+1]>box[u+4]||box[v+2]>box[u+5])continue;
    if(intersect(V,F,i,j)){
     found.push([i,j]);if(found.length>=limit)return
    }
   }
  }
 }
 for(let i of changed){active[i]=1;visit(i,true)}
 for(let i=0;i<N&&found.length<limit;i++)visit(i,false);
 return found
}
export function verifyTopology(V,F,genus){
 const n=V.length/3,nt=F.length/3;
 if(n-nt/2!==2-2*genus)fail('打印网格孔数异常');
 // STL has no vertex indices. Re-welding must not merge disconnected vertices.
 const slots=1<<Math.ceil(Math.log2(n*2)),first=new Int32Array(slots),link=new Int32Array(n),bits=new Uint32Array(V.buffer,V.byteOffset,V.length);
 for(let i=0;i<n;i++){
  const a=i*3,k=(Math.imul(V[a]===0?0:bits[a],25374839)^Math.imul(V[a+1]===0?0:bits[a+1],83492791)^Math.imul(V[a+2]===0?0:bits[a+2],73856093))&(slots-1);
  for(let j=first[k]-1;j>=0;j=link[j]-1)if(V[3*j]===V[a]&&V[3*j+1]===V[a+1]&&V[3*j+2]===V[a+2])fail('STL 精度下有顶点重合，请微调位置或尺寸');
  link[i]=first[k];first[k]=i+1
 }
 let heads=new Int32Array(n),next=new Int32Array(F.length),seen=new Uint8Array(F.length);
 for(let i=0;i<F.length;i++){const a=F[i];next[i]=heads[a];heads[a]=i+1}
 for(let i=0;i<F.length;i++){
  if(seen[i])continue;
  let a=F[i],b=F[i%3===2?i-2:i+1],m=-1;
  for(let j=heads[b]-1;j>=0;j=next[j]-1)if(F[j%3===2?j-2:j+1]===a){
   if(m!==-1||seen[j])fail('边被多次使用，请调整特征');m=j
  }
  if(m===-1)fail('三角面未闭合');seen[i]=seen[m]=1;
 }
 const used=new Uint8Array(n),stack=new Uint32Array(n);let end=1;used[0]=1;
 for(let i=0;i<end;i++){
  const a=stack[i];
  for(let j=heads[a]-1;j>=0;j=next[j]-1){
   const b=F[j%3===2?j-2:j+1];if(!used[b]){used[b]=1;stack[end++]=b}
  }
 }
 if(end!==n)fail('存在未合并的独立实体');
 return true
}
