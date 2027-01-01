import {minus,plus,mul,unit,cross,dot,dist,len,measure,clamp} from './surface.js';
import {verifyTopology} from './check.js';
import {fail} from './constraints.js';
export const known={hy:'0132b4fa24e1e0a41e3e7043b548a673511fac1ad0ff621e6ecaa6a86883c0c0',hz:'59d2485bd7c8c1a2df82b7482a51df2eeca66e83309b8609b2ad220aba937e84',zh:'6e9d75abbf615d33a1c9087053bc342137ec8ab44a6b9b47dafd518c02c046fe',zl:'8b5703c3102df057382ef1fd2c3a102fb98cfd49044b6de31a74c6e330828f77'};
export async function hash(buf){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),b=>b.toString(16).padStart(2,'0')).join('')}
export function readSTL(buf,sha){
 if(buf.byteLength<84||buf.byteLength>128*1024*1024)fail('请使用小于 128 MB 的完整 STL');
 const data=new DataView(buf),count=data.getUint32(80,true);
 let ascii=null;
 if(buf.byteLength!==84+50*count){
  const txt=new TextDecoder().decode(buf);
  if(!txt.trim().startsWith('solid'))fail('STL 文件大小与三角面数量不符');
  ascii=Array.from(txt.matchAll(/vertex\s+([-.+eE\d]+)\s+([-.+eE\d]+)\s+([-.+eE\d]+)/g),m=>m.slice(1).map(Number));
 }
 const nf=ascii?ascii.length/3:count;
 if(!Number.isInteger(nf)||nf<4||nf>1600000)fail('支持 4 至 160 万面的 STL，单位 mm');
 const F=new Uint32Array(nf*3),v=new Float32Array(F.length*3),h=1<<Math.ceil(Math.log2(nf*2)),first=new Int32Array(h),links=new Int32Array(F.length);
 const f32=new Float32Array(3),bits=new Uint32Array(f32.buffer);
 let n=0;
 for(let i=0;i<nf*3;i++){
  const offset=96+50*Math.floor(i/3)+12*(i%3);
  for(let j=0;j<3;j++){
   let x=ascii?ascii[i][j]:data.getFloat32(offset+j*4,true);
   if(!Number.isFinite(x)||Math.abs(x)>10000)fail('坐标无效，请检查单位与模型原点');
   f32[j]=x===0?0:x
  }
  const key=(Math.imul(bits[0],25374839)^Math.imul(bits[1],83492791)^Math.imul(bits[2],73856093))&(h-1);
  let z=first[key]-1;
  while(z>=0&&(v[z*3]!==f32[0]||v[z*3+1]!==f32[1]||v[z*3+2]!==f32[2]))z=links[z]-1;
  if(z===-1){z=n++;v.set(f32,z*3);links[z]=first[key];first[key]=z+1}
  F[i]=z
 }
 const V=v.slice(0,n*3),genus=1-(n-nf/2)/2;
 if(!Number.isInteger(genus)||genus<0)fail('STL 拓扑异常，请使用封闭单件');
 verifyTopology(V,F,genus);
 const stats=measure(V,F);
 if(stats.areaMin<1e-11||stats.volume<=0)fail('检测到退化面或反向实体，请先修复源文件');
 return {V,F,n,nAll:n,nf,genus,sha,key:'custom',holes:[],originals:[],center:[0,0,0],lock:new Uint8Array(nf).fill(1),count:nf,field:new Uint16Array(520*520*4),thickness:3}
}
// A user-picked inner sheet, expressed in its tangent plane. Rasterize only
// the nearest two opposing surfaces. Reject ambiguous rays and steep returns.
export function windowAt(b,center,normal,radius){
 const z=mul(unit(normal),-1),u=unit(cross(Math.abs(z[1])<.91?[0,1,0]:[1,0,0],z)),v=cross(u,z);
 const {F,V,n,nf}=b,coords=new Float32Array(n*3);
 for(let i=0;i<n;i++){
  const x=minus([V[i*3],V[i*3+1],V[i*3+2]],center);
  coords[i*3]=dot(x,u);coords[i*3+1]=dot(x,v);coords[i*3+2]=dot(x,z)
 }
 const len=520*520,hi=new Float32Array(len).fill(-Infinity),lo=new Float32Array(len).fill(Infinity),steep=new Uint8Array(len),lock=new Uint8Array(nf).fill(1);
 const limit=radius+4,valid=new Uint8Array(len),used=[];
 for(let i=0;i<nf;i++){
  const a=F[i*3]*3,c=F[i*3+1]*3,d=F[i*3+2]*3;
  const x=coords[a],y=coords[a+1],r=coords[a+2],p=coords[c],q=coords[c+1],s=coords[c+2],m=coords[d],l=coords[d+1],t=coords[d+2];
  const x0=Math.max(-limit,Math.ceil(Math.min(x,p,m))),x1=Math.min(limit,Math.floor(Math.max(x,p,m))),y0=Math.max(-limit,Math.ceil(Math.min(y,q,l))),y1=Math.min(limit,Math.floor(Math.max(y,q,l)));
  if(Math.min(r,s,t)>26||Math.max(r,s,t)<-22||x0>limit||x1<-limit||y0>limit||y1<-limit)continue;
  const A=p-x,B=q-y,C=m-x,D=l-y,K=A*D-B*C;
  if(Math.min(r,s,t)>-22&&Math.max(r,s,t)<26&&Math.max(Math.hypot(x,y),Math.hypot(p,q),Math.hypot(m,l))<=radius)lock[i]=0;
  if(Math.abs(K)<1e-9)continue;
  const slope=Math.hypot(((s-r)*D-(t-r)*B)/K,((t-r)*A-(s-r)*C)/K);
  for(let j=y0;j<=y1;j++)for(let h=x0;h<=x1;h++){
   const b0=((h-x)*D-(j-y)*C)/K,b1=((j-y)*A-(h-x)*B)/K;
   if(b0<-.00001||b1<-.00001||b0+b1>1.00001)continue;
   const dep=r+b0*(s-r)+b1*(t-r),id=(j+260)*520+h+260;
   if(dep< -22||dep>26)continue;
   if(slope>.88)steep[id]=1;
   if(K<0){if(hi[id]>-Infinity&&Math.abs(hi[id]-dep)>.02)steep[id]=1;hi[id]=Math.max(hi[id],dep)}
   else {if(lo[id]<Infinity&&Math.abs(lo[id]-dep)>.02)steep[id]=1;lo[id]=Math.min(lo[id],dep)}
  }
 }
 const field=new Uint16Array(len*4),mid=260*521,wall=hi[mid]-lo[mid];
 if(wall<.8||wall>12||!Number.isFinite(wall)||Math.abs(lo[mid])>.6)fail('请选择平缓、完整的内壁，避开孔边或筋顶');
 for(let y=-limit;y<=limit;y++)for(let x=-limit;x<=limit;x++){
  const i=mid+520*y+x,t=hi[i]-lo[i];
  if(steep[i]||!Number.isFinite(t)||Math.abs(t-wall)>Math.max(.3,wall*.25)||Math.hypot(x,y)>radius)continue;
  valid[i]=1;field[4*i]=Math.round((hi[i]+128)*160);field[4*i+1]=Math.round((lo[i]+128)*160);field[4*i+2]=20480;field[4*i+3]=160;
 }
 for(let i=0;i<len;i++)if(valid[i]){
  let pass=true;
  for(let y=-3;y<=3&&pass;y++)for(let x=-3;x<=3;x++)if(!valid[i+520*y+x]){pass=false;break}
  if(pass)field[4*i+3]=480;
 }
 if(field[4*mid+3]!==480)fail('局部有陡坡、空洞或厚度突变，请另选工作面');
 return {...b,plane:[u,v,z],center,lock,count:lock.reduce((a,c)=>a+c,0),field,thickness:wall,window:{center,normal,radius}}
}
