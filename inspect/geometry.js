// Little-endian indexed meshes. The base coordinates are never changed, so
// choosing another head circumference cannot accumulate transform errors.
const cache = new Map();
export async function loadMesh(variant, low, meta) {
  const path = '../viewer/files/' + variant + (low ? '_lite' : '') + '.bin';
  if (cache.has(path)) return cache.get(path);
  const res = await fetch(path);
  if (!res.ok) throw new Error('网格暂不可用 · HTTP ' + res.status);
  const buffer = await res.arrayBuffer(), view = new DataView(buffer);
  const n = view.getUint32(0,true), t = view.getUint32(4,true);
  if (!n || !t || buffer.byteLength !== 8 + 12*(n+t)) throw new Error('网格不完整，请重新加载');
  const vertices = new Float32Array(buffer,8,n*3);
  const faces = new Uint32Array(buffer,8+12*n,t*3);
  const fixed = new Float32Array(n*3);
  // Local displacement relative to each assembly anchor is invariant inside
  // its protected radius. The transition to global scaling is C1 continuous.
  for (const [center,r0,r1] of [[meta.ear,24,53], ...meta.locks.map(p=>[p,19,42])]) {
    for (let i=0; i<vertices.length; i+=3) {
      const x=vertices[i]-center[0], y=vertices[i+1]-center[1], z=vertices[i+2]-center[2];
      const d2=x*x+y*y+z*z;
      if (d2>=r1*r1) continue;
      const a=Math.max(0, (Math.sqrt(d2)-r0)/(r1-r0));
      const w=1-a*a*(3-2*a);
      fixed[i]+=w*x; fixed[i+1]+=w*y; fixed[i+2]+=w*z;
    }
  }
  retainDatum(vertices,fixed,meta);
  // Sacrificial test strip has a flat bottom. Blend its first 4.4 mm
  // into the global transform to keep every contact point on the plate.
  if(variant==='strip'||variant==='band'||variant==='trial') for(let i=0;i<fixed.length;i+=3){
    const a=Math.max(0,Math.min(1,vertices[i+2]/4.4)),w=a*a*(3-2*a);
    fixed[i]*=w;fixed[i+1]*=w;fixed[i+2]*=w;
  }
  const mesh = {vertices,faces,fixed,meta};
  cache.set(path,mesh);
  return mesh;
}

export function fit(base,head) {
  if (!(head>=52 && head<=66)) throw new RangeError('头围超出范围');
  const s=head/59, {vertices,faces,fixed,meta}=base;
  const p=new Float32Array(vertices.length), min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity];
  for(let i=0; i<p.length; ++i) {
    const j=i%3;
    p[i]=s*vertices[i]+(1-s)*fixed[i];
    if (p[i]<min[j]) min[j]=p[i];
    if (p[i]>max[j]) max[j]=p[i];
  }
  const shift=[-(min[0]+max[0])/2, -(min[1]+max[1])/2, -min[2]];
  for(let i=0; i<p.length; ++i) p[i]+=shift[i%3];
  const anchor = a=>a.map((v,j)=>s*v+shift[j]);
  return {p,faces,head,ear:anchor(meta.ear),locks:meta.locks.map(anchor),size:max.map((v,j)=>v-min[j])};
}

// A convex hull preserves every XY support distance at every rotation.
// Search using the hull, then verify the reported orientation on all vertices.
function span(p,angle) {
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  let left=Infinity,right=-Infinity,front=Infinity,back=-Infinity;
  for(let i=0;i<p.length;i+=3){
    const x=c*p[i]-s*p[i+1],y=s*p[i]+c*p[i+1];
    left=Math.min(x,left);right=Math.max(x,right);
    front=Math.min(y,front);back=Math.max(y,back);
  }
  return {angle,w:right-left,d:back-front,side:Math.max(right-left,back-front)};
}
export function squareBed(p){
  const order=Array.from({length:p.length/3},(_,i)=>3*i).sort((i,j)=>p[i]-p[j]||p[i+1]-p[j+1]);
  function half(list){
    const chain=[];
    for(const k of list){
      while(chain.length>1){
        const i=chain[chain.length-2],j=chain[chain.length-1];
        const area=(p[j]-p[i])*(p[k+1]-p[i+1])-(p[j+1]-p[i+1])*(p[k]-p[i]);
        if(area>0)break;
        chain.pop();
      }
      chain.push(k);
    }
    return chain.slice(0,-1);
  }
  const hull=half(order).concat(half(order.reverse())).flatMap(i=>[p[i],p[i+1],0]);
  let best=span(hull,0);
  for(let n=1;n<9000;++n){
    const test=span(hull,n/100);
    if(test.side<best.side)best=test;
  }
  return span(p,best.angle);
}

export function retainDatum(vertices,fixed,meta){
 if(meta.rimSlope==null)return;
 const k=meta.rimSlope,o=meta.locks[0];
 function ease(a){a=Math.max(0,Math.min(1,a));return a*a*(3-2*a)}
 for(let i=0;i<vertices.length;i+=3){
   const x=vertices[i]-meta.ear[0],y=vertices[i+1]-meta.ear[1],z=vertices[i+2]-meta.ear[2];
   const w=ease((Math.abs(x)-40)/17)*ease((211-y)/35)*ease((z+11)/11);
   const d=vertices[i+2]-o[2]-k*(vertices[i+1]-o[1]);
   fixed[i+2]+=w*(d+k*fixed[i+1]-fixed[i+2])
 }
}
