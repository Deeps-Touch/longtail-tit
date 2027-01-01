import {fitTitle,activePart,isSlot,isEar,isBand} from './fittings.js?v=12';
import {proposed} from './assembly.js?v=12';
import {paint} from './atlas.js';
import * as G from './surface.js';
export function annotate(view,c,{b,doc,sel,mode,index,stats,showAll,clean,compare,hover,snap,shield}){
 view.handles=[];view.targets=[];
 if(view.flat){
  if(compare&&snap){doc=snap.doc;stats=snap.stats;sel=hover='';showAll=false}
  paint(view,c,b,doc,shield||(compare&&!snap));
 }
 if(!b||shield||(compare&&(!view.flat||!snap))||(clean&&!view.flat))return;
 const teal='#007a69',orange='#d3622a',blue='#2962aa',accent='#a64525',ghost='rgba(14,75,63,.56)';
 const line=(p,color,w=2,close=false,fill='',dashed=false)=>{
  if(!p.length)return;
  c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  if(close)c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}
  c.lineJoin='round';c.lineCap='round';c.strokeStyle=color;c.lineWidth=w;c.setLineDash(dashed?[6,4]:[]);c.stroke();c.setLineDash([])
 };
 const tag=([x,y],text,color)=>{
  c.font='600 11px "Microsoft YaHei UI",sans-serif';let w=c.measureText(text).width+14;
  x=G.clamp(x-w/2,4,view.w-w-4);y=G.clamp(y-10,4,view.h-24);
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,20,5);c.fill();
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x+w/2,y+10)
 };
 const knob=(pt,id,i=-1)=>{
  c.lineWidth=2;c.strokeStyle='#fff';c.beginPath();c.arc(...pt,i===index?6:5,0,2*Math.PI);c.fillStyle=i===index?orange:teal;c.fill();c.stroke();
  view.handles.push({pt,id,i})
 };
 const uv=p=>view.screen(p),shape=(g,...a)=>line(g.map(uv),...a);
 const hide=new Set([...doc.hidden,...doc.items.filter(t=>!t.off).map(t=>t.origin)]);
 if(b.plane){
  const points=Array.from({length:90},(_,i)=>G.rot([b.window.radius,0],2*Math.PI*i/90));
  line(points.map(([x,y])=>view.world(G.plus(b.center,G.plus(G.mul(b.plane[0],x),G.mul(b.plane[1],y))))),teal,1.5,true,'',true)
 }
 b.holes.forEach((h,i)=>{
  const id='h:'+i;
  if(sel===id||hover===id||(showAll&&!hide.has(id))){
   shape(h.path,sel===id?orange:ghost,sel===id?2.5:1,true,sel===id?'#f7984e44':'',hide.has(id));
   if(sel===id||showAll)tag(uv(h.uv),String(i+1),sel===id?orange:teal)
  }
 });
 b.originals.forEach((r,i)=>{
  const id='r:'+i;
  if(sel===id||hover===id)shape(r.edge,sel===id?orange:teal,1.8,true,'#f49d4d35',hide.has(id));
 });
 for(let t of doc.items){
  if(t.off)continue;
  const selected=t.id===sel,color=selected?orange:teal;
  if(t.kind==='fit'||t.kind==='note'){
   if(clean||compare)continue;
   const p=view.world(t.xyz),n=doc.items.filter(q=>['note','fit'].includes(q.kind)).indexOf(t)+1;
   if(p[0]<-15||p[1]<-15||p[0]>view.w+15||p[1]>view.h+15)continue;
   const box=[G.clamp(p[0]+(p[0]>view.w*.57?-68:68),53,view.w-53),G.clamp(p[1]-38,68,view.h-40)];
   if(t.kind==='fit'){
    const [u,v,z]=t.basis;
    const point=q=>{let [x,y]=G.rot(q,t.angle*Math.PI/180);return view.world(G.plus(t.xyz,G.plus(G.mul(u,x+t.dx),G.plus(G.mul(v,y+t.dy),G.mul(z,t.dz)))))};
    for(let dx of t.part==='slot'?[-t.pitch/2,t.pitch/2]:[0]){
     const path=proposed(t).map(([x,y])=>point([x+dx,y]));
     line(path,accent,2,true,'#ed6b3230',true);
     if(t.part==='slot')line(Array.from({length:48},(_,i)=>point(G.plus([dx,0],G.rot([t.safe,0],i*Math.PI/24)))),accent,1.2,true,'',true);
    }
   }
   line([p,box],blue,1.6);tag(box,n+' · '+(t.memo||t.name).slice(0,12),blue);tag(p,String(n),blue);
   view.targets.push({pt:p,id:t.id},{pt:box,id:t.id});
   continue
  }
  if(view.flat&&(compare||clean)&&t.kind!=='hole')continue;
  if(t.kind==='rib'){
   if(t.path.length>1){
    const r=G.ribSections(b,t,2);
    if(selected)shape(r.map(a=>a.at(-t.width/2)).concat(r.map(a=>a.at(t.width/2)).reverse()),orange,1.2,true,'#ef772620');
    line(r.map(a=>view.screen(a.p,b.thickness+t.height)),selected?orange:ghost,selected?2.4:1.5,false,'',!selected);
    for(let j=0;j<r.length;j+=2)view.targets.push({pt:uv(r[j].p),id:t.id})
   }
   if(selected)t.path.forEach((p,i)=>knob(uv(p),t.id,i));continue
  }
  const ax=G.axes(b,t.uv,t.angle).map;
  if(t.kind==='hole'){
   for(let q of G.holesOf(b,t)){
    const off=t.skip.includes(q.id)||stats?.skipped?.some(s=>s.id===t.id&&s.index===q.id);
    if(!off||(selected&&!clean))shape(q.poly,off?'#ad6851':selected?orange:ghost,selected?1.9:1.1,true,view.flat&&!off?'#fafbf9':selected&&!off?'#ee893515':'',off);
    view.targets.push({pt:uv(q.uv),id:t.id,part:q.id})
   }
  }else{
   shape(G.outline(t).map(ax),t.kind==='block'?blue:color,selected?2:1.3,true,t.kind==='block'?'#4872be38':'',true);
   if(t.kind==='plate'&&selected&&t.glyphs)for(let g of t.glyphs)line(g.map(p=>view.screen(ax(p),(t.origin?5.5:b.thickness)+t.height)),teal,.85,true);
  }
  view.targets.push({pt:uv(t.uv),id:t.id});
  if(selected&&!clean)knob(uv(t.uv),t.id);
 }
}
export function proposal(view,b,doc,stats,valid,label){
 const notes=doc.items.filter(t=>['fit','note'].includes(t.kind)&&!t.off),rows=notes.flatMap((t,i)=>{
  const specs=t.kind==='fit'?' · '+t.angle+'° · '+t.w+' × '+t.h+' mm · R'+t.round+' · Δ '+[t.dx,t.dy,t.dz].join(' / ')+' mm'+(t.part==='slot'?' · 孔距 '+t.pitch+' · 留实 '+t.safe:t.part==='tongue'?' · 舌厚 '+t.tip+' · 肩高 '+t.shoulder:''):'';
  let str=(i+1)+'　'+t.name+'　'+t.memo+specs;return str.match(/.{1,72}/gu)||[]
 });
 for(const k of Object.keys(doc.mount||{})){
  const p=activePart(b,doc.mount,k);
  const spec=k==='tongue'?'下移 '+p.lower+'　放平 '+p.pitch+'°　侧端下坡 '+p.fall+'　宽 '+p.width+'　中厚 '+p.center+'　端厚 '+p.sides:
   isSlot(k)?'U '+p.u+'　V '+p.v+'　'+p.length+' × '+p.width+'　旋转 '+p.angle+'°　安全半径 '+p.safe+'　留料 '+p.land:
   isEar(k)?'回缩 '+p.pull+'　内收 '+p.inset+'　中心 '+p.station+'　影响半长 '+p.span+(b.fittings[k].profile?'　外 R'+p.outer+'　内 R'+p.inner:''):
   '区间 '+p.start+'% 至 '+p.finish+'%　外 R'+p.outer+'　内 R'+p.inner;
  rows.push('装配　'+fitTitle[k]+'　·　'+spec)
 }
 const c=document.createElement('canvas');c.width=1800;c.height=1230+52*rows.length;
 const p=c.getContext('2d');p.fillStyle='#fafaf6';p.fillRect(0,0,c.width,c.height);
 const text=(s,x,y,n=24,color='#28423c')=>{p.font='500 '+n+'px "Microsoft YaHei UI"';p.fillStyle=color;p.fillText(s,x,y)};
 text('长尾山雀    /    头壳修改方案',60,72,35);text(label+'　·　'+(valid?'几何复核通过':'草图 · 当前实体为上次有效版本'),990,72,28,valid?'#1f6552':'#bf5427');
 p.fillStyle='#eaf0eb';p.fillRect(50,110,1700,965);
 const r=Math.min(1690/view.w,960/view.h),w=view.w*r,h=view.h*r;
 for(let img of view.flat?[view.ctx.canvas]:[view.canvas,view.ctx.canvas])p.drawImage(img,900-w/2,593-h/2,w,h);
 text('打印坐标 mm   ·   '+doc.items.length+' 项设计   ·   '+Object.keys(doc.mount||{}).length+' 处装配参数   ·   提案与批注仅用于沟通',60,1140,24);
 text('原件指纹  '+b.sha.slice(0,20)+(valid&&stats?'     净体积 '+stats.volume.toFixed(2)+' cm³     实心估重 '+(stats.volume*doc.rules.density).toFixed(1)+' g':''),60,1189,23,'#48665e');
 rows.forEach((s,i)=>text(s,60,1250+52*i,22));
 return c
}
