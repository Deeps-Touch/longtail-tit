import {contents,link,comparison,filesFor} from './catalog.js?v=hy278r1';
import {viewsFor} from './catalog.js?v=hy278r1';
import {mount} from './scene.js?v=1711';
import {lighting} from '../lighting.js?v=1711';
import {focus,configure,scaledInfo,measuring} from './fit.js?v=1711';

const $=id=>document.getElementById(id),all=q=>Array.from(document.querySelectorAll(q)),icon=n=>'<i data-lucide="'+n+'"></i>';
const esc=x=>String(x??'').replace(/[&<>"']/g,y=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[y]));
const redraw=()=>{window.lucide?.createIcons();for(const el of all('button[title],a[title]'))el.setAttribute('aria-label',el.title)};
const q=new URLSearchParams(location.search),asHead=n=>Math.max(52,Math.min(66,Math.round((Number(n)||59)*10)/10));
const sizeStr=n=>n>=1e6?(n/1e6).toFixed(1)+' MB':n?Math.ceil(n/1000)+' KB':'';
let library=[],item,live,measure,controller,info,spin=false,manual=false,timer,previousFocus;
let current=+q.get('view')||0,head=asHead(q.get('head')),quality=q.get('quality')==='high'?'high':'low',pure=q.get('pure')==='1';
let panel='',pose=q.get('pose'),startTool=q.get('tool')||'';
const original=()=>item&&item.isZL&&!item.scan;
const name=()=>item.family+' · '+item.name;
const work=(tool='fit')=>link(item,head,tool);
function toast(message){
 clearTimeout(timer);$('toast').textContent=message;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,2900)
}
function url(withPose=false){
 const p=new URLSearchParams({model:item.model,variant:item.variant,quality});
 if(current)p.set('view',String(current));
 if(pure)p.set('pure','1');
 if(original()&&head!==59)p.set('head',String(head));
 if(withPose&&live)p.set('pose',[...live.camera.position.toArray(),...live.controls.target.toArray()].map(a=>+a.toFixed(7)).join(','));
 return new URL('?'+p,location.href).href
}
function replace(){if(item)history.replaceState(null,'',url())}
async function share(){
 const href=url(true);try{await navigator.clipboard.writeText(href);toast('已复制版本、画质与当前机位链接')}catch{prompt('复制模型链接',href)}
}
function orient(view,refit=false){
 if(!live)return;
 current=(view+item.views.length)%item.views.length;
 $('preset').value=String(current);
 const was=spin;
 if(!refit)turn(false);
 focus(live,item.views[current],item.scan);
 if(was&&refit)turn(true);
 manual=false;replace()
}
function turn(on){
 spin=on;live?.setMode(on?'turn':'orbit');$('spin').setAttribute('aria-pressed',String(on));
 if(on){measure?.enable(false);manual=true}
}
function scale(k){turn(false);manual=true;live?.adjust(k)}
function quiet(on){
 close();measure?.enable(false);$('wake').hidden=!on;document.body.classList.toggle('pure',on);pure=on;
 if(!manual)orient(current,true);replace()
}
async function fullscreen(){
 close();try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
   else quiet(true)
 }catch{quiet(true)}
}
function details(){
 const data=info&&item.isZL&&!item.scan?[
  ['预览头围',head+' cm'],['外包尺寸',info.size.map(v=>v.toFixed(2)).join(' × ')+' mm'],
  ['原版三角面',Number(item.meta.faces).toLocaleString('zh-CN')],
  ['筒耳长度',item.meta.earLength?Number(item.meta.earLength).toFixed(2)+' mm':'见制作报告']
 ]:[['项目',item.family],['版本',item.name],['类别',item.scan?'高斯泼溅':'实体模型']];
 return '<dl>'+data.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'
}
const action=(id,ico,t,cls='')=>'<button data-action="'+id+'" class="row '+cls+'">'+icon(ico)+t+'</button>';
const go=(href,ico,t,cls='')=>'<a href="'+esc(href)+'" class="row '+cls+'">'+icon(ico)+t+'</a>';
function close(focusBack=false){
 $('drawer').hidden=true;$('veil').hidden=true;$('more').setAttribute('aria-expanded','false');
 if($('lighting')?.getAttribute('aria-expanded')==='true')$('lighting').click();
 if(focusBack&&previousFocus?.isConnected)previousFocus.focus();
 panel=''
}
function drawer(page='tools'){
 if(!item)return;
 if($('drawer').hidden)previousFocus=document.activeElement;
 close();panel=page;
 const box=$('content');
 $('drawerTitle').textContent=({tools:'查看工具',download:'下载原件',info:'版本资料',fit:'头围与尺寸',slice:'切片与打印'})[page]||'查看工具';
 $('drawer').hidden=$('veil').hidden=false;$('more').setAttribute('aria-expanded','true');$('return').hidden=page==='tools';
 const comparisonURL=comparison(item);
 const primary=go(work(),'printer',item.scan?'切换至打印实体':'进入打印工作台','full primary');
 const about='<div class="name"><h3>'+esc(name())+'</h3><img src="../mark.svg" alt=""></div>';
 const qs='<div class="chips">'+['low','high'].map(v=>'<button data-quality="'+v+'" aria-pressed="'+(quality===v)+'">'+(v==='low'?'流畅预览':'高清预览')+'</button>').join('')+'</div>';
 const note='<p>'+esc(item.description)+'</p>';
 const reports=item.isZL&&item.variant==='back'?'../docs/refine1711.html':item.isZL&&['scan3','v1710'].includes(item.variant)?'../docs/refine1710.html':item.variant==='v34'?'../compare/?model=hoyo&a=v31&b=v34&m=heat&max=.5':['v32','v33'].includes(item.variant)?'../designer/change/':item.variant==='v31'?'../swap/':item.variant==='v30'?'/splat-atlas/docs/hoyo274.html':item.variant==='v29'?'/splat-atlas/docs/hoyo273.html':item.variant==='v28'?'/splat-atlas/docs/hoyo272.html':item.detachable?'../docs/lock17.html':item.isZL?(['v16','solid','strip'].includes(item.variant)?'../docs/fair.html':['v14','v13','v14b'].includes(item.variant)?'../docs/rib.html':item.variant==='scan2'?'../docs/splat-v2.html':'../#docs/zhuoliang'):'../#docs/run-'+item.id;
 if(page==='tools'){
  box.innerHTML=about+qs+'<div class="grid">'+
  (!item.scan?action('light','sun','背景与布光')+action('measure','ruler','两点测量'):'')+
  action('info','info','版本资料')+go(comparisonURL,'columns-2','版本对比')+
  action('quiet','eye-off','纯享模式')+action('full','maximize',document.fullscreenElement?'退出全屏':'浏览器全屏')+
  action('share','link','分享机位')+action('download','download','下载原件')+
  (!item.scan?(item.isZL?action('fit','scaling','头围与尺寸'):go(work(),'scaling','头围与尺寸'))+action('slice','layers','切片与打印'):'')+primary+
  '</div><div class="section"><h3>更多资料</h3><div class="grid">'+go(reports,'book-open',item.variant==='v34'?'双侧热图':['v28','v29','v30','v31','v32','v33'].includes(item.variant)?'锁舌改动':item.isZL?'工作报告':'版本提示词')+go('../#ai','sparkles','给 AI 的资料')+
  (item.isZL?go('../gscompare/','orbit','高斯对照')+go('../#photos','images','实物相册'):go('../#docs/hoyo-report','book-open','项目报告')+go('../#work/'+item.id,'box','原版预览'))+
  '</div></div>';
 }else if(page==='info'){
  box.innerHTML=about+note+details()+'<div class="grid">'+go(reports,'file-text',item.variant==='v34'?'双侧热图':['v28','v29','v30','v31','v32','v33'].includes(item.variant)?'锁舌改动':item.isZL?'工作报告':'版本提示词')+go(comparisonURL,'columns-2','版本对比')+action('download','download','下载原件','full primary')+'</div>'+
  '<div class="section"><h3>操作</h3><p>拖动旋转，滚轮或双指缩放。右键拖动或双指移动可平移。键盘左右切换视角，H 隐藏工具，Esc 返回。</p></div>';
 }else if(page==='fit'){
  box.innerHTML=about+'<p>以 59 cm 为基准。筒耳和两侧安装孔保留原配合尺寸，整壳与装配带分别适配。</p>'+
   '<div class="headrow"><label for="head">目标头围</label><input id="head" type="number" step=".1" min="52" max="66" value="'+head+'"> cm</div>'+
   '<input id="slider" type="range" min="52" max="66" step=".1" aria-label="目标头围" value="'+head+'"><button id="resetHead">恢复 59 cm</button>'+
   '<div class="grid">'+action('apply','check','应用到预览','full primary')+'</div>'+details()+
   '<div class="grid">'+go(work(),'printer','工作台')+go(work('save'),'download','定制导出')+'</div>';
  const set=n=>{$('head').value=$('slider').value=asHead(n);for(const a of box.querySelectorAll('a')){const u=new URL(a.href);u.searchParams.set('head',String(asHead(n)));a.href=u.href}};
  $('slider').oninput=e=>set(e.target.value);$('head').onchange=e=>set(e.target.value);$('resetHead').onclick=()=>set(59);
 }else if(page==='slice'){
  box.innerHTML=about+details()+'<p>在打印工作台检查层高、单层截面和打印空间，按当前版本及头围导出。设备刀路与支撑请在机台对应软件中生成。</p><div class="grid">'+go(work('slice'),'layers','打开截面切片','full primary')+go(work('measure'),'ruler','测量')+go(work('save'),'download','定制导出')+'</div>'
 }else if(page==='download'){
  const files=filesFor(item);
  box.innerHTML=about+'<p>'+(item.scan?'原始高斯保留全部点数据。打印请另选实体版本。':'原件保持 59 cm 基准和原始精度，切换预览画质不影响文件。')+'</p>'+
  files.map(f=>'<a class="file" href="'+esc(f.href)+'" '+(f.download?'download="'+esc(f.download)+'"':'target="_blank" rel="noopener"')+'><span>'+icon('arrow-down-to-line')+esc(f.label)+'</span><small>'+sizeStr(f.bytes)+'</small></a>').join('')+
  (!item.scan?'<div class="grid">'+go(work('save'),'printer','按头围导出 · '+head+' cm','full primary')+'</div>':'')
 }
 redraw();
 for(const b of all('#content [data-quality]'))b.onclick=()=>switchQuality(b.dataset.quality);
 for(const b of all('#content [data-action]'))b.onclick=()=>act(b.dataset.action);
 $('drawer').scrollTop=0;$('close').focus({preventScroll:true})
}
async function act(key){
 if(key==='apply'){head=asHead($('head').value);close();await openItem();return}
 if(key==='quiet'){quiet(true);return}
 if(key==='full'){fullscreen();return}
 if(key==='share'){close();share();return}
 if(key==='light'){close();if($('lighting'))$('lighting').click();else toast('请等模型加载完成后设置布光');return}
 if(key==='measure'){
   close();turn(false);
   if(quality!=='high'){startTool='measure';switchQuality('high');return}
   if(measure){measure.enable(true);return}
   toast('请等高清模型载入后再测量');return
 }
 drawer(key)
}
function switchQuality(next){
 close();
 if(quality===next)return;
 if(live)pose=[...live.camera.position.toArray(),...live.controls.target.toArray()].join(',');
 quality=next;openItem()
}
function present(){
 $('version').value=item.id;$('quality').value=quality;
 $('ivDescription').innerHTML=esc(name())+'<small>'+(original()?'头围 '+head+' cm · ':'')+(item.variant==='scan3'?(quality==='high'?'高清 · 630,687 点':'流畅 · 204,322 点'):item.scan?'实拍高斯':quality==='high'?'高清模型':'流畅模型')+'</small>';
 const opener=$('openDesign');
 if(opener){
  const model=item.isZL?'zl':item.variant==='v34'?'hy&rev=278&view=earB':item.variant==='v33'?'hy&rev=277':item.variant==='v32'?'hy&rev=276':'hy';
  opener.href='../designer/?model='+model;
  opener.title='头壳设计台 · '+(item.isZL?'灼凉 v1.7.11':item.variant==='v34'?'河妖 v2.7.8':item.variant==='v33'?'河妖 v2.7.7':item.variant==='v32'?'河妖 v2.7.6':'河妖 v2.7.5')
 }
 $('compare').href=comparison(item);$('work').href=work();document.title=name()+' | 长尾山雀';
 $('preset').innerHTML=(item.views||[]).map((v,i)=>'<option value="'+i+'">'+esc(v.name)+'</option>').join('');
 if(!item.views?.[current])current=0;
 $('preset').value=String(current);replace()
}
async function openItem(){
 close();turn(false);controller?.abort();
 $('host').replaceChildren();live=measure=info=null;manual=false;
 const ctl=controller=new AbortController(),signal=ctl.signal;
 const choice=item,h=head,fast=quality==='low';
 $('status').hidden=false;$('retry').hidden=true;
 const bar=$('status').querySelector('progress');bar.removeAttribute('value');bar.hidden=false;
 $('message').textContent='正在打开 '+name();
 $('version').value=item.id;$('quality').value=quality;
 try{
  const scaleInfo=await scaledInfo(choice,h);
  if(signal.aborted)return;
  info=scaleInfo;
  if(choice.isZL){
    choice.views=viewsFor(choice,info);choice.target=choice.views[0].target;
    if(choice.detachable)choice.lockOffsets=info.locks.map((v,i)=>v.map((n,k)=>(n-choice.meta.locks[i][k])*.001));
    choice.configure=node=>configure(node,choice,h)
  }else for(const v of choice.views)v.close=!['整体','内腔','外壁','侧后方','全景','侧面'].includes(v.name);
  present();
  const sc=await mount($('host'),choice,fast?choice.lite:choice.src,(n,t)=>{
   if(signal.aborted)return;
   if(t){bar.max=t;bar.value=n}
   $('message').textContent=t&&n===t?'准备显示…':'读取模型 · '+(t?Math.round(n/t*100)+'%':sizeStr(n))
  },signal,()=>{manual=true;turn(false)},fast);
  if(!sc||signal.aborted)return;
  live=sc;
  orient(current);
  const a=(pose||'').split(',').map(Number);pose=null;
  if(a.length===6&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<5000)&&Math.hypot(a[0]-a[3],a[1]-a[4],a[2]-a[5])>.001){
    live.camera.position.fromArray(a);live.controls.target.fromArray(a,3);live.controls.update();live.refresh();manual=true
  }
  if(!choice.scan){
    measure=measuring(live,signal,toast);
    lighting({parent:$('stage'),menu:$('quick'),getScenes:()=>[sc],hardware:!!choice.detachable,signal})
  }
  $('status').hidden=true;redraw();
  if(startTool){
    const t=startTool;startTool='';
    if(!pure&&t==='measure'&&!choice.scan)measure?.enable(true);
    else if(!pure&&t==='save')drawer('download');
    else if(!pure&&t==='slice'&&!choice.scan)drawer('slice');
    else if(!pure&&t==='fit'&&original())drawer('fit')
  }
 }catch(e){
  if(signal.aborted)return;
  console.warn(e);bar.hidden=true;$('message').textContent='暂时无法读取 '+name()+'，请检查网络或切换版本。';$('retry').hidden=false;
 }
}
function listen(){
 $('version').onchange=e=>{item=library.find(x=>x.id===e.target.value);pose=null;current=0;head=item.isZL?head:59;startTool='';openItem()};
 $('quality').onchange=e=>switchQuality(e.target.value);
 $('preset').onchange=e=>orient(+e.target.value);
 $('next').onclick=()=>orient(current+1);$('prev').onclick=()=>orient(current-1);
 $('reset').onclick=()=>orient(0);$('spin').onclick=()=>turn(!spin);
 $('minus').onclick=()=>scale(1.25);$('plus').onclick=()=>scale(.8);
 $('quiet').onclick=()=>quiet(true);$('wake').onclick=()=>quiet(false);
 $('expand').onclick=fullscreen;$('share').onclick=share;
 $('download').onclick=()=>drawer('download');$('more').onclick=()=>drawer();
 $('ivDescription').onclick=()=>drawer('info');$('close').onclick=()=>close(true);$('veil').onclick=()=>close(true);$('return').onclick=()=>drawer();
 $('stop').onclick=()=>measure?.enable(false);
 document.addEventListener('keydown',e=>{
  if(document.body.classList.contains('lt-nav-open')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='Escape'){
   if(panel)close(true);else if(measure?.active)measure.enable(false);else if(pure)quiet(false);
   else if($('lighting')?.getAttribute('aria-expanded')==='true')close();return
  }
  if(panel&&e.key==='Tab'){
    const a=all('#drawer button:not([hidden]),#drawer a,#drawer input'),k=a.indexOf(document.activeElement);
    if(k===0&&e.shiftKey||k===a.length-1&&!e.shiftKey){e.preventDefault();a[e.shiftKey?a.length-1:0]?.focus()}
    return
  }
  if(panel||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
  if(e.key.toLowerCase()==='h')quiet(!pure);
  if(e.key==='ArrowRight')orient(current+1);if(e.key==='ArrowLeft')orient(current-1);
  if(e.key==='+'||e.key==='=')scale(.8);if(e.key==='-')scale(1.25)
 });
 let tick;
 window.addEventListener('resize',()=>{clearTimeout(tick);tick=setTimeout(()=>{if(!manual)orient(current,true)},110)});
 window.addEventListener('pagehide',e=>{if(!e.persisted)controller?.abort()})
}
async function start(){
 redraw();$('retry').onclick=()=>location.reload();quiet(pure);
 try{
  library=await contents();
  const model=q.get('model')||'zhuoliang',hy=model.startsWith('hoyo');
  const v=q.get('variant')||(hy&&model.includes('-')?model.slice(-3):hy?'v34':'back');
  const variant=({fair:'v16',zl1711:'back',zl1710:'v1710',zl17:'v179',smooth:'solid',trial:'strip',rib:'v14',plain:'v13',band:'v14b'})[v]||v;
  item=library.find(i=>i.isZL!==hy&&i.variant===variant)||library.find(i=>i.id===v)||library.find(i=>i.variant===(hy?'v34':'back'));
  if(item.variant==='scan3'&&!q.has('quality')&&(matchMedia('(min-width: 980px) and (pointer: fine)').matches && !navigator.connection?.saveData))quality='high';
  if(!pure&&startTool==='measure'&&!item.scan)quality='high';
  $('version').innerHTML=['灼凉后壳','河妖后壳'].map(f=>'<optgroup label="'+f+'">'+library.filter(i=>i.family===f).map(i=>'<option value="'+i.id+'">'+esc((i.isZL?'灼凉 · ':'河妖 · ')+i.label)+'</option>').join('')+'</optgroup>').join('');
  listen();$('retry').onclick=()=>openItem();await openItem()
 }catch(e){console.warn(e);$('message').textContent='无法打开模型库，请重新加载。';$('retry').hidden=false}
}
start()
