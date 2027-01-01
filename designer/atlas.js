// Flat planning view of the native shell chart. Dimensions are recovered on the surface.
import * as G from './surface.js';
function background(b){
 const map=document.createElement('canvas');map.width=map.height=520;
 const c=map.getContext('2d'),im=c.createImageData(520,520);
 for(let i=0;i<520*520;i++){
  let f=i*4,k=b.field[f+3];if(k<100)continue;
  let t=(b.field[f]-b.field[f+1])*b.field[f+2]/3276800;
  let s=G.clamp((t-b.thickness)/1.95,0,1);
  const j=((519-(i/520|0))*520+i%520)*4;
  im.data.set(k<400?[225,144,102,255]:[184-108*s,209-77*s,199-84*s,255],j)
 }
 c.putImageData(im,0,0);return map
}
export function paint(view,ctx,b,doc,asOriginal){
 if(!view.chartImage)view.chartImage=background(b);
 const k=view.mapScale(),[x,y]=view.onMap([0,0]);
 ctx.fillStyle='#eef2ef';ctx.fillRect(0,0,view.w,view.h);
 ctx.drawImage(view.chartImage,x-260*k,y-260*k,520*k,520*k);
 ctx.beginPath();
 for(let i=-260;i<=260;i+=20){
  ctx.moveTo(x+i*k,0);ctx.lineTo(x+i*k,view.h);ctx.moveTo(0,y+i*k);ctx.lineTo(view.w,y+i*k);
 }
 ctx.lineWidth=.65;ctx.strokeStyle='#2549422c';ctx.stroke();
 const fill=(g,color,stroke='#375e51')=>{
  ctx.beginPath();g.forEach(([x0,y0],i)=>i?ctx.lineTo(x+x0*k,y-y0*k):ctx.moveTo(x+x0*k,y-y0*k));
  ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=.85;ctx.stroke()
 };
 const hide=new Set(asOriginal?[]:[...doc.hidden,...doc.items.filter(t=>!t.off).map(t=>t.origin)]);
 b.originals.forEach((r,i)=>{if(hide.has('r:'+i))fill(r.edge,'#b9d0c6','#759c8c')});
 b.holes.forEach((r,i)=>{if(!hide.has('h:'+i))fill(r.path,'#f9faf7')});
 if(asOriginal)return;
 for(let t of doc.items){
  if(t.off)continue;
  if(t.kind==='rib'&&t.path.length>1){
   const p=G.ribSections(b,t);
   fill(p.map(a=>a.at(-t.width/2)).concat(p.map(a=>a.at(t.width/2)).reverse()),'#478477')
  }
  if(t.kind==='plate')fill(G.outline(t).map(G.axes(b,t.uv,t.angle).map),'#edd5a8');
 }
}
export function attach(view){
 view.mapZoom=1;view.shift=[0,0];
 view.mapScale=()=>Math.min((view.w-22)/520,(view.h-84)/520)*view.mapZoom;
 view.onMap=([x,y])=>[view.w/2+x*view.mapScale()+view.shift[0],view.h/2+7-y*view.mapScale()+view.shift[1]];
 view.offMap=([x,y])=>[(x-view.w/2-view.shift[0])/view.mapScale(),(view.h/2+7+view.shift[1]-y)/view.mapScale()];
 view.toggleMap=on=>{
  view.flat=on;view.controls.enabled=!on;view.canvas.style.opacity=on?0:1;
  document.querySelector('[data-act=map]').classList.toggle('active',!!on);
  view.request()
 };
 view.canvas.addEventListener('wheel',e=>{
  if(!view.flat)return;e.preventDefault();
  const xy=view.local(e),u=view.offMap(xy);
  view.mapZoom=G.clamp(view.mapZoom*Math.exp(-e.deltaY*.0014),.65,10);
  view.shift=G.plus(view.shift,G.minus(xy,view.onMap(u)));view.request();
 },{passive:false});
 let last;
 view.canvas.addEventListener('pointerdown',e=>{if(view.flat&&e.button===2){last=view.local(e);view.canvas.setPointerCapture(e.pointerId)}});
 view.canvas.addEventListener('pointermove',e=>{if(last&&view.flat){view.shift=G.plus(view.shift,G.minus(view.local(e),last));last=view.local(e);view.request()}});
 view.canvas.addEventListener('pointerup',()=>last=null);
 view.canvas.addEventListener('contextmenu',e=>e.preventDefault())
}
