import {mount} from './scene.js?v=1711';
import {lighting} from './lighting.js?v=1711';
import {capture} from './capture.js';
import {album} from './photos.js';
const $=s=>document.querySelector(s), main=$('#main'), dlg=$('#dialog');
const icon=n=>`<i data-lucide="${n}"></i>`, esc=x=>String(x??'').replace(/[&<>"']/g,y=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[y]));
const atlas='https://deeps-touch.github.io/splat-atlas/', old=p=>new URL(p,atlas).href;
let library=[],unmount=()=>{},timer,routeCycle=0;
const redraw=()=>window.lucide?.createIcons();
const msg=text=>{clearTimeout(timer);$('#toast').hidden=false;$('#toast').textContent=text;timer=setTimeout(()=>$('#toast').hidden=true,2700)};
async function copy(text){try{await navigator.clipboard.writeText(text);msg('已复制到剪贴板')}catch{const a=document.createElement('textarea');a.value=text;document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();if(ok)msg('已复制到剪贴板');else prompt('复制以下文字',text)}}
function dialog(html){$('#dialogBody').innerHTML=`<button class="close circle" aria-label="关闭" data-close>${icon('x')}</button>${html}`;dlg.querySelector('[data-close]').onclick=()=>dlg.close();if(!dlg.open)dlg.showModal();redraw()}
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
const btn=(u,t,i='',c='')=>`<a href="${esc(u)}" class="btn ${c}">${i?icon(i):''}${t}</a>`;
const lead=(k,h,p)=>`<div class="pagelead"><div class="eyebrow">${k}</div><h1>${h}</h1><p>${p}</p></div>`;
const nameOf=(item)=>item.id.slice(-3),code=(v)=>'hoyo-backshell-'+v;
const itemBy=v=>library.find(i=>i.id===v||nameOf(i)===v)||library.find(i=>nameOf(i)==='v34');
const versionLabel=i=>(nameOf(i)==='v34'?'★ ':'')+i.variant+(nameOf(i)==='v34'?' · 四槽':'');
const options=selected=>[...library].reverse().map(i=>`<option value="${nameOf(i)}" ${selected===nameOf(i)?'selected':''}>${esc(versionLabel(i))}</option>`).join('');
const zvar={back:'★ v1.7.11 尾弧与加强筋精修',v1710:'v1.7.10 尾尖与锁座精修',v179:'v1.7.9 原版｜锁扣修复',v16:'v1.6 修边四槽',solid:'v1.5 修边无槽',strip:'v1.6b 修边装配带',v14:'v1.4 中筋四槽',v13:'v1.3 中筋无槽',v14b:'v1.4b 中筋装配带',v12:'v1.2 原版四槽',v11:'v1.1 原版无槽',v10b:'v1.0b 原版装配带',scan3:'★ v1.0d 全 RAW 高斯',scan2:'v1.0c 优化实拍高斯',scan:'原版实拍高斯'};
const covers={back:'zl1711',v1710:'zl1710',v179:'zl17',v16:'fair',solid:'smooth',strip:'trial',v14:'rib',v13:'plain',v14b:'band',v12:'back',v11:'solid',v10b:'strip'};
const isScan=v=>v.startsWith('scan');
const inspect=(model,v,q,tool='')=>`inspect/?model=${model}&variant=${v}${q==='high'?'&quality=high':''}${tool?'&tool='+tool:''}`;
const zl=(v='back',q=(v==='scan3'&&(matchMedia('(min-width: 980px) and (pointer: fine)').matches && !navigator.connection?.saveData)?'high':'low'),tool='')=>inspect('zhuoliang',v,q,tool);
const ho=(v='v34',q='low',tool='')=>inspect('hoyo',v,q,tool);
const zlPrint=(v='back',tool='fit')=>'viewer/?model=zhuoliang&variant='+v+'&tool='+tool+(tool==='measure'||tool==='slice'?'&quality=high':'');
const legacyHo=(v='v34',q='low')=>`#work/${code(v)}${q==='high'?'?quality=high':''}`;
function printLink(v='v34',tab='sizing',tool=''){
 const n=Number(v.slice(1)),series=n>=24?n-18:n>=22?5:n===21?4:n===20?3:n>=15?2:1;
 const part=n===18?'balance':n===13?'mark':[14,17].includes(n)?'light':'back';
 return `print/?series=v${series}&part=${part}&origin=${v}&tab=${tab}${tool?'&tool='+tool:''}`;
}
const cmp=v=>v==='v34'?'compare/?model=hoyo&a=v31&b=v34&m=heat&max=.5':`compare/?model=hoyo&a=${v==='v33'?'v32':v==='v32'?'v31':v==='v31'?'v30':v==='v30'?'v29':v==='v29'?'v28':v==='v28'?'v27':v==='v27'?'v23':'v33'}&b=${v}`;
const zOpts=(sel,forPrint=false)=>Object.entries(zvar).filter(([v])=>!forPrint||!isScan(v)).map(([k,s])=>`<option value="${k}" ${sel===k?'selected':''}>${s}</option>`).join('');
const fmt=b=>b?b>=1e6?(b/1e6).toFixed(1)+' MB':Math.round(b/1000)+' KB':'';
function downloadPanel(i){
 const direct=[...(i.fabrication||[]),...[(i.type==='splat'?{label:'原始高斯 · PLY',href:i.ply,bytes:i.bytes}:{label:'完整预览模型 · GLB',href:old(i.src),bytes:i.srcBytes}),i.previewHD&&{label:'高清环绕视频',href:old(i.previewHD),bytes:i.previewHDBytes},i.type==='splat'&&{label:'完整网页高斯 · SOG',href:old(i.src),bytes:i.srcBytes}].filter(Boolean)];
 dialog(`<div class="pad"><div class="eyebrow">ORIGINAL FILES</div><h2>河妖 · ${esc(versionLabel(i))}</h2><p>下载原始发布文件。页面画质只影响预览。${!i.fabrication?.length?'本版本仅作观察，打印请另选四槽实体。':'打印前请核对零件与比例。'}</p><div class="downloads">${direct.map(f=>`<a href="${esc(f.href)}" ${f.download?`download="${esc(f.download)}"`:""} rel="noopener" target="_blank"><span>${icon('arrow-down-to-line')}${esc(f.label)}</span><small>${fmt(f.bytes)}</small></a>`).join('')}</div>${btn(printLink(nameOf(i)),'按头围导出','printer','ink')}</div>`)
}
function zlPoster(parent,k){
 const a=parent.querySelector('.poster'),img=a.querySelector('img'),real=isScan(k),label=zvar[k].replace('★ ','');
 a.href=zl(k);img.src=real?'assets/inside.webp':'viewer/files/'+covers[k]+'.webp';
 img.style.objectFit=real?'cover':'contain';a.style.backgroundColor=real?'#e6e8ea':'#1e3033';
 img.alt=real?'带定位环标的灼凉内腔实拍':'灼凉后壳 · '+label;
 const flag=a.querySelector('.flag');if(flag)flag.textContent='灼凉 · '+label
}
function swapCard(k,bench=false){
 const title=k==='hz'?'河灼版':'灼河版',info=k==='hz'?'灼凉外形 · 河妖宽筋、69 孔与凹刻字牌':'河妖外形 · 灼凉单拱筋与 53 孔';
 return '<article id="'+k+'" class="project swapCard"><a class="poster" href="swap/inspect.html?model='+k+'"><img style="object-fit:contain;background:#1e3133" src="swap/'+k+(k==='zh'?'19':'16')+'.webp" alt="'+title+'"><span class="flag">'+title+' · '+(k==='zh'?'v1.9':'v1.6')+'</span><span class="open">'+icon('arrow-up-right')+'</span></a><div class="tiletext"><div class="top"><h3>'+title+'</h3><span class="muted">'+(k==='zh'?9:7)+' 个版本</span></div><p>'+info+'</p><label>选择版本<select data-swap="'+k+'">'+(k==='hz'?'<option value="hz16">★ v1.6 半岛锁台与轴肩收边</option><option value="hz15">v1.5 宽筋交汇与四区布孔</option><option value="hz14">v1.4 全壳宽筋与四区孔阵</option><option value="hz13">v1.3 字牌筋线与孔阵</option>':'<option value="zh19">★ v1.9 尾弧收肩与锁座接筋</option><option value="zh18">v1.8 尾筋留边与侧肩过渡</option><option value="zh17">v1.7 尾筋弧度与两侧过渡</option><option value="zh16">v1.6 双阶锁舌与尾弧留边</option><option value="zh15">v1.5 单拱筋与两侧孔阵</option><option value="zh13">v1.3 单拱筋与壳口留边</option>')+'<option value="'+k+'12">'+''+'v1.2 '+(k==='hz'?'尾部单宽筋':'内收边筋与孔阵')+'</option><option value="'+k+'11">v1.1 '+(k==='hz'?'字牌与孔位精修':'孔阵间距精修')+'</option><option value="'+k+'10">v1.0 结构互换首版</option></select></label><div class="actions"></div><div class="quicklinks"></div></div></article>'
}
function bindSwap(bench=false){
 document.querySelectorAll('[data-swap]').forEach(sel=>{
  const k=sel.dataset.swap,box=sel.closest('article');
  sel.onchange=()=>{
   const v=sel.value,p='?model='+k+'&variant='+v,look='swap/inspect.html'+p,work='swap/print.html'+p;
   box.querySelector('.flag').textContent=(k==='hz'?'河灼版':'灼河版')+' · v1.'+v.slice(-1);
   box.querySelector('.poster').href=bench?work+'&tool=fit':look;
   box.querySelector('img').src='swap/'+v+'.webp';
   box.querySelector('.actions').innerHTML=bench?btn(work+'&tool=fit','尺寸与导出','box','ink')+btn(work+'&tool=measure','测量','ruler')+btn(work+'&tool=slice','切片','layers'):btn(look,'查看模型','box','ink')+btn(work+'&tool=save','打印与下载','printer')+btn((v==='zh19'?'swap/report19.html#':v==='zh18'?'swap/report18.html#':v==='zh17'?'swap/report17.html#':v.endsWith('16')?'swap/report16.html#':v.endsWith('15')?'swap/report15.html#':'swap/report.html#')+v,/1[56789]$/.test(v)?'结构复核':'重量拆分','file-text');
   box.querySelector('.quicklinks').innerHTML='<a href="swap/'+(v==="zh19"?"comparezh19":v==="zh18"?"comparezh18":v==="zh17"?"comparezh17":v==="hz16"?"compare16":v==="zh16"?"comparezh16":v==="hz15"?"compare15":v==="zh15"?"comparezh15":v==="hz14"?"compare14":v==="zh13"?"comparezh13":v==="hz13"?"compare13":v.endsWith("10")?"compare11":"compare")+'.html'+p+'">版本对比 ↗</a>'+(v==='zh19'?'<a href="swap/comparezh19.html?view=jointB&ref=old&light=side">锁座接筋 ↗</a>':'')+'<a href="'+look+'&tool=measure">两点测量 ↗</a><a href="'+work+'&tool=slice">切片 ↗</a><a href="swap/notes.html">项目档案 ↗</a>';
  };
  sel.onchange()
 })
}

function gallery(){
 const works=[...library].reverse();
 main.innerHTML=`<div class="wrap">
 <section class="hero">
 <div class="heroText"><div class="eyebrow"><span class="live"></span> PROJECT 02　/　v1.7.11</div><h1>灼凉后壳</h1><p>540 张 RAW 重建，二阶球谐保留视角变化。<br>对照实拍，调整两侧尾弧和加强筋位置。<br>查看孔位、量尺寸，按头围准备试件。</p><div class="actions">${btn(zl(),'查看四槽模型','box','ink')}${btn('designer/?model=zl','头壳设计台','spline','soft')}${btn('compare/?model=zhuoliang&a=back&b=v1710','对比上版','columns-2','soft')}</div><div class="quicklinks" style="flex-wrap:wrap;row-gap:6px"><a href="swap/" style="font-weight:700">河妖 v2.7.5 · 舌背及窄棱精修 ↗</a><a href="docs/review179.html">双壳修订手册 ↗</a><a href="docs/lock17.html">锁扣修复报告 ↗</a><a href="gscompare/">高斯实拍对比 ↗</a></div></div>
 <a href="${zl()}" class="heroPicture" aria-label="进入灼凉后壳预览"><div class="dial"><div class="tip">N</div></div><div class="heroShade"><img fetchpriority="high" src="assets/zhuoliang.webp" class="cutout" alt="灼凉后壳转台实拍，带黑色定位环标和三角形通风孔"></div><span class="registry">ZL / 244–0001　·　实拍</span></a>
 <div class="heroRuler" aria-hidden="true"></div></section>
 <div class="shortcuts">${[['#capture','aperture','拍摄计算','转速、快门与 ISO'],['#workbench','ruler','尺寸与切片','选头围和打印件'],['#docs','book-open','制作档案','工作报告与复现'],['#photos','images','实物相册','实拍与试装记录']].map(([a,b,c,d])=>`<a href="${a}"><span class="ico">${icon(b)}</span><span><b>${c}</b><small>${d}</small></span>${icon('arrow-up-right')}</a>`).join('')}</div>
 <header class="sectionline"><div><div class="eyebrow">COLLECTION　/　04</div><h2>后壳作品库</h2></div><div class="filters" role="group" aria-label="作品筛选"><button data-filter="all" aria-pressed="true">全部</button><button data-filter="model" aria-pressed="false">打印实体</button><button data-filter="splat" aria-pressed="false">高斯实拍</button></div></header>
 <div class="projects">
 <article id="zl" class="project"><a class="poster" href="${zl()}"><img src="viewer/files/zl1711.webp" alt="灼凉后壳 · 修边四槽"><span class="flag">灼凉 · 尾弧与加强筋</span><span class="open">${icon('arrow-up-right')}</span></a><div class="tiletext"><div class="top"><h3>灼凉后壳</h3><span class="muted">两批实拍</span></div><p>双头螺杆连接 · 59 cm 基准头围</p>
 <label>选择零件<select id="zlVersion">${zOpts('back')}</select></label>
 <div class="actions">${btn(zl(),'查看模型','box','ink view')}${btn(zlPrint('back','slice'),'打印与下载','printer','print')}${btn('docs/refine1711.html','精修报告','file-text','report')}</div><div class="quicklinks" style="flex-wrap:wrap;row-gap:8px"><a href="inspect/?model=zhuoliang&amp;variant=scan3">全 RAW 高斯 ↗</a><a href="gscompare/">高斯对比 ↗</a><a download href="viewer/files/ZL_1711Sizing.zip">试条与调尺包 ↗</a></div></div></article>
 <article id="ho" class="project"><a class="poster" href="${ho()}"><img src="${itemBy('v34').cover}" alt="河妖四槽裸壳的外壁与内腔"><span class="flag">河妖 · v2.7.8</span><span class="open">${icon('arrow-up-right')}</span></a><div class="tiletext"><div class="top"><h3>河妖后壳</h3><span class="muted">${works.length} 个版本</span></div><p>两侧舌根改为硬直角，沿用试装版的下移、放平和耳后回缩量。</p><label>选择版本<select id="hoVersion">${options('v34')}</select></label>
 <div class="actions">${btn(ho(),'查看模型','box','ink view')}<button class="btn" id="download">${icon('download')}原件</button>${btn('designer/change/','改动说明','file-text','report')}</div><div class="quicklinks" style="flex-wrap:wrap;row-gap:7px"></div></div></article>
 ${swapCard("hz")}${swapCard("zh")}</div>
 <div class="between vhead"><h2>河妖版本档案</h2><a href="compare/?model=hoyo&a=v31&b=v34&m=heat&max=.5">${icon('columns-2')}对比两个版本</a></div>
 <div class="rail">${works.map(i=>`<a href="${ho(nameOf(i))}" data-type="${i.type}" class="entry"><img loading="lazy" src="${i.cover}" alt=""><div>${esc(versionLabel(i))}</div></a>`).join('')}</div>
 </div>`;
 bindSwap();const zv=$('#zlVersion'),hv=$('#hoVersion');
 zv.onchange=()=>{
  const v=zv.value,scan=isScan(v);
  $('#zl .view').href=zl(v);$('#zl .print').href=zlPrint(scan?'back':v,'slice');
  $('#zl .tiletext p').textContent=scan?'实拍重建 · 仅用于观察外观与内腔':'双头螺杆连接 · 59 cm 基准头围';
  $('#zl .view').innerHTML=icon(scan?'orbit':'box')+(scan?'查看高斯':'查看模型');
  $('#zl .print').hidden=scan;
  $('#zl .report').href=v==='back'?'docs/refine1711.html':v==='v1710'?'docs/refine1710.html':v==='v179'?'docs/lock17.html':v==='scan3'?'docs/refine1710.html':v==='scan2'?'docs/splat-v2.html':['v16','solid','strip'].includes(v)?'docs/fair.html':['v14','v13','v14b'].includes(v)?'#docs/rib':'#docs/zhuoliang';
  zlPoster($('#zl'),v);redraw()
 };zlPoster($('#zl'),'back');
 hv.onchange=()=>{
  const v=hv.value,i=itemBy(v),edit=v==='v34'?'278':v==='v32'?'276':v==='v33'?'277':'';
  $('#ho .view').href=$('#ho .poster').href=ho(v);
  $('#ho .poster img').src=i.cover;$('#ho .poster img').alt=versionLabel(i);
  $('#ho .flag').textContent='河妖 · '+(i.type==='splat'?'高斯':i.variant.split(' ')[0]);
  $('#ho .tiletext p').textContent=v==='v34'?'两侧耳后均回缩 1.05 mm、内收 0.35 mm，保留舌根硬直角。':edit?(v==='v33'?'两侧舌根改为硬直角，沿用试装版的下移、放平和耳后回缩量。':'锁舌下移并放平，A 侧耳后回缩，保留舌根的斜面过渡。'):i.series;
  $('#ho .report').href=v==='v34'?cmp(v):edit?'designer/change/':v==='v31'?'swap/':'#docs/run-'+i.id;
  $('#ho .report').lastChild.textContent=v==='v34'?'差异热图':edit||v==='v31'?'改动说明':'版本资料';
  $('#ho .quicklinks').innerHTML=v==='v34'?'<a href="designer/?model=hy&amp;rev=278&amp;view=earB">设计台微调 ↗</a><a href="inspect/?model=hoyo&amp;variant=v34&amp;quality=high&amp;view=2">双侧近看 ↗</a><a href="compare/?model=hoyo&amp;a=v33&amp;b=v34&amp;m=heat&amp;max=.5">只看新增侧 ↗</a><a href="viewer/files/hoyo278earB.stl" download="河妖_v2.7.8_B侧耳后_59cm.stl">B 侧试件 ↓</a>':edit?'<a href="designer/?model=hy&amp;rev='+edit+'&amp;view=seatL">在设计台微调 ↗</a><a href="inspect/?model=hoyo&amp;variant='+v+'&amp;quality=high&amp;view=2">舌根近看 ↗</a><a href="'+cmp(v)+'">新旧对比 ↗</a><a href="viewer/files/hoyo'+edit+'trial.stl" download="河妖_v2.7.'+edit.slice(-1)+'_59cm_锁舌主版试件.stl">锁舌试件 ↓</a>':'<a href="'+cmp(v)+'">版本对比 ↗</a><a href="designer/guide/">使用图解 ↗</a>';
 };
 hv.onchange();
 $('#download').onclick=()=>downloadPanel(itemBy(hv.value));
 document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{
 const f=b.dataset.filter;document.querySelectorAll('.swapCard').forEach(el=>el.style.display=f==='splat'?'none':'');document.querySelectorAll('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
 const set=works.filter(i=>f==='all'||i.type===f);
 zv.innerHTML=Object.entries(zvar).filter(([k])=>f==='all'||(f==='splat'?isScan(k):!isScan(k))).map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('');zv.onchange();
 hv.innerHTML=set.map(i=>`<option value="${nameOf(i)}">${esc(versionLabel(i))}</option>`).join('');hv.value=f==='splat'?'v15':'v34';hv.onchange();
 $('#ho .muted').textContent=set.length+' 个版本';
 document.querySelectorAll('.entry').forEach(a=>a.hidden=f!=='all'&&a.dataset.type!==f)
 })
}
function bench(){
 main.innerHTML=`<div class="wrap sub">${lead('WORKBENCH','打印工作台','先选款式和零件，再按目标头围调整。星标为四槽整壳，首次试装请先核对五金和配套试条。')}
 <div class="note"><b>头壳设计台 · 59 cm 四槽</b><p>编辑原筋、重排轻量孔、定制字牌。按部位解锁锁孔和安全区，河妖可改锁舌、耳后和口沿，支持导出试件。</p><div class="actions">${btn('designer/?model=hy&rev=278','河妖 v2.7.8','spline','ink')}${btn('designer/guide/','使用图解','book-open')}${btn('designer/?model=zl','灼凉')}${btn('designer/?model=hy&rev=276','河妖 v2.7.6')}${btn('designer/?model=hy','河妖 v2.7.5')}${btn('designer/?model=hz','河灼')}${btn('designer/?model=zh','灼河')}</div></div>
 <div class="projects">
 <section class="project"><a href="${zl()}" class="poster"><img src="viewer/files/zl1711.webp" alt="灼凉后壳 · 修边四槽"></a><div class="tiletext"><h3>灼凉后壳</h3><p>头围基准 59 cm。M3 × 75 mm 双头螺杆，两端螺纹各 26 mm，中间光杆 23 mm。实际金属件保持原尺寸。</p><label>选择零件<select id="zpart">${zOpts('back',true)}</select></label><div class="actions" id="zactions"></div></div></section>
 <section class="project"><a href="${printLink()}" class="poster"><img src="${itemBy('v34').cover}" alt="河妖原厚四槽裸壳"></a><div class="tiletext"><h3>河妖后壳</h3><p>调整壁厚方案、锁座孔型与头围，估算材料和费用，检查打印空间。锋翼 R 还可按机型分件。</p><label>几何版本<select id="hpart">${[...library].reverse().filter(i=>i.fabrication?.length).map(i=>`<option value="${nameOf(i)}" ${nameOf(i)==='v34'?'selected':''}>${esc(versionLabel(i))}</option>`).join('')}</select></label><div class="actions" id="hactions"></div></div></section>
 ${swapCard("hz",true)}${swapCard("zh",true)}</div><div class="note"><b>交付与试装</b><p>选点量得的是两点间的直线距离。按相同材料、缩放和固化流程打印试件，核对孔距与前脸贴合。网页截面用于检查摆放与层形，机台指令请在匹配设备的切片软件中生成。</p><div class="actions">${btn('print/?series=v8&part=back&split=1','河妖锋翼 R 分件','puzzle')}${btn('compare/?model=hoyo&a=v23&b=v26&m=heat','版本热图与对比','columns-2')}${btn('#docs/hoyo-05-print','试装指南','book-open')}</div></div></div>`;
 bindSwap(true);const z=$('#zpart'),h=$('#hpart');
 z.onchange=()=>{zlPoster(z.closest('section'),z.value);$('#zactions').innerHTML=btn(zlPrint(z.value),'尺寸与导出','box','ink')+btn(zlPrint(z.value,'measure'),'测量','ruler')+btn(zlPrint(z.value,'slice'),'切片','layers');redraw()};
 h.onchange=()=>{$('#hactions').innerHTML=btn(printLink(h.value),'尺寸与导出','box','ink')+btn(printLink(h.value,'sizing','measure'),'测量','ruler')+btn(printLink(h.value,'layers'),'切片','layers');$('#hpart').closest('section').querySelector('img').src=itemBy(h.value).cover;$('#hpart').closest('section').querySelector('.poster').href=printLink(h.value);redraw()};z.onchange();h.onchange()
}

function viewer(i,q){
 const v=nameOf(i), isSplat=i.type==='splat';
 main.innerHTML=`<section class="viewer">
 <div id="canvas" style="background-image:url('${i.cover}')"></div><div id="wait" role="status"><div>正在打开模型…</div><progress></progress></div>
 <div class="viewbar"><a class="circle" aria-label="返回作品库" href="#gallery">${icon('arrow-left')}</a>
 <select id="version" aria-label="切换河妖版本">${options(v)}</select><select aria-label="预览画质" id="quality"><option value="low">流畅</option><option value="high">高清</option></select>
 <div class="viewtools"><button class="circle" id="file" aria-label="原件下载" title="原件下载">${icon('download')}</button><button class="circle" id="quiet" title="纯享模式" aria-label="纯享模式">${icon('eye-off')}</button></div></div>
 <div class="nameplate"><div class="eyebrow">HOYO　/　${isSplat?'GAUSSIAN':'MESH'}</div><strong>河妖后壳</strong><p>${esc(i.description)}</p><div class="actions">${btn(printLink(v),'打印工作台','printer','ink')}${btn(cmp(v),'对比','columns-2')}${btn('#docs/run-'+i.id,'提示词','book-open')}</div></div>
 <div class="viewfoot"><button class="circle" aria-label="旋转开关" title="旋转开关" id="spin">${icon('rotate-3d')}</button><select aria-label="预设视角" id="preset">${i.views.map((k,j)=>`<option value="${j}">${esc(k.name)}</option>`).join('')}</select><button id="info" class="circle" title="版本资料" aria-label="版本资料">${icon('info')}</button><button id="share" class="circle" aria-label="复制链接" title="复制链接">${icon('link')}</button></div>
 <button class="circle" title="退出纯享" aria-label="退出纯享" id="revive" hidden>${icon('eye')}</button>
 </section>`;
 let ctl=null,live=null,spin=false;
 const qel=$('#quality'),ver=$('#version'),preset=$('#preset'),wait=$('#wait'),view=$('.viewer'),host=$('#canvas');
 qel.value=q.get('quality')==='high'?'high':'low';preset.value=i.views[+q.get('view')]?String(+q.get('view')):'0';
 const quiet=on=>{view.classList.toggle('quiet',on);$('#revive').hidden=!on};
 $('#quiet').onclick=()=>quiet(true);$('#revive').onclick=()=>quiet(false);if(q.get('pure')==='1')quiet(true);
 $('#info').onclick=()=>view.classList.toggle('showPlate');
 $('#share').onclick=()=>copy(new URL(legacyHo(v,qel.value)+(qel.value==='high'?'&':'?')+'view='+preset.value+(view.classList.contains('quiet')?'&pure=1':''),location.href).href);
 $('#spin').onclick=()=>{spin=!spin;live?.setMode(spin?'turn':'orbit');$('#spin').setAttribute('aria-pressed',String(spin))};
 $('#file').onclick=()=>downloadPanel(i);ver.onchange=()=>location.hash=legacyHo(ver.value,qel.value);
 preset.onchange=()=>{live?.setMode('orbit');spin=false;$('#spin').setAttribute('aria-pressed','false');live?.view(+preset.value)};
 const events=new AbortController();
 document.addEventListener('keydown',e=>{if(e.key==='Escape')quiet(false);if(e.key==='h'&&!e.ctrlKey&&!e.metaKey&&!dlg.open)quiet(!view.classList.contains('quiet'))},{signal:events.signal});
 unmount=()=>{events.abort();ctl?.abort();live=null};
 async function load(){
  ctl?.abort();ctl=new AbortController();const signal=ctl.signal,lite=qel.value==='low';live=null;host.replaceChildren();wait.hidden=false;
  wait.innerHTML=`<div>正在载入${lite?'流畅':'高清'}版 · ${fmt(lite?i.liteBytes:i.srcBytes)}</div><progress></progress>`;
  const prog=wait.querySelector('progress');
  try{
   const sc=await mount(host,i,lite?i.lite:old(i.src),(n,t)=>{if(t){prog.max=t;prog.value=n}},signal,()=>{spin=false;$('#spin')?.setAttribute('aria-pressed','false')},lite);
   if(signal.aborted||!sc)return;
   live=sc;sc.view(+preset.value,true);if(spin)sc.setMode('turn');wait.hidden=true;
   if(!isSplat)lighting({parent:view,menu:$('.viewtools'),getScenes:()=>[sc],hardware:!!i.detachable,signal});redraw()
  }catch(err){
   if(signal.aborted)return;
   wait.innerHTML=`<div>未能打开三维视窗，请检查 WebGL 和网络。</div><div class="actions"><button class="btn" id="retry">重试</button>${btn(old('#work/'+i.id),'原站查看','arrow-up-right')}${i.preview?btn(old(i.preview),'看环绕视频','play'):''}</div>`;$('#retry').onclick=load;redraw()
  }
 }
 qel.onchange=()=>{const url=new URL(location.href);url.hash=legacyHo(v,qel.value);history.replaceState(null,'',url);load()};load()
}
const sections=[
 ['review179','双壳修订手册 · 意见、改法与验收','docs/review179.md'],
 ['lock17','河妖 v2.7.1 与灼凉 v1.7.9 · 锁扣修复','docs/lock17.md'],['fair','灼凉 · v1.6 修边与装配孔','docs/fair.md'],['rib','灼凉 · 中筋版工作报告','docs/rib.md'],['zhuoliang','灼凉 · 首版工作报告','docs/zhuoliang.md'],['zlbrief','灼凉 · 双批处理与装配','ai/zhuoliang.txt'],['checklist','新项目采集清单','ai/checklist.txt'],['publish','新站交付检查','ai/publish.txt'],
 ...[['hoyo-report','河妖 · 工作报告'],['hoyo-master','完整执行委托'],['hoyo-00-start','00　委托与输入'],['hoyo-01-capture','01　采集与质检'],['hoyo-02-pose','02　定姿与配准'],['hoyo-03-gs','03　高斯重建'],['hoyo-04-cad','04　实体建模'],['hoyo-05-print','05　打印与装配'],['hoyo-06-delivery','06　验收与交付'],['hoyo-07-resources','07　参考资料'],['hoyo-brief','早期委托'],['hoyo-guide','制作指南'],['hoyo-result','实测结果'],['hoyo-fit','锁座与装配'],['hoyo-rings','转台复核'],['hoyo-structure','结构复核'],['hoyo-print','打印资料'],['hoyo-compare','对照说明'],['hoyo-studio','棚拍说明'],['hoyo-later','后续迭代'],['hoyo-wall','内壁修订'],['hoyo-transcript','制作对话摘录']].map(([id,t])=>[id,t,'records/hoyo-backshell/'+id+'.txt'])
];
function pageAI(){
 main.innerHTML=`<div class="wrap sub">${lead('FOR AI','把制作经验交给 AI','给能访问工程文件的 AI 一个公开网址，让它自行查阅拍摄、相机解算、建模、打印和验收资料。')}
 <section class="paper copylink"><img src="mark.svg" alt=""><div><h2>AI 阅读入口</h2><p>从这里可直接查阅灼凉实测报告与河妖各阶段的制作经验。</p><div class="urlbar"><input aria-label="AI 索引网址" readonly value="${esc('https://deeps-touch.github.io/longtail-tit/llms.txt')}"><button class="btn ink" id="copyurl">${icon('copy')}复制网址</button></div></div></section>
 <div class="duo"><section class="paper"><div class="eyebrow">01　/　PROJECT</div><h2>新项目委托</h2><p>逐项填写照片位置、尺寸证据、实物用途和交付要求。表单在本机生成可复制或下载的提示词。</p><div class="actions">${btn('records/hoyo-backshell/prepare.html','填写新项目','notebook-pen','ink')}${btn('#docs/checklist','采集清单','clipboard-list')}</div></section>
 <section class="paper"><div class="eyebrow">02　/　REPLAY</div><h2>按阶段复现</h2><p>从两批照片的异常检查开始，分别复核固定螺杆和打印几何。按需阅读各版提示词。</p><div class="actions">${btn('docs/review179.html','双壳修订手册','book-open','ink')}${btn('#docs/zlbrief','灼凉复核委托','book-open','ink')}${btn('#docs/hoyo-master','河妖完整提示词','scroll-text')}</div></section></div>
 <div class="note"><h3>已有浮光图册项目</h3><p>原站发布助手会生成对应图册的指令，供有发布权限的操作者使用。长尾山雀的本机相册不向图册自动同步。</p><div class="actions">${btn('#docs/publish','长尾山雀交付清单','book-check')}${btn(old('publish/'),'浮光图册发布助手','external-link')}${btn(old('publish/records.html'),'添加图册工程资料','file-plus')}${btn('llms.txt','查看纯文字索引','file-text')}</div></div></div>`;
 $('#copyurl').onclick=()=>copy($('.urlbar input').value)
}
function textDoc(txt,path){
 const re=/\[([^\]\n]+)\]\(([^\s)]+)\)/g;
 const inline=l=>{
  let out='',i=0;
  for(const m of l.matchAll(re)){
   out+=esc(l.slice(i,m.index));i=m.index+m[0].length;
   let url;try{url=new URL(m[2],new URL(path,location.href))}catch{}
   out+=url&&['https:','http:'].includes(url.protocol)?'<a href="'+esc(url.href)+'" target="_blank" rel="noopener">'+esc(m[1])+' ↗</a>':esc(m[0])
  }
  return (out+esc(l.slice(i))).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>')
 };
 const lines=txt.split(/\r?\n/),out=[];
 const row=(l,tag)=>'<tr>'+l.trim().replace(/^\||\|$/g,'').split('|').map(x=>'<'+tag+'>'+inline(x.trim())+'</'+tag+'>').join('')+'</tr>';
 for(let n=0;n<lines.length;n++){
  const l=lines[n],m=/^(#{1,5})\s+(.*)/.exec(l);
  if(m){out.push('<h3>'+inline(m[2])+'</h3>');continue}
  const resource=/^- (.+?)\s+(https:\/\/deeps-touch\.github\.io\/longtail-tit\/[^\s]+)$/.exec(l);
  if(resource){
   const href=new URL(resource[2]).href;
   out.push('<a href="'+esc(href)+'" target="_blank" rel="noopener">'+esc(resource[1])+' ↗</a>');continue
  }
  if(/^\s*\|/.test(l)&&/^\s*\|[\s:|-]+-$|^\s*\|[\s:|-]*---[\s:|-]*\|\s*$/.test(lines[n+1]||'')){
   let rows='';n++;
   while(/^\s*\|/.test(lines[n+1]||''))rows+=row(lines[++n],'td');
   out.push('<div class="tablebox"><table><thead>'+row(l,'th')+'</thead><tbody>'+rows+'</tbody></table></div>');
   continue
  }
  out.push(inline(l))
 }
 return out.join('\n')
}
async function documents(id,run){
 const all=sections.concat(library.map(i=>['run-'+i.id,'河妖 '+i.variant,'records/hoyo-backshell/run-'+i.id+'.txt']));
 const [key,t,path]=all.find(a=>a[0]===id)||all[0];
 main.innerHTML=`<div class="wrap sub docs">${lead('FIELD NOTES','报告与提示词','阅读实测与试制记录，或将对应章节交给 AI 继续处理。')}
 <div class="note"><b>河妖 v2.7.8 · 双侧耳后</b><p>两侧耳后均回缩 1.05 mm、内收 0.35 mm。打开热图看两侧变化。</p><div class="actions"><a class="btn ink" href="compare/?model=hoyo&a=v31&b=v34&m=heat&max=.5">双侧热图</a><a class="btn" href="designer/guide/#seat">学习切换直角</a><a class="btn" href="compare/?a=v32&amp;b=v33&amp;m=heat">毫米热图</a></div></div>
 <div class="note"><b>河妖 v2.7.6 · 装配试样</b><p>锁舌内退并放平，A 侧耳后缩回。先在设计台导出局部试件，再决定整壳参数。</p><div class="actions">${btn('designer/?model=hy&rev=276','微调与导出','spline','ink')}</div></div><div class="note"><b>河妖 v2.7.5 · 舌背及窄棱精修</b><div class="actions"><a class="btn ink" href="swap/">图文说明</a><a class="btn" href="compare/?a=v30&amp;b=v31">与上版对比</a></div></div><div class="note"><b>河灼版与灼河版</b><div class="actions"><a class="btn ink" href="swap/report19.html#zh19">灼河 v1.9 尾弧与接筋</a><a class="btn" href="swap/report18.html#zh18">灼河 v1.8 尾筋留边</a><a class="btn" href="swap/report17.html#zh17">灼河 v1.7 尾弧</a><a class="btn" href="swap/report16.html">v1.6 接口与筋线</a><a class="btn" href="swap/report15.html">v1.5 结构复核</a><a class="btn" href="swap/notes.html">历次报告与建模经验</a><a class="btn" href="swap/report.html#hz14">全壳复核</a></div></div><div class="docsgrid"><aside><a href="#ai" class="btn ink">${icon('sparkles')}AI 阅读入口</a><select id="docpick" aria-label="选择文档">${all.map(([k,s])=>`<option value="${k}" ${k===key?'selected':''}>${esc(s)}</option>`).join('')}</select>
 <div class="doclinks">${all.map(([k,s],j)=>`${[0,6,18,28].includes(j)?'<small>'+({0:'本次采集',6:'河妖资料',18:'更多档案',28:'版本提示词'})[j]+'</small>':''}<a href="#docs/${k}" class="${k===key?'selected':''}">${esc(s)}</a>`).join('')}</div></aside>
 <article class="paper"><h2>${esc(t)}</h2><div class="actions">${['review179','lock17'].includes(key)?btn('docs/review179.html','双壳修订手册','book-open','ink'):''}${key==='fair'?btn('docs/fair.html','打开图文报告','book-open','ink')+btn('compare/?model=zhuoliang&a=back&b=v1710','对比上版','columns-2')+btn('#docs/zhuoliang','首版报告','file-text'):''}${key==='zhuoliang'?btn('docs/zhuoliang.html','打开图文报告','book-open','ink')+btn('docs/splat-v2.html','高斯优化报告','orbit'):''}${key==='zhuoliang'?'<a class="btn" href="docs/zhuoliang.html" download="灼凉后壳-图文工作报告.html">'+icon('download')+'保存离线报告</a>':''}<button class="btn" id="cpdoc" disabled>${icon('copy')}复制正文</button><button class="btn" id="cplink">${icon('link')}文档链接</button><a class="btn" download href="${esc(path)}">${icon('download')}${key==='zhuoliang'||key==='rib'?'下载原文':'下载'}</a></div>
 <div class="reader" id="text">正在读取…</div></article></div>
 <div class="note"><b>原版｜锁扣修复</b><div class="actions"><a class="btn ink" href="docs/lock17.html">河妖与灼凉 · 试配记录</a><a class="btn" download href="viewer/files/ZL_1711Sizing.zip">灼凉 v1.7.11 离线调尺</a></div></div><div class="note"><b>灼凉修边版试装与尺寸验收</b><div class="actions"><a class="btn ink" download href="viewer/files/ZL_FairSizing.zip">修边版离线尺码工具包</a><a class="btn" href="docs/fair.html">修边版图文报告</a><a class="btn" href="docs/fair-sizes.csv" download>423组几何核验</a><a class="btn" href="docs/fair-prints.csv" download>45组导出回读</a><a class="btn" download href="viewer/files/ZL_FitKit.zip">孔径试条与衬套</a></div></div>
 <div class="note"><b>灼凉首版试装与尺寸验收</b><div class="actions"><a class="btn" download href="viewer/files/ZL_Sizing.zip">离线尺码工具包</a><a class="btn" href="docs/sizing-423.csv" download>423组几何核验</a><a class="btn" href="docs/print-45.csv" download>45组导出回读</a></div></div><div class="note"><b>灼凉实拍记录</b><div class="actions">${btn('docs/angles.html','逐帧转角与停顿回放','rotate-3d')}${btn('docs/exposure.csv','相机参数','download')}${btn('docs/rotation.csv','转角与筛选','download')}</div></div>
 <div class="note"><b>河妖原版档案</b><div class="actions">${btn(old('records/hoyo-backshell.zip'),'河妖资料包','archive')}${btn(old('#docs/hoyo-backshell-v23?doc=hoyo-report'),'字牌与实拍对照','scan')}${btn(old('records/hoyo-backshell/inside22.html'),'内壁前后对比','columns-2')}</div></div></div>`;
 $('#docpick').onchange=e=>location.hash='#docs/'+e.target.value;$('#cplink').onclick=()=>copy(new URL(path,location.href).href);
 const box=$('#text');
 try{const r=await fetch(path);if(!r.ok)throw Error();const s=await r.text();if(run!==routeCycle)return;box.innerHTML=textDoc(s,path);$('#cpdoc').disabled=false;$('#cpdoc').onclick=()=>copy(s)}catch{box.textContent='这份文档暂时未能打开，请检查网络或选择其他章节。'}
}
function route(){
 const run=++routeCycle;clearTimeout(timer);$('#toast').hidden=true;unmount();unmount=()=>{};dlg.close();
 const [path,query='']=location.hash.slice(1).split('?'),[p='gallery',id]=path.split('/'),page=p||'gallery',q=new URLSearchParams(query);
 if(page==='work'&&id==='zhuoliang'){location.replace(zl(Object.hasOwn(zvar,q.get('variant'))?q.get('variant'):'back',q.get('quality')==='high'?'high':'low',['measure','slice','save','fit'].includes(q.get('tool'))?q.get('tool'):'')+(q.get('pure')==='1'?'&pure=1':''));return}
 document.body.classList.toggle('immersive',page==='work');
 document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('selected',a.hash==='#'+page));window.scrollTo(0,0);
 document.title=({gallery:'作品库',capture:'拍摄助手',workbench:'打印工作台',docs:'报告与提示词',ai:'给 AI 的资料',photos:'实物相册',work:'河妖 · '+itemBy(id).variant})[page]+' · 长尾山雀';
 if(page==='work')viewer(itemBy(id),q);
 else if(page==='workbench')bench();
 else if(page==='capture')capture({main,lead,btn,icon,copy,msg,redraw});
 else if(page==='docs')documents(id,run);
 else if(page==='photos')unmount=album({main,lead,btn,icon,copy,msg,redraw,dialog,esc,dlg});
 else if(page==='ai')pageAI();else gallery();
 redraw()
}
try{
 const r=await fetch('catalog.json?v=hy278r1');if(!r.ok)throw Error('catalog');
 library=(await r.json()).items.filter(i=>i.id.startsWith('hoyo-backshell-'));route();window.addEventListener('hashchange',route)
}catch(e){console.error(e);main.innerHTML=`<div class="wrap sub"><h1>作品库暂时无法加载</h1><p>请检查网络后刷新，或先查看制作档案。</p>${btn('llms.txt','阅读索引')}</div>`}


