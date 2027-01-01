import {meta as models} from './meta.js?v=190';
import {loadMesh,fit,squareBed} from './geometry.js?v=1601';
import {meshView} from '../viewer/viewport.js?v=16';
import {slice,svg,draw} from '../print/slicer.js';
import {stl,threeMF} from '../print/export.js';

const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
const params=new URLSearchParams(location.search);
const labels=Object.fromEntries(Object.entries(models).map(([k,v])=>[k,v.name+' '+v.version]));
const file=Object.fromEntries(Object.keys(models).map(k=>[k,k]));
const other={hz11:'hz10',hz10:'hz11',zh11:'zh10',zh10:'zh11'};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
let variant=Object.hasOwn(labels,params.get('variant'))?params.get('variant'):(params.get('model')==='zh'?'zh19':'hz16');
let tool=['fit','measure','slice','save'].includes(params.get('tool'))?params.get('tool'):'fit';
let high=params.get('quality')==='high'||(params.get('variant')==='scan3'&&!params.has('quality')&&(matchMedia('(min-width: 980px) and (pointer: fine)').matches && !navigator.connection?.saveData)),pure=params.get('pure')==='1';
let head=clamp(Math.round((Number(params.get('head'))||59)*10)/10,52,66);
let meta,base,data,view,viewKind,epoch=0,scanAbort,spinning=false,points=[],noticeTimer;
let activeVariant='',currentView=0,layerRatio=.5,result,settings,exporting=false;
const scan=()=>variant.startsWith('scan');
if(!scan()&&['measure','slice'].includes(tool))high=true;
function say(message) {
  clearTimeout(noticeTimer);$('toast').hidden=false;$('toast').textContent=message;
  noticeTimer=setTimeout(()=>$('toast').hidden=true,2900);
}
function pressed(q,key,value){
  for(const b of all(q))b.setAttribute('aria-pressed',String(b.dataset[key]===String(value)));
}
function saveURL(){
  const q=new URLSearchParams({model:variant.slice(0,2),variant,quality:high?'high':'low'});
  if(pure)q.set('pure','1');
  if(head!==59&&!scan())q.set('head',String(head));
  q.set('tool',scan()?'fit':tool);
  if(location.search!=='?'+q)history.replaceState(null,'','?'+q);
}
function updateUI(){
  $('variant').value=variant;
  $('inspect').href='inspect.html?variant='+variant+'&quality='+(high?'high':'low')+(scan()?'':'&head='+head);
  $('diff').href=(variant==='zh19'?'comparezh19':variant==='zh18'?'comparezh18':variant==='zh17'?'comparezh17':variant==='zh16'?'comparezh16':variant==='hz16'?'compare16':variant==='zh15'?'comparezh15':variant==='hz15'?'compare15':variant==='zh13'?'comparezh13':variant==='hz14'?'compare14':variant==='hz13'?'compare13':variant.endsWith('10')?'compare11':'compare')+'.html?model='+variant.slice(0,2)+'&variant='+variant;
  $('scanFile').href='./files/'+file[variant]+'.ply';
  $('scanFile').textContent='下载'+labels[variant]+' PLY';
  const m=models[variant],hz=variant.startsWith('hz');
  $('thickness').textContent='常规壳面约 '+(m.skin*head/59).toFixed(2)+' mm。'+(hz?'69 个三角孔，多道宽筋，弧面字牌。':'53 个三角孔，单拱筋，头顶凸台。');
  $('joint').textContent=['zh16','zh17','zh18','zh19'].includes(variant)?'河妖 v2.7.3 双阶锁舌直肩间距 48.10 mm，锁槽 5.8 × 3.6 mm。调尺后请先核对前脸。':hz?'筒耳长 29.48 mm，轴孔约 5.2 mm。另配 M3 × 75 双头螺杆。':'河妖舌片与头顶凸台，锁槽 5.8 × 3.6 mm，同排孔距 21 mm。';
  document.querySelector('h1').textContent=m.name;document.title=m.name+' '+m.version+' · 打印工作台';
  $('report').href=(variant==='zh19'?'report19.html#':variant==='zh18'?'report18.html#':variant==='zh17'?'report17.html#':variant.endsWith('16')?'report16.html#':variant.endsWith('15')?'report15.html#':'report.html#')+variant;document.querySelectorAll('a.kit[href^="report"]').forEach(a=>a.href=$('report').href);document.querySelector('[data-v="4"]').textContent=hz?'筒耳':'舌片';
  $('meshPanel').hidden=scan(); $('scanPanel').hidden=!scan();
  $('support').hidden=['strip','v14b','v10b'].includes(variant);
  $('tag').textContent=scan()?'高斯泼溅':'FDM / 光固化';
  document.body.classList.toggle('pure',pure);
  document.body.classList.toggle('scan',scan());
  document.body.classList.toggle('measuring',tool==='measure'&&!scan()&&!pure&&!!data);
  pressed('[data-q]','q',high?'high':'low');
  pressed('[data-t]','t',tool);
  pressed('[data-v]','v',currentView);
  all('[data-panel]').forEach(p=>{p.hidden=p.dataset.panel!==tool});
  $('head').value=$('headSlider').value=head;
  $('hint').textContent=tool==='measure'&&!scan()?'依次点选两点 · 拖动旋转视角':tool==='slice'&&!scan()?'橙线为当前截面 · 开口朝上打印':'拖动旋转 · 滚轮缩放 · 右键平移';
  if(!scan()){
    all('#originals a').forEach(a=>{
      const fmt=a.textContent.toLowerCase();
      a.href='#asset-'+variant+'.'+fmt;a.download=labels[variant]+'_59cm.'+fmt;
    });
    const coupons=models[variant].coupons||[];
    $('couponBlock').hidden=!coupons.length;
    $('couponList').innerHTML=coupons.map(f=>'<a href="'+f.href+'" download="'+f.download+'">'+f.title+'</a>').join('');
    $('saveTitle').textContent=labels[variant]+' · '+head+' cm';
    $('saveInfo').textContent=head===59?'标准头围，直接下载原精度模型。':'从高清网格导出，连接区局部保护。请先试印核对装配。';
  }
  saveURL();
}
function status(text,retry=false){
  $('statusLabel').textContent=text;$('status').hidden=!text;$('retry').hidden=!retry;
}
function spin(enable){
  spinning=enable;
  $('spin').setAttribute('aria-pressed',String(enable));
  view?.setMode(enable?'turn':'orbit');
  if(enable){currentView=-1;pressed('[data-v]','v',currentView)}
}
function touch(){
  if(spinning)spin(false);
  currentView=-1;pressed('[data-v]','v',currentView);
}
function orient(n){
  if(!view)return;
  spin(false);currentView=n;view.view(n);
  pressed('[data-v]','v',n);
}
async function getMeta(){return meta=models}
async function buildScan(id) {
  const {mount}=await import('../scene.js?v=1711');
  if(id!==epoch)return;
  const ctl=new AbortController();
  scanAbort=ctl;
  const item={
    id:'zhuoliang-scan',type:'splat',src:'./files/'+variant+'.ply',lite:'./files/'+variant+'_lite.ply',
    target:[0,15,163],up:[0,0,-1],bg:'#1b2826',fov:42,
    views:[{eye:[310,-376,-174]},{eye:[0,14,-380]},{eye:[0,14,710]},{eye:[544,15,163]},{eye:[45,-330,165],target:[0,-128,214]}]
  };
  const originals=item.views.map(v=>v.eye.slice());
  function frameScan(){
    const aspect=$('host').clientWidth/Math.max(1,$('host').clientHeight);
    const scale=Math.max(1,.68/aspect);
    item.views.forEach((v,i)=>{v.eye=originals[i].map((x,j)=>{
      const t=(v.target||item.target)[j];return t+(x-t)*scale;
    })});
  }
  frameScan();
  const opened=await mount($('host'),item,high?item.src:item.lite,(n,total)=>{
    if(id===epoch)status('正在读取高斯 · '+(total?Math.round(100*n/total)+'%':(n/1048576).toFixed(1)+' MB'));
  },ctl.signal,touch,!high);
  if(id===epoch){
    view=opened;viewKind='scan';
    const observer=new ResizeObserver(()=>{
      frameScan();if(currentView>=0)opened.view(currentView,true);
    });
    observer.observe($('host'));
    ctl.signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  }
}
async function load(){
  const id=++epoch;
  ++bedID;clearTimeout(bedTimer);
  spin(false);
  scanAbort?.abort();scanAbort=undefined;
  if(scan()||viewKind==='scan'){currentView=0;
    view?.dispose();view=undefined;viewKind='';
  }
  const reset=activeVariant!==variant;
  if(reset)currentView=0;
  data=base=undefined;
  resetPoints();
  updateUI();
  $('spec').textContent='读取中…';
  $('bed').hidden=true;
  all('#dimensions b').forEach(b=>b.textContent='—');
  $('saveSvg').disabled=true;
  status(scan()?'正在载入高斯…':'正在读取模型…');
  try{
    if(scan())await buildScan(id);
    else{
      const m=await getMeta();if(id!==epoch)return;
      const src=await loadMesh(file[variant],!high,m[file[variant]]);if(id!==epoch)return;
      base=src;
      if(!view){
        view=meshView($('host'),touch,pick,projectPoints);
        viewKind='mesh';
      }
      updateModel(reset);
    }
    if(id!==epoch)return;
    activeVariant=variant;updateUI();status('');
  }catch(e){
    if(id!==epoch)return;
    console.warn(e);
    if(!base){view?.dispose();view=undefined;viewKind='';activeVariant=''}
    status('预览暂不可用，请确认浏览器已启用 WebGL 2 或检查文件。原始文件可直接下载。',true);
  }
}
function updateModel(reset){
  if(!base)return;
  resetPoints();
  data=fit(base,head);
  const dims=head===59?base.meta.size:data.size;
  all('#dimensions b').forEach((b,i)=>b.textContent=dims[i].toFixed(2));
  $('spec').textContent=(head!==59&&!high?'预览估算 · ':'')+head+' cm · '+(data.faces.length/3).toLocaleString('zh-CN')+' 面';
  const weigh=()=>{const rho=+$('density').value,price=+$('price').value;
    const vol=models[variant].volume_cc*(head/59)**3;
    $('mass').textContent=rho>0&&price>=0?vol.toFixed(1)+' cm³ · '+(vol*rho).toFixed(1)+' g · ¥'+(vol*rho*price/1000).toFixed(2):'请检查密度及单价'};
  $('density').oninput=$('price').oninput=weigh;weigh();
  bedAdvice();
  view?.setData(data,high,reset);
  syncTools();
}
// Full-resolution checks for the delivered 59 cm meshes. Keep the initial
// low-quality route small, and load the full mesh once the size is changed.
const bed59={"fair": {"angle": 45.44, "w": 288.52440299540444, "d": 288.52596609555195, "side": 288.52596609555195}, "smooth": {"angle": 45.44, "w": 288.52440299540444, "d": 288.52596609555195, "side": 288.52596609555195}, "trial": {"angle": 45.04, "w": 243.32527985022267, "d": 243.33293851735135, "side": 243.33293851735135},"back":{"angle":45.44,"w":288.5179051190738,"d":288.5210869151494,"side":288.5210869151494},"solid":{"angle":45.44,"w":288.5179051190738,"d":288.52108147908325,"side":288.52108147908325},"strip":{"angle":45.04,"w":243.32615509571727,"d":243.32625277367123,"side":243.32625277367123},"rib":{"angle":45.45,"w":288.52657467565734,"d":288.5176699191196,"side":288.52657467565734},"plain":{"angle":45.45,"w":288.52658002791736,"d":288.51767535612004,"side":288.52658002791736},"band":{"angle":45.04,"w":243.32566794875208,"d":243.32967325907526,"side":243.32967325907526}};
let bedTimer,bedID=0;
async function bedAdvice(){
  clearTimeout(bedTimer);
  const id=++bedID,v=variant,h=head;
  const el=$('bed');el.hidden=false;el.classList.remove('warn');
  el.textContent='正在复核方形平台摆放角度…';
  bedTimer=setTimeout(async()=>{
    try{
      const fromMeta=false;
      const full=fromMeta?meta[file[v]]:fit(await loadMesh(file[v],false,meta[file[v]]),h);
      if(id!==bedID||v!==variant||h!==head)return;
      all('#dimensions b').forEach((b,i)=>b.textContent=full.size[i].toFixed(2));
      $('spec').textContent=h+' cm · '+(data.faces.length/3).toLocaleString('zh-CN')+' 面';
      const {angle,w,d}=fromMeta?bed59[file[v]]:squareBed(full.p),side=Math.max(w,d);
      el.classList.toggle('warn',side>300);
      const first=Math.max(...full.size.slice(0,2))>300?'平放超 300 mm。':'';
      const turn=angle?'绕 Z 轴旋转 '+angle.toFixed(2)+'°':'保持当前方向';
      const pad=side>300?'仍超 300 mm，请选更大平台并预留裙边。':'请另留裙边余量。';
      el.textContent=first+turn+' 约需 '+w.toFixed(2)+' × '+d.toFixed(2)+' mm。'+pad;
    }catch(e){
      if(id===bedID)el.textContent='高清尺寸复核未完成，请在切片软件中核对打印床及裙边余量。';
    }
  },h===59?0:220);
}
function setHead(n){
  head=clamp(Math.round((+n||59)*10)/10,52,66);
  updateUI();updateModel(false);
}
function setTool(next){
  tool=next;spin(false);resetPoints();
  if(!high&&(next==='measure'||next==='slice')){
    high=true;say('已切换至高清网格');load();
  }else{updateUI();syncTools()}
}
function syncTools(){
  if(!data)return;
  if(tool==='slice')cutAt();
  else view?.section(null);
}
function pureMode(on){
  pure=on;updateUI();
  if(view)view.refresh();
}
function resetPoints(){
  points=[];$('ruler').setAttribute('hidden','');updateReadout();
}
function pick(p){
  if(!p){say('请点在壳体表面，避开通风孔');return}
  if(points.length===1&&points[0].distanceTo(p)<.01)return;
  if(points.length===2)points=[];
  $('toast').hidden=true;points.push(p);updateReadout();view.refresh();
}
function updateReadout(){
  const [a,b]=points;
  $('copy').disabled=!b;$('undo').disabled=!a;
  $('length').textContent=(b?a.distanceTo(b).toFixed(2):'—')+' mm';
  const fmt=p=>p.toArray().map(v=>v.toFixed(2)).join('   ');
  $('coordinates').textContent=!a?'在壳体上点选第一个端点。':'A   '+fmt(a)+(b?'\nB   '+fmt(b)+'\nΔ   '+fmt(b.clone().sub(a))+'  mm':'\n再选择第二个端点。');
}
function projectPoints(camera){
  const ruler=$('ruler');ruler.toggleAttribute('hidden',!points.length);
  if(!points.length)return;
  const w=$('host').clientWidth,h=$('host').clientHeight;
  const xy=points.map(p=>p.clone().project(camera)).map(p=>[(1+p.x)*w/2,(1-p.y)*h/2,p.z]);
  const line=ruler.querySelector('line'),text=ruler.querySelector('text');
  const both=xy.length===2&&xy.every(p=>Math.abs(p[2])<1);
  line.style.display=text.style.display=both?'':'none';
  all('#ruler circle').forEach((c,i)=>{
    const p=xy[i];c.style.display=p&&Math.abs(p[2])<1?'':'none';
    if(p){
      c.setAttribute('cx',p[0]);c.setAttribute('cy',p[1]);
      line.setAttribute('x'+(i+1),p[0]);line.setAttribute('y'+(i+1),p[1]);
    }
  });
  if(both){
    text.setAttribute('x',clamp((xy[0][0]+xy[1][0])/2,50,w-50));
    text.setAttribute('y',clamp((xy[0][1]+xy[1][1])/2-12,25,h-22));
    text.textContent=$('length').textContent;
  }
}
function cutAt(layer){
  if(!data||tool!=='slice')return;
  const dz=+$('layerHeight').value,H=data.size[2],count=Math.ceil(H/dz);
  const n=clamp(Math.round(+layer||layerRatio*count),1,count);
  layerRatio=n/count;
  $('layer').max=$('layerSlider').max=$('count').textContent=count;
  $('layer').value=$('layerSlider').value=n;
  const z=((n-1)*dz+Math.min(n*dz,H))/2;
  $('z').textContent='Z '+z.toFixed(3)+' mm';
  settings={mode:$('method').value,layer:n,size:data.size.slice(0,2).map(v=>Math.ceil(v+10)),nozzle:.4,walls:2,infill:15};
  result=slice(data.p,data.faces,z);
  draw($('section'),result,settings);
  view?.section(result,false);
  $('stats').textContent='面积 '+result.area.toFixed(1)+' mm² · 周长 '+result.perimeter.toFixed(1)+' mm'+(result.open?' · 存在未闭合轮廓':'');
  $('saveSvg').disabled=!!result.open||!result.paths.length;
}
function download(name,blob){
  const a=document.createElement('a');
  a.download=name;a.href=URL.createObjectURL(blob);
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
async function generate(fmt){
  if(exporting||scan())return;
  const v=variant,h=head;
  if(h===59){all('#originals a').find(a=>a.textContent.toLowerCase()===fmt).click();return}
  const name=labels[v]+'_'+h+'cm';
  exporting=true;all('[data-download]').forEach(b=>b.disabled=true);
  say('正在生成 '+name+'…');
  try{
    const source=await loadMesh(file[v],false,(await getMeta())[file[v]]);
    const full=fit(source,h);
    const blob=fmt==='stl'?stl(full.p,full.faces):await threeMF(full.p,full.faces,name,{head_cm:h,variant:v,hardware:false});
    download(name+'.'+fmt,blob);say(name+' 已生成');
  }catch(e){console.warn(e);say('导出未完成，请检查高清文件后重试')}
  finally{exporting=false;all('[data-download]').forEach(b=>b.disabled=false)}
}

$('variant').onchange=e=>{variant=e.target.value;tool='fit';load()};
$('retry').onclick=load;
$('pure').onclick=()=>pureMode(true);$('exit').onclick=()=>pureMode(false);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&pure)pureMode(false)});
for(const b of all('[data-q]'))b.onclick=()=>{
  const value=b.dataset.q==='high';
  if(high===value)return;
  high=value;
  if(!high&&(tool==='measure'||tool==='slice')){tool='fit';say('快速预览已退出精密工具')}
  load();
};
for(const b of all('[data-v]'))b.onclick=()=>orient(+b.dataset.v);
$('reset').onclick=()=>orient(0);$('spin').onclick=()=>spin(!spinning);
$('zoomIn').onclick=()=>view?.adjust(.8);$('zoomOut').onclick=()=>view?.adjust(1.25);
for(const b of all('[data-t]'))b.onclick=()=>setTool(b.dataset.t);
$('headSlider').oninput=e=>setHead(e.target.value);
$('head').onchange=e=>setHead(e.target.value);
$('standard').onclick=()=>setHead(59);

$('toSave').onclick=()=>setTool('save');
$('clear').onclick=resetPoints;
$('undo').onclick=()=>{points.pop();updateReadout();view?.refresh()};
$('copy').onclick=async()=>{
  const s=labels[variant]+' '+head+' cm\n'+$('length').textContent+'\n'+$('coordinates').textContent;
  try{await navigator.clipboard.writeText(s);say('测量结果已复制')}
  catch{window.prompt('复制以下测量结果',s)}
};
$('layer').onchange=e=>cutAt(e.target.value);
$('layerSlider').oninput=e=>cutAt(e.target.value);
$('method').onchange=$('layerHeight').onchange=()=>cutAt();
$('saveSvg').onclick=()=>{
  if(!result||!settings||!data||result.open)return;
  const name=labels[variant]+'_'+head+'cm_Z'+result.z.toFixed(3)+'mm.svg';
  download(name,new Blob([svg(result,settings)],{type:'image/svg+xml'}));
};
for(const b of all('[data-download]'))b.onclick=()=>generate(b.dataset.download);
for(const b of all('button[title]'))b.setAttribute('aria-label',b.title);
if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',()=>window.lucide?.createIcons());else window.lucide?.createIcons();
load();
