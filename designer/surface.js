// Print coordinates stay in mm. U,V are azimuthal equidistant chart coordinates.
export const plus=(a,b)=>a.map((x,i)=>x+b[i]), minus=(a,b)=>a.map((x,i)=>x-b[i]), mul=(a,k)=>a.map(x=>x*k), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), len=a=>Math.hypot(...a), unit=a=>mul(a,1/(len(a)||1)), dist=(a,b)=>len(minus(a,b)), mix=(a,b,f)=>plus(a,mul(minus(b,a),f)), clamp=(x,a,b)=>Math.min(b,Math.max(x,a)),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d], rot=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
export const names={zl:'灼凉',hy:'河妖',hz:'河灼',zh:'灼河',custom:'本地 STL'}, versions={zl:'1.7.11',hy:'2.7.5',hz:'1.6',zh:'1.9'};
export function readBase(buf){
 const L=new DataView(buf).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,L)));
 let i=4+L;
 const arr=(T,len)=>{let x=new T(buf,i,len);i+=x.byteLength;return x};
 const V=arr(Float32Array,meta.nAll*3),F=arr(Uint32Array,meta.nf*3),topo=arr(Uint32Array,meta.nx),field=arr(Uint16Array,520*520*4),lock=arr(Uint8Array,meta.nf);
 if(i!==buf.byteLength)throw Error('基准包不完整');
 return {...meta,V,F,topo,field,lock};
}
export const fromPoint=(b,p)=>{
 const d=minus(p,b.center);
 if(b.plane)return [dot(d,b.plane[0]),dot(d,b.plane[1])];
 const r=Math.hypot(d[0],d[1]),q=128*Math.atan2(r,-d[2])/(r||1);
 return [q*d[0],q*d[1]];
};
export function dir(u){
 let a=Math.hypot(...u)/128,f=(a?Math.sin(a)/a:1)/128;
 return [u[0]*f,u[1]*f,-Math.cos(a)]
}
export function sample(b,u){
 const x=clamp(u[0]+260,0,518.999),y=clamp(u[1]+260,0,518.999),ix=x|0,iy=y|0,dx=x-ix,dy=y-iy,i=(iy*520+ix)*4,m=b.field;
 const val=j=>((1-dy)*((1-dx)*m[i+j]+dx*m[i+j+4])+dy*((1-dx)*m[i+j+2080]+dx*m[i+j+2084]))/160;
 return [val(0),val(1),val(2)/128,Math.max(...u.map(Math.abs))>258?0:val(3)];
}
export function position(b,u,depth){
 const [a,i,h]=sample(b,u);
 let r=depth==null?i:a-depth/(h||1);
 if(b.plane)return plus(b.center,plus(mul(b.plane[2],r-128),plus(mul(b.plane[0],u[0]),mul(b.plane[1],u[1]))));
 return plus(b.center,mul(dir(u),r));
}
export const thick=(b,u)=>{const [a,i,h]=sample(b,u);return (a-i)*h};
export function axes(b,u,angle=0){
 const dx=minus(position(b,plus(u,[.5,0]),0),position(b,plus(u,[-.5,0]),0)),dy=minus(position(b,plus(u,[0,.5]),0),position(b,plus(u,[0,-.5]),0));
 const a=unit(dx),n=unit(cross(a,dy)),v=cross(n,a),l=len(dx),s=dot(dy,a),t=dot(dy,v);
 if(l<.15||t<.15)throw Error('该处曲面无法展开，请将控制点移回壳面');
 const map=p=>{let [x,y]=rot(p,angle*Math.PI/180);return [u[0]+(x-s*y/t)/l,u[1]+y/t]};
 return {a,v,n,map,inv:p=>rot([l*(p[0]-u[0])+s*(p[1]-u[1]),t*(p[1]-u[1])],-angle*Math.PI/180)};
}
export function inside(p,poly){
 let c=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [x,y]=poly[i],[a,b]=poly[j];
  if((y>p[1])!==(b>p[1])&&p[0]<(a-x)*(p[1]-y)/(b-y)+x)c=!c;
 }return c;
}
export function segment(p,a,b){
 const d=minus(b,a);return dist(p,mix(a,b,clamp(dot(minus(p,a),d)/(dot(d,d)||1),0,1)));
}
export function polyDist(p,g){
 if(inside(p,g))return 0;
 let v=1e9;for(let i=0,j=g.length-1;i<g.length;j=i++)v=Math.min(v,segment(p,g[j],g[i]));return v;
}
export function spline(points,smooth=true,spacing=2){
 let r=[];
 for(let i=0;i+1<points.length;i++){
  let a=points[i-1]||points[i],b=points[i],c=points[i+1],d=points[i+2]||c;
  let steps=Math.ceil(dist(b,c)/spacing);
  for(let j=0;j<steps;j++){
   const t=j/steps;
   r.push(!smooth?mix(b,c,t):b.map((x,k)=>x+.5*t*((c[k]-a[k])+t*((2*a[k]-5*x+4*c[k]-d[k])+t*(-a[k]+3*x-3*c[k]+d[k])))));
  }
 }
 r.push(points.at(-1));return r;
}
export function roundPoly(g,r){
 if(r<.02)return g;
 return g.flatMap((b,i)=>{
  const a=g[(i+g.length-1)%g.length],c=g[(i+1)%g.length],x=unit(minus(a,b)),y=unit(minus(c,b));
  const q=Math.acos(clamp(dot(x,y),-.9999,.9999))*.5;
  let t=Math.min(r/Math.tan(q),.48*Math.min(dist(b,a),dist(b,c)));
  const o=plus(b,mul(unit(plus(x,y)),t/Math.cos(q))),f=minus(plus(b,mul(x,t)),o);
  let angle=(Math.PI-2*q)*Math.sign(x[1]*y[0]-x[0]*y[1]),steps=g.length===3?14:Math.max(4,Math.ceil(Math.abs(angle)*Math.sqrt(len(f)/.11)));
  return Array.from({length:steps+1},(_,j)=>plus(o,rot(f,j*angle/steps)));
 });
}
export function outline(t,pad=0){
 if(t.kind==='plate'||t.kind==='block'){
  const x=t.w/2+pad,y=t.h/2+pad;
  return roundPoly([[-x,-y],[x,-y],[x,y],[-x,y]],t.round+pad);
 }
 const r=t.size/Math.sqrt(3)+pad*2;
 if(t.shape==='circle')return Array.from({length:48},(_,j)=>rot([t.size/2+pad,0],Math.PI*j/24));
 if(t.shape==='profile'&&t.profile)return t.profile.map(p=>mul(p,(t.size+2*pad)/t.refSize));
 return roundPoly([[0,r],[-r*.866025403784,-r/2],[r*.866025403784,-r/2]],t.round+pad);
}
export function holesOf(b,t){
 const m=axes(b,t.uv,t.angle).map,out=[];
 for(let j=0;j<t.rows;j++)for(let i=0;i<t.cols;i++){
  const id=j*t.cols+i,uv=m([(i-(t.cols-1)/2+(t.stagger&&j%2?.5:0))*t.dx,(j-(t.rows-1)/2)*t.dy]);
  let x={...t,uv,id,size:t.size*(1+t.grad/100*(t.rows===1?i/Math.max(1,t.cols-1):j/(t.rows-1))),angle:t.angle+(t.flip&&(i+j)%2?180:0)};
  x.poly=outline(x,x.shape==='triangle'?Math.min(x.edge||0,x.size*.095,b.thickness*.34):0).map(axes(b,uv,x.angle).map);
  out.push(x);
 }return out
}
export function ribSections(b,t,spacing=1.6){
 const a=spline(t.path,t.smooth,spacing);
 if(a.length<2)throw Error('请再添加一个筋线点');
 return a.map((p,i)=>{
  const {map,inv}=axes(b,p);
  const tangent=unit(minus(inv(a[i+1]||p),inv(a[i-1]||p)));
  let side=[-tangent[1],tangent[0]];
  return {p,at:w=>map(mul(side,w)),side};
 });
}
export const hole=(uv=[0,42])=>({kind:'hole',uv,edges:'both',angle:0,size:13,shape:'triangle',round:1.8,edge:0,cols:1,rows:1,dx:24,dy:22,stagger:false,flip:false,grad:0,skip:[]});
export const rib=(path=[])=>({kind:'rib',path,edges:'both',width:6,height:2,top:80,round:1,smooth:true});
export const plate=(uv=[0,42])=>({kind:'plate',uv,angle:0,w:42,h:14,round:3,height:1.5,text:'山雀',font:'Microsoft YaHei',size:8,tracking:.6,depth:.6,engrave:true,bold:true});
export function fromOriginal(b,key){
 const [type,i]=key.split(':');
 if(type==='h'){
  const r=b.holes[i],t=hole([...r.uv]),ax=axes(b,r.uv);
  t.profile=r.path.map(ax.inv);
  t.shape='profile';t.size=t.refSize=Math.round(Math.max(...t.profile.map(p=>p[0]))*10-Math.min(...t.profile.map(p=>p[0]))*10)/10;
  return {...t,origin:key};
 }
 let q=b.originals[i];
 if(q.kind==='rib')return {...rib(q.path.map(p=>[...p])),origin:key,width:b.key==='hy'&&i<3?[18,20,10][i]:(b.key==='zl'&&i==1?10.8:q.width),top:88};
 return {...plate([...q.uv]),origin:key,w:42,h:13,height:1.45,size:7};
}
export function measure(V,F){
 let volume=0,min=Infinity;
 for(let j=0;j<F.length;j+=3){
  const a=F[j]*3,b=F[j+1]*3,c=F[j+2]*3;
  let u=V[b]-V[a],v=V[b+1]-V[a+1],w=V[b+2]-V[a+2],x=V[c]-V[a],y=V[c+1]-V[a+1],z=V[c+2]-V[a+2];
  const A=v*z-w*y,B=w*x-u*z,C=u*y-v*x;
  min=Math.min(min,A*A+B*B+C*C);
  volume+=A*V[a]+B*V[a+1]+C*V[a+2];
 }
 return {volume:volume/6000,areaMin:Math.sqrt(min)/2};
}
