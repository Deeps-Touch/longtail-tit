import {PerspectiveCamera,Vector3} from 'three';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {mount} from '../scene.js';

const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search),stage=$('stage');
const modes=['side','wipe','old','new'],sides=['left','right'],label=['原版','优化版'];
const at=[0,15,163],up=[0,0,-1],views=[
 {eye:[310,-376,-174]},
 {eye:[0,14,-380]},
 {eye:[116,255,620],target:[0,10,166]},
 {eye:[544,15,163]},
 {eye:[45,-330,165],target:[0,-128,214]},
 {eye:[86,-265,74],target:[14,-112,158]},
 {eye:[-3,42,236],target:[14,-112,158]}
];
let mode=modes.includes(q.get('mode'))?q.get('mode'):'side';
let quality=q.get('quality')==='high'?'high':'low';
let active=Number.isInteger(+q.get('preset'))&&views[+q.get('preset')]?+q.get('preset'):0;
let pure=q.get('pure')==='1',frame=0,previous=0,toastTimer,redrawQueued=false;
const viewsLive=[null,null];
const rig=new PerspectiveCamera(42,1,.06,3000);
rig.up.fromArray(up);
const controls=new OrbitControls(rig,$('orbit'));
controls.rotateSpeed=.69;
controls.panSpeed=.8;
controls.enableDamping=true;
controls.dampingFactor=.14;
controls.autoRotateSpeed=.68;
controls.maxDistance=2600;
controls.minDistance=48;
controls.addEventListener('change',relay);
controls.addEventListener('start',()=>spin(false));

function relay(){
 if(redrawQueued)return;
 redrawQueued=true;
 requestAnimationFrame(()=>{
   redrawQueued=false;
   for(let i=0;i<2;i++){
    const item=viewsLive[i]?.live;
    if(!item||mode==='new'&&i===0||mode==='old'&&i===1)continue;
    const ratio=item.canvas.parentElement.clientWidth/Math.max(1,item.canvas.parentElement.clientHeight);
    const fullAngle=active===0?36:active===1||active===2?44:42;
    const fov=2*Math.atan(Math.tan(fullAngle*Math.PI/360)*Math.max(1,.88/ratio))*180/Math.PI;
    if(Math.abs(fov-item.camera.fov)>.0001){item.camera.fov=fov;item.camera.updateProjectionMatrix()}
    item.camera.position.copy(rig.position);
    item.controls.target.copy(controls.target);
    item.camera.up.copy(rig.up);
    item.camera.quaternion.copy(rig.quaternion);
    item.controls.update();
    item.refresh()
   }
 })
}
function tick(now){
 const dt=Math.min(.055,Math.max(0,now-previous)/1000);
 previous=now;
 if(!document.hidden)controls.update(dt);
 frame=requestAnimationFrame(tick)
}
const observer=new ResizeObserver(()=>{relay();requestAnimationFrame(relay)});
observer.observe(stage);
sides.forEach(id=>observer.observe($(id)));
function spin(on){
 controls.autoRotate=on;
 $('spin').setAttribute('aria-pressed',String(on))
}
function stopMomentum(){
 const previous=controls.enableDamping;controls.enableDamping=false;controls.update();controls.enableDamping=previous
}
function setPose(eye,target){
 spin(false);stopMomentum();
 rig.position.fromArray(eye);controls.target.fromArray(target);controls.update();relay()
}
function selectView(index){
 active=index;let v=views[index];setPose(v.eye,v.target||at);
 pressed('preset',String(index))
}
function zoom(k){
 spin(false);
 rig.position.sub(controls.target).multiplyScalar(k).add(controls.target);
 controls.update()
}
function pressed(attr,value){
 for(const el of document.querySelectorAll('button[data-'+attr+']'))el.setAttribute('aria-pressed',String(el.dataset[attr]===value))
}
function transition(){
 stage.dataset.mode=mode;
 document.body.classList.toggle('pure',pure);
 $('revive').hidden=!pure;
 pressed('mode',mode);pressed('quality',quality);
 const help=matchMedia('(pointer:coarse)').matches?'单指旋转 · 双指缩放或平移':'拖动旋转 · 滚轮缩放 · 右键平移';
 $('help').textContent=(mode==='wipe'?'拖动分界线对照 · ':'')+help;
 relay()
}
function note(s){
 clearTimeout(toastTimer);$('notice').textContent=s;$('notice').hidden=false;
 toastTimer=setTimeout(()=>$('notice').hidden=true,3100)
}
const urlFor=i=>'../viewer/files/'+(i===0?'scan':'scan2');
function release(i){
 const entry=viewsLive[i];if(!entry)return;
 entry.abort.abort();viewsLive[i]=null;
 $(sides[i]).querySelector('.viewport').replaceChildren()
}
async function open(i){
 release(i);
 const slot={abort:new AbortController(),live:null};viewsLive[i]=slot;
 const path=urlFor(i),src=path+'.ply',lite=path+'_lite.ply',fast=quality==='low';
 const item={id:'zhuoliang-compare-'+i,type:'splat',src,lite,target:at,up,bg:'#1b2826',fov:42,views};
 const host=$(sides[i]).querySelector('.viewport');
 const msg=document.querySelector('.status.'+sides[i]),text=msg.querySelector('span'),retry=msg.querySelector('button');
 const prefix=label[i]+(fast?' · 流畅':' · 高清');
 msg.hidden=false;msg.classList.remove('failed');retry.hidden=true;
 text.textContent=prefix+' · 读取中';
 try{
  const live=await mount(host,item,fast?lite:src,(loaded,total)=>{
   if(slot.abort.signal.aborted)return;
   text.textContent=prefix+' · '+(total&&loaded===total?'准备显示':total?Math.round(100*loaded/total)+'%':(loaded/1048576).toFixed(1)+' MB')
  },slot.abort.signal,()=>{},fast);
  if(!live||slot.abort.signal.aborted)return;
  live.controls.enabled=false;live.controls.enableDamping=false;live.controls.minDistance=controls.minDistance;live.controls.maxDistance=controls.maxDistance;
  slot.live=live;
  msg.hidden=true;relay()
 }catch(error){
  if(slot.abort.signal.aborted)return;
  msg.classList.add('failed');text.textContent=prefix+' · 暂不可用，请检查网络或切换画质。';
  retry.hidden=false;retry.onclick=()=>open(i)
 }
}
function loadNeeded(force=false){
 for(let i=0;i<2;i++){
  if(force)release(i);
  if(mode==='old'&&i===1||mode==='new'&&i===0)continue;
  if(!viewsLive[i])open(i)
 }
}
function slide(n){
 const value=Math.max(1,Math.min(99,n));
 stage.style.setProperty('--split',value+'%');
 $('grip').setAttribute('aria-valuenow',String(Math.round(value)));
 $('grip').setAttribute('aria-valuetext','原版 '+Math.round(value)+'%，优化版 '+(100-Math.round(value))+'%')
}
function drag(e){
 const rect=stage.getBoundingClientRect();slide((e.clientX-rect.x)*100/rect.width)
}
function viewURL(){
 const url=new URL(location.href);url.search='';
 const p=url.searchParams;p.set('mode',mode);p.set('quality',quality);
 p.set('preset',String(active));
 p.set('pose',[...rig.position.toArray(),...controls.target.toArray()].map(n=>+n.toFixed(4)).join(','));
 if(mode==='wipe')p.set('at',$('grip').getAttribute('aria-valuenow'));if(pure)p.set('pure','1');
 return url.href
}

for(const button of document.querySelectorAll('button[data-mode]'))button.onclick=()=>{
 mode=button.dataset.mode;transition();loadNeeded()
};
for(const button of document.querySelectorAll('button[data-preset]'))button.onclick=()=>selectView(+button.dataset.preset);
for(const button of document.querySelectorAll('button[data-quality]'))button.onclick=()=>{
 const requested=button.dataset.quality;if(quality===requested)return;
 quality=requested;transition();loadNeeded(true)
};
$('grip').onpointerdown=e=>{e.preventDefault();$('grip').setPointerCapture(e.pointerId);drag(e)};
$('grip').onpointermove=e=>{if($('grip').hasPointerCapture(e.pointerId))drag(e)};
$('grip').ondblclick=()=>slide(50);
$('grip').onkeydown=e=>{
 const n=+$('grip').getAttribute('aria-valuenow');
 const next={ArrowLeft:n-2,ArrowRight:n+2,Home:1,End:99}[e.key];
 if(next!=null){e.preventDefault();slide(next)}
};
$('fit').onclick=()=>selectView(active);
$('spin').onclick=()=>spin(!controls.autoRotate);
$('larger').onclick=()=>zoom(.82);$('smaller').onclick=()=>zoom(1/.82);
$('pure').onclick=$('revive').onclick=()=>{pure=!pure;transition()};
$('share').onclick=async()=>{
 const link=viewURL();try{await navigator.clipboard.writeText(link);note('已复制当前对比方式和机位链接')}catch{prompt('复制当前机位链接',link)}
};
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==='Escape'&&pure){pure=false;transition()}
 if(e.key==='h'||e.key==='H'){pure=!pure;transition()}
 if(e.key==='+'||e.key==='=')zoom(.82);
 if(e.key==='-')zoom(1/.82);
 if(e.key==='0')selectView(active)
});
window.addEventListener('pagehide',e=>{
 if(e.persisted)return;
 cancelAnimationFrame(frame);observer.disconnect();controls.dispose();
 for(let i=0;i<2;i++)release(i)
});
function start(){
 transition();
 slide(q.has('at')&&Number.isFinite(+q.get('at'))?+q.get('at'):50);
 selectView(active);
 const pose=(q.get('pose')||'').split(',').map(Number);
 if(pose.length===6&&pose.every(n=>Number.isFinite(n)&&Math.abs(n)<8000)&&new Vector3(...pose.slice(0,3)).distanceTo(new Vector3(...pose.slice(3)))>40)setPose(pose.slice(0,3),pose.slice(3));
 frame=requestAnimationFrame(tick);loadNeeded();window.lucide?.createIcons()
}
start()

