import {axes,outline,ribSections,position,thick,sample,mix,dist,clamp} from './surface.js';
import {fail} from './constraints.js';
export function makeFactory(lib,track,b,plan){
 const {Manifold:M,Mesh64,triangulate,CrossSection}=lib;
 function solid(rows,cap,flip=false){
  let v=rows.flat(2),F=[],N=rows[0].length,last=N*(rows.length-1);
  for(let j=0;j<last;j++){
   const k=j%N===N-1?j+1-N:j+1;
   F.push(j,k,k+N,j,k+N,j+N)
  }
  for(const [a,c,d] of cap)F.push(a,d,c,a+last,c+last,d+last);
  if(flip)F.reverse();
  const m=track(new M(new Mesh64({numProp:3,vertProperties:Float64Array.from(v),triVerts:Uint32Array.from(F)})));
  if(m.status()!=='NoError'||!(m.volume()>.0001))fail('特征轮廓未闭合，请调整圆角或路径');
  return m
 }
 function rib(t){
  const pts=ribSections(b,t,1.65),bottom=t.width/2,top=bottom*t.top/100,h=t.height;
  let bevel=Math.min(t.round,h*.9,top*.92);
  const profile=[];
  const divisions=Math.max(2,Math.ceil(t.width/2.4));
  const line=(a,c,n)=>{for(let i=0;i<n;i++)profile.push(mix(a,c,i/n))};
  const bridge=.69;
  line([-bottom,-bridge],[bottom,-bridge],divisions);
  profile.push([bottom,-bridge]);
  function shoulder(sign,enabled){
   if(bevel<=.01||!enabled)return [[top*sign,h]];
   return Array.from({length:7},(_,j)=>{let a=j*Math.PI/12;return [(top-bevel+bevel*Math.cos(a))*sign,h-bevel+bevel*Math.sin(a)]})
  }
  let a=shoulder(1,t.edges!=='right'),c=shoulder(-1,t.edges!=='left').reverse();
  profile.push(...a);
  for(let j=1;j<divisions;j++)profile.push(mix(a.at(-1),c[0],j/divisions));
  profile.push(...c);
  const rows=pts.map(p=>profile.map(([w,z])=>{
   const u=p.at(w);
   let skin=b.plane?thick(b,u):b.thickness;
   return position(b,u,skin+z)
  }));
  // first cap is reversed relative to the direction along the spine
  return solid(rows,triangulate([profile]));
 }
 function hole(t){
  const ax=axes(b,t.uv,t.angle),e=t.shape==='triangle'?Math.min(t.edge||0,t.size*.095,b.thickness*.34):0;
  let path=outline(t),max=0;
  if(e&&t.round<.03)fail('孔口倒圆需先设置平面圆角');
  const expand=e?outline(t,e):path;
  if(expand.length!==path.length)fail('孔口圆角过大，请减小圆角');
  const loop=path.flatMap((p,i)=>{
   let n=Math.ceil(dist(p,path[(i+1)%path.length])/2.6);
   return Array.from({length:n},(_,j)=>[mix(p,path[(i+1)%path.length],j/n),mix(expand[i],expand[(i+1)%path.length],j/n)]);
  });
  const layer=(u,d)=>loop.map(([a,c])=>{
   const p=ax.map(mix(a,c,u)),h=plan.baseAt(p);
   return position(b,p,d(h));
  });
  const outside=t.edges!=='inside',inside=t.edges!=='outside';
  let rows=[layer(outside?1:0,()=>-2.5)];
  if(e){
   if(outside)for(let j=0;j<=5;j++){const a=Math.PI*j/10;rows.push(layer(1-Math.sin(a),()=>e*(1-Math.cos(a))))}
   if(inside)for(let j=5;j>=0;j--){const a=Math.PI*j/10;rows.push(layer(1-Math.sin(a),h=>h-e*(1-Math.cos(a))))}
  }
  rows.push(layer(inside?1:0,h=>h+3.5));
  // fan about the same center at both ends, including all collinear boundary samples
  const N=loop.length,V=rows.flat(2),F=[],last=N*(rows.length-1);
  for(let j=0;j<last;j++){let k=j%N===N-1?j+1-N:j+1;F.push(j,k,k+N,j,k+N,j+N)}
  const end=V.length/3;
  V.push(...position(b,t.uv,-2.5),...position(b,t.uv,plan.baseAt(t.uv)+3.5));
  for(let j=0;j<N;j++){const k=(j+1)%N;F.push(j,end,k,j+last,k+last,end+1)}
  if(path.reduce((s,p,i)=>{const q=path[(i+1)%path.length];return s+p[0]*q[1]-p[1]*q[0]},0)<0)F.reverse();
  return track(new M(new Mesh64({numProp:3,vertProperties:Float64Array.from(V),triVerts:Uint32Array.from(F)})))
 }
 function plate(t){
  const ax=axes(b,t.uv,t.angle),base=b.plane?thick(b,t.uv):t.origin?5.5:b.thickness;
  function bend(contours,z0,z1,step){
   let region=track(new CrossSection(contours));
   const part=track(region.extrude(z1-z0));
   if(part.isEmpty())fail('未提取到字形，请更换文字或字体');
   const split=track(part.refineToLength(step));
   return track(split.warpBatch((v,count)=>{
    for(let i=0;i<count*3;i+=3){
     const u=ax.map([v[i],v[i+1]]),w=b.plane?thick(b,u):base;
     v.set(position(b,u,w+z0+v[i+2]),i);
    }
   }))
  }
  const basePart=bend([outline(t)],-.8,t.height,2.25);
  if(!t.glyphs?.length)return basePart;
  const text=bend(t.glyphs,t.engrave?t.height-t.depth:t.height-.25,t.engrave?t.height+.35:t.height+t.depth,.95);
  const out=track(t.engrave?basePart.subtract(text):basePart.add(text));
  if(out.status()!=='NoError'||Math.abs(out.volume()-basePart.volume())<.001)fail('字形未能刻入牌面，请调整字号');
  return out
 }
 return {hole,rib,plate}
}
