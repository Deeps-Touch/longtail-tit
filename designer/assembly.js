import {roundPoly,rot,outline,plus,mul,unit,cross,minus} from './surface.js';
export const mountLabels={left:'左锁座 · X−',right:'右锁座 · X+',tongue:'双阶锁舌',ear:'转轴筒'};
export function fitState(center,basis){
 return {kind:'fit',xyz:center,basis,part:'slot',dx:0,dy:0,dz:0,angle:0,w:5.8,h:3.6,round:1.8,pitch:21,safe:7.6,tip:4.4,shoulder:8.83,memo:''}
}
export function place(view,ref){
 const [u,v,z]=ref.basis;
 const camera=view.camera;
 view.orientation='local';view.toggleMap(false);
 camera.up.fromArray(v);view.controls.target.fromArray(ref.xyz);
 camera.position.fromArray(plus(ref.xyz,mul(z,-620)));
 camera.near=540;camera.far=4200;camera.zoom=ref.part==='tongue'?4.3:5.4;
 camera.updateProjectionMatrix();view.controls.update();view.request()
}
export function proposed(t){
 if(t.part!=='tongue')return outline({...t,kind:'block'});
 let h=t.h,low=Math.min(t.shoulder??8.83,h);
 let points=Array.from({length:49},(_,i)=>{let x=i/24-1;return [x*t.w/2,low+(h-low)*(1-x*x)-h/2]});
 points.push([t.w/2,-h/2],[-t.w/2,-h/2]);
 return roundPoly(points,t.round);
}
export function fitDiagram(t){
 const span=Math.max(t.w+t.pitch,50)+16;
 const svgPoints=pts=>pts.map(([x,y])=>x.toFixed(3)+','+(-y).toFixed(3)).join(' ');
 const ref=t.anchor?'<g fill="none" stroke="#577471" stroke-width=".38" stroke-dasharray="1.2,1">'+(t.part==='slot'?[-10.5,10.5].map(x=>'<rect x="'+(x-2.9)+'" y="-1.8" width="5.8" height="3.6" rx="1.8"/>').join(''):'<path d="M-23,0H23"/>')+'</g>':'';
 let paths='';
 for(let c of t.part==='slot'?[-t.pitch/2,t.pitch/2]:[0]){
  const move=p=>plus(rot(plus([c,0],p),t.angle*Math.PI/180),[t.dx,t.dy]);
  if(t.part==='slot'){
   let [x,y]=move([0,0]);
   paths+='<circle cx="'+x+'" cy="'+(-y)+'" r="'+t.safe+'" fill="#a1c8ba40" stroke="#357364" stroke-width=".25"/>';
  }
  paths+='<polygon points="'+svgPoints(proposed(t).map(move))+'" fill="#e5895544" stroke="#b44f22" stroke-width=".42"/>';
 }
 return '<svg class="drawing" viewBox="'+[-span/2,-24,span,48].join(' ')+'"><path stroke="#bdccc5" stroke-width=".15" d="M-100,0H100M0,-50V50"/>'+ref+paths+'</svg>'
}
