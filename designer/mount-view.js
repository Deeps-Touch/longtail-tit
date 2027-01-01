import * as G from './surface.js';
import {fitKeys,fitTitle,neutral,activePart,isEar,isSlot,isBand,bandFrame,slotShape,fittingFrame,station,earLine,side,numberRanges,kindOf} from './fittings.js?v=14';
import {bladeShape} from './blade.js?v=14';
const {plus,minus,mul,unit,cross,dist,dot,clamp}=G;
export function locateMount(b,xyz){
 if(!b.fittings||!xyz)return '';
 for(const k of fitKeys(b)){
  const f=fittingFrame(b,k),[x,y,z]=f.local(xyz);
  if(k==='tongue'&&Math.abs(x)<27&&y>(b.key==='hy'?-3.2:-.55)&&y<21&&Math.abs(z)<7)return k;
  if(isSlot(k)&&Math.hypot(x-station(k),y)<7.5&&Math.abs(z)<8)return k;
  if(((isEar(k)&&Math.abs(z)<32&&x>23)||isBand(k))&&b.fittings[k].rail.some(e=>dist(xyz,e.slice(1,4))<6))return k
 }
 return ''
}
export function mountCamera(view,b,k,p,preset='iso',safe=false){
 const f=fittingFrame(b,k),{u,v,z,global}=f;
 const P=view.camera;let target,axis,up,span,cut=55;
 if(k==='tongue'){
  target=global([0,6,.45]);
  const sets={plane:[z,v,78],profile:[mul(u,-1),z,43],end:[plus(v,mul(z,.08)),z,77],iso:[plus(plus(mul(u,-.58),mul(v,.97)),mul(z,1.15)),z,86]};
  [axis,up,span]=sets[preset]||sets.iso;
  if(preset==='profile')cut=25.8;
  if(preset==='seatL'||preset==='seatH'){
   const sign=preset==='seatH'?1:-1;
   target=global([p.shift+sign*p.width/2,-.64,-.56]);
   axis=plus(plus(mul(u,sign*.095),v),mul(z,.125));up=z;span=29;cut=30
  }
 }else if(isBand(k)){
  const basis=bandFrame(b,k,p);target=basis.center;
  span=clamp((p.finish-p.start)*b.fittings[k].rail.at(-1)[0]*.0135,88,255);
  axis=unit(plus(mul(basis.z,preset==='outer'?1:-1),mul(basis.v,-.58)));up=mul(basis.v,-1);
  if(preset==='profile'){axis=unit(minus(mul(basis.v,-1),mul(basis.z,.27)));up=basis.z}
  cut=100
 }else if(isEar(k)){
  let line=earLine(b,k,p),c=line.reduce((a,d)=>Math.abs(d.s-p.station)<Math.abs(a.s-p.station)?d:a);
  target=c.pos;axis=mul(c.out,-1);up=mul(v,-1);span=138;
  if(preset==='outer')axis=c.out;
  if(preset==='profile'){axis=unit(minus(mul(c.into,-1),mul(c.out,.35)));up=c.out;span=94}
  if(preset==='iso')axis=plus(axis,mul(c.into,-.38));
  cut=84;
 }else{
  target=global([preset==='pair'?0:station(k)+p.u,p.v,-1.65]);
  axis=mul(z,f.hand*(preset==='inside'?-1:1));up=v;
  span=preset==='pair'?61:safe?Math.max(30,p.safe*2.75):31;
  cut=18
 }
 view.orientation='local';view.mat.uniforms.keySide.value=preset==='seatH'?1:-1;view.toggleMap(false);
 axis=unit(axis);up=unit(minus(up,mul(axis,dot(up,axis))));
 P.up.fromArray(up);P.position.fromArray(plus(target,mul(axis,740)));
 view.controls.target.fromArray(target);P.near=740-cut;P.far=740+(isSlot(k)?18:isEar(k)?100:87);
 P.zoom=clamp(Math.min((P.right-P.left)/span,(P.top-P.bottom)/(isSlot(k)?span*.89:span*.84)),.3,32);
 P.updateProjectionMatrix();view.controls.update();view.request()
}
export function drawMount(view,c,b,k,p,editable,safe,pose){
 if(!b.fittings?.[k]||view.flat||k==='tongue'&&(pose==='seatL'||pose==='seatH'))return;
 c.save();c.lineCap='round';c.lineJoin='round';
 const frame=fittingFrame(b,k),{global}=frame;
 const blue='#096958',gray='#737D7E',amber='#bd551d',iris='#3167a6';
 const stroke=(pts,color=blue,dash=false,closed=false,width=2,fill='')=>{
  c.beginPath();pts.forEach((p,i)=>{const a=view.world(p);if(i)c.lineTo(...a);else c.moveTo(...a)});
  if(closed)c.closePath();if(fill){c.fillStyle=fill;c.fill()}
  c.strokeStyle=color;c.setLineDash(dash?[5,4]:[]);c.lineWidth=width;c.stroke();c.setLineDash([])
 };
 const mark=(a,txt,tint=blue,dx=0,dy=0)=>{
  c.font='600 11px "Microsoft YaHei UI",sans-serif';const w=c.measureText(txt).width+14;
  const x=clamp(a[0]+dx-w/2,5,view.w-w-5),y=clamp(a[1]+dy-10,5,view.h-24);
  c.fillStyle=tint;c.beginPath();c.roundRect(x,y,w,21,6);c.fill();
  c.textBaseline='middle';c.textAlign='center';c.fillStyle='#fff';c.fillText(txt,x+w/2,y+11);
 };
 const point=(v,ctrl,txt,dx,dy,axes,ink=blue)=>{
  if(!editable)return;
  const pt=view.world(v);
  if(axes.length&&axes.some(q=>dist(view.world(plus(v,q)),pt)<.5))return;
  const handle={id:'mount:'+k+(safe?':safe':''),i:-1,part:k,ctrl,pt,basis:axes.map(q=>minus(view.world(plus(v,q)),pt)),before:structuredClone(p)};
  c.beginPath();c.arc(...pt,6,0,Math.PI*2);c.fillStyle=ink;c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke();
  mark(pt,txt,ink,dx,dy);view.handles.push(handle)
 };
 if(isSlot(k)){
  const center=[station(k)+p.u,p.v],at=([x,y])=>global([x,y,-1.75]);
  const old=slotShape(k,neutral(b,k)),shape=slotShape(k,p);
  const ring=Array.from({length:97},(_,i)=>plus(center,G.rot([p.safe,0],i*Math.PI/48)));
  stroke(ring.map(at),iris,true,true,1.45,'rgba(32,105,187,.045)');
  stroke(old.map(at),gray,true,true,1.3);
  stroke(slotShape(k,p,p.land).map(at),amber,true,true,1.25);
  stroke(shape.map(at),blue,false,true,2.1,'rgba(9,105,88,.08)');
  if(safe){
   const a=ring[0];point(at(a),'safe',p.safe.toFixed(1)+' mm',0,-23,[frame.u],iris)
  }else point(at(center),'move','移孔',0,-28,[frame.u,frame.v]);
  if(!editable)mark(view.world(at([center[0],center[1]+p.width/2+1.5])),fitTitle[k]+' · 锁定',blue)
 }else if(k==='tongue'){
  const m=bladeShape(b,p);
  const contour=(q,front)=>{
   let s=bladeShape(b,q),r=[];
   for(let i=0;i<=140;i++){
    const x=s.w*(i/70-1),y=s.end(x);
    r.push(global([x+q.shift,y,s.face(x,y,front)]))
   }
   return r
  };
  const old=neutral(b,k);
  const profile=q=>{
   const s=bladeShape(b,q);
   return [[0,true],[q.reach,true],[q.reach,false],[0,false]].map(([y,f])=>global([q.shift,y,s.face(0,y,f)]))
  };
  const nearSide=Math.abs(dot(unit(minus(view.camera.position.toArray(),view.controls.target.toArray())),frame.u))>.84;
  if(nearSide){
   const a=profile(p);
   stroke(profile(old),gray,true,true,1.5);stroke(a,blue,false,true,2,'#09695816');
   point(a[0],'lower','下移',20,-27,[mul(frame.z,-1)]);
   point(a[1],'pitch','放平角',-14,-27,[frame.z],amber)
  }else{
   stroke(contour(old,true),gray,true,false,1.45);
   const upper=contour(p,true),lower=contour(p,false);
   stroke(upper);stroke(lower,blue,false,false,1.45);
   for(let s of [-m.w,m.w])stroke([0,m.end(s)].map(y=>global([s+p.shift,y,m.face(s,y,true)])),blue);
   const e=global([p.shift,0,m.face(0,0,true)]);
   if(pose==='end'){
    point(upper[70],'lower','下移',0,-27,[mul(frame.z,-1)]);
    point(lower[70],'center','中厚',0,27,[mul(frame.z,-1)],amber)
   }else{
    point(upper[70],'reach','伸出',0,-27,[frame.v]);
    point(upper[140],'width','总宽',24,-19,[frame.u],amber);
    point(e,'shift','横移',0,26,[frame.u])
   }
  }
 }else{
  const native=earLine(b,k,p,false),line=earLine(b,k,p);
  stroke(native.map(d=>d.pos),gray,true,false,1.8);
  stroke(line.filter(d=>d.factor>.004).map(d=>d.pos),blue,false,false,3.1);
  const at=s=>line.reduce((a,d)=>Math.abs(d.s-s)<Math.abs(a.s-s)?d:a);
  if(isBand(k)){
   const full=line.at(-1).s;
   for(let a of ['start','finish']){
    const s=p[a]*full/100,mid=at(s);
    let u=unit(minus(at(s+2).pos,at(s-2).pos));
    if(editable)point(mid.pos,a,(a==='start'?'起点 ':'终点 ')+p[a]+'%',0,a==='start'?-23:24,[mul(u,full/100)],a==='start'?blue:iris);
    else mark(view.world(mid.pos),a==='start'?'起点':'终点',blue,0,-20)
   }
   c.restore();return
  }
  const middle=at(p.station),end=at(p.station+p.span);
  let t=unit(minus(at(p.station+2).pos,at(p.station-2).pos));
  point(middle.pos,'station','移动中心',0,-26,[t]);
  let v=plus(middle.pos,mul(middle.into,8));
  stroke([middle.pos,v],amber,true,false,1.6);
  point(v,'pull','回缩',12,25,[middle.into],amber);
  let h=unit(minus(at(end.s).pos,at(end.s-2).pos));
  point(end.pos,'span','半长',0,-22,[h],iris);
  if(!editable)mark(view.world(v),fitTitle[k]+' · 锁定');
 }
 c.restore()
}
export function dragFit(d,motion){
 let [u,v]=d.basis;
 const n=dot(motion,u)/Math.max(.0001,dot(u,u));
 const snap=(key,val)=>{
  const [a,b,s]=numberRanges[kindOf(d.part)][key];
  return Number(clamp(Math.round(val/s)*s,a,b).toFixed(3))
 };
 let p=d.before,a=d.ctrl;
 if(a==='move'){
  const det=u[0]*v[1]-v[0]*u[1];
  if(Math.abs(det)<.05)return {};
  return {u:snap('u',p.u+(v[1]*motion[0]-v[0]*motion[1])/det),v:snap('v',p.v+(u[0]*motion[1]-u[1]*motion[0])/det)}
 }
 if(a==='start')return {start:Math.min(p.finish-5,snap(a,p.start+n))};
 if(a==='finish')return {finish:Math.max(p.start+5,snap(a,p.finish+n))};
 if(a==='pitch')return {pitch:snap('pitch',Math.atan(Math.tan(p.pitch*Math.PI/180)+n/p.reach)*180/Math.PI)};
 return {[a]:snap(a,p[a]+n*(a==='width'?2:1))}
}
