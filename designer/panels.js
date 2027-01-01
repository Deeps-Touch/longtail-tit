import {fitDiagram,mountLabels} from './assembly.js?v=14';
import * as G from './surface.js';
import {types,title} from './constraints.js?v=14';
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const ic=x=>'<i data-lucide="'+x+'"></i>';
export const action=(a,label,icon='',css='line',attr='')=>'<button data-act="'+a+'" class="'+css+'" '+attr+'>'+(icon?ic(icon):'')+label+'</button>';
export const tools={pick:['选择','mouse-pointer-2'],rib:['画筋','spline'],hole:['开孔','triangle'],plate:['字牌','type'],block:['禁开区','shield-x'],note:['标注','pencil-line'],fit:['提案','drafting-compass']};
export const toolButtons=()=>Object.entries(tools).map(([k,[label,i]])=>action('tool:'+k,label,i,'')).join('');
export const note=s=>'<p class="note">'+s+'</p>',tip=s=>'<div class="tip">'+s+'</div>',row=(...s)=>'<div class="row">'+s.join('')+'</div>';
export const stat=(a,b)=>'<div class="cap"><span>'+a+'</span><b>'+b+'</b></div>';
export const group=(h,s,icon)=>'<section>'+(h?'<h3>'+(icon?ic(icon):'')+h+'</h3>':'')+s+'</section>';
const names={rib:'spline',hole:'triangle',plate:'type',block:'shield-x',note:'pencil-line',fit:'drafting-compass'};
export const fmt=(x,n=1)=>Number(x).toFixed(n).replace(/\.0+$/,'');
export function tree(b,doc,sel,open){
 if(!b)return '';
 const entry=(id,text,icon,sub='',extra='')=>action('select:'+id,'<span>'+esc(text)+'</span><small>'+sub+'</small>',icon,'treeRow '+extra+(sel===id?' active':''));
 const header=(k,text,meta)=>action('fold:'+k,text+'<small>'+meta+'</small>',open[k]?'chevron-down':'chevron-right','treeRow');
 const status=id=>doc.hidden.includes(id)?'已移除':doc.items.some(t=>t.origin===id&&!t.off)?'已替换':'';
 const item=t=>entry(t.id,t.name||types[t.kind],names[t.kind],t.off?'隐藏':t.kind==='fit'||t.kind==='note'?'提案':'',t.off?'faint':'');
 return entry('home',G.names[b.key]+' · 原始件','box',ic('lock-keyhole'))+entry('guard','固定保护面','shield-check',ic('lock-keyhole'))+'<div id="fitTree"></div>'+
 (b.originals.length?'<div class="folder">'+header('r','原筋与字牌',b.originals.length)+(open.r?b.originals.map((r,i)=>entry('r:'+i,r.name,names[r.kind],status('r:'+i),'indent')).join(''):'')+'</div>':'')+
 (b.holes.length?'<div class="folder">'+header('h','原轻量孔',b.holes.length)+(open.h?action('startBatch','框选原孔 · 批量调整','scan','line wide')+action('hideAll','批量封孔 / 还原','','text wide')+b.holes.map((r,i)=>entry('h:'+i,'轻量孔 '+String(i+1).padStart(2,'0'),'triangle',status('h:'+i),'indent')).join(''):'')+'</div>':'')+
 '<div class="folder">'+header('new','我的设计',doc.items.length)+(open.new?(doc.items.length?doc.items.map(item).join(''):'<div class="empty">从上方选择工具，在壳面落点。也可以直接选择已有的筋或孔。</div>'):'')+'</div>';
}
const check=(t,key,label)=>'<label class="row"><span>'+label+'</span><input type="checkbox" data-key="'+key+'" '+(t[key]?'checked':'')+'></label>';
export const num=(t,k,h,min,max,step=.1)=>'<div class="ctrl"><span>'+h+'</span><input aria-label="'+h+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" data-key="'+k+'" value="'+(+t[k]).toFixed(step<.1?2:step===1?0:1)+'"><input aria-label="'+h+' 滑块" type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-key="'+k+'" value="'+t[k]+'"></div>';
const input=(t,k,limit=40)=>'<input type="text" data-key="'+k+'" value="'+esc(t[k])+'" maxlength="'+limit+'">';
const select=(t,k,options)=>'<select aria-label="'+k+'" data-key="'+k+'">'+Object.entries(options).map(([v,n])=>'<option value="'+v+'" '+(t[k]===v?'selected':'')+'>'+n+'</option>').join('')+'</select>';
const xy=(a,prefix)=>row(...['U','V'].map((k,i)=>'<label>'+k+'<input data-key="'+prefix+i+'" type="number" min="-255" max="255" step=".1" value="'+(+a[i]).toFixed(2)+'"></label>'));
function location(t){
 return group('曲面位置',xy(t.uv,'uv')+num(t,'angle','方向 °',-180,180,1)+note('拖动中心圆点可移动。U、V 为曲面展平坐标，尺寸按局部毫米计算。'),'move')
}
export function panel({b,doc,sel,index,mode,stats,error,openings,hit}){
 if(!b)return '';
 const t=doc.items.find(x=>x.id===sel),rules=doc.rules;
 const act=action;
 if(mode==='window')return group('指定局部工作面',note('先旋转到内侧，再点击一处平坦、没有孔的内壁。')+tip('只开放点击点附近的圆形范围，其余原始面逐面锁定。请自行避开装配结构，通用 STL 没有原工程的零件定义。')+num(rules,'radius','工作半径 mm',12,90,1)+act('tool:pick','取消选面','','line wide'));
 if(mode!=='pick'&&!t){
  let hint={rib:'依次点击壳体内壁放置控制点。完成后拖点改线，也可继续插入控制点。',hole:'点选孔心，在右侧设置大小、旋转和阵列。避让检查以当前未移除的筋和孔为准。',plate:'在内壁点击牌面中心，然后输入文字。凸字与凹字都生成实体。',block:'点击放置矩形禁开区，可拖动、旋转及调整尺寸。',note:'点击壳体添加带编号的标注，也可记录对圆角、直角或曲率的要求。',fit:'点选锁舌、锁座、壳口或转轴，输入左右和前后偏移，绘制修改提案。该图层不会修改打印件。'};
  return group(tools[mode][0],tip(hint[mode])+(mode==='fit'&&b.anchors?'<div class="buttons">'+Object.keys(b.anchors).map(k=>act('anchor:'+k,mountLabels[k])).join('')+'</div>'+note('用原始工程坐标定位。左右按打印件 X 轴正负区分。'):'')+act('tool:pick','退出工具 · Esc','','line wide'),tools[mode][1])
 }
 if(sel.startsWith('h:')||sel.startsWith('r:')){
  const [k,id]=sel.split(':'),r=(k==='h'?b.holes:b.originals)[id],x=doc.items.find(q=>q.origin===sel),hidden=doc.hidden.includes(sel);
  const method=k==='h'?'移动或缩放时，先按原孔两圈边界拟合内外曲面，再按新位置切穿。原孔轮廓也可以换成圆角三角形。':r.kind==='rib'?'重画会先移除这条筋的可编辑段，再按控制线重新放样。靠近接口的连接端保留原位。':'替换原刻字区，保留周围壳体并重建可编辑牌面。';
  return group('', '<div class="tag">'+ic('scan-line')+'原件特征</div><h2>'+(r.name||'轻量孔 '+String(+id+1).padStart(2,'0'))+'</h2>'+note(method)+
    (r.width?stat('原筋参考宽度',r.width+' mm')+stat('重画起始宽度',G.fromOriginal(b,sel).width+' mm'):'')+
    (x?act('select:'+x.id,'编辑替换件','pencil','primary wide'):act('convert',k==='h'?'移动 / 修改此孔':r.kind==='rib'?'编辑筋线':'更换字牌','pencil','primary wide'))+
    row(act('zoom','局部放大','zoom-in'),act('originalToggle',x||hidden?'还原原件':'移除此项',x||hidden?'rotate-ccw':'eraser'))+
    (k==='h'?act('hideAll','批量封孔 / 还原','','line wide'):'')+tip('未修改的特征沿用原始三角面。操作可撤销。'))
 }
 if(sel==='guard'||sel==='rules'){
  return group('安全约束',tip('橙色为原始保护面。普通工具避开这些区域。装配精修需逐项解锁，转轴保留原位。附加留边可以扩大保护范围。')+
   num(rules,'buffer','附加留边 · 展开单位',0,16,.5)+num(rules,'gap','新孔净间距 mm',.6,12)+num(rules,'ribGap','孔到筋 / 牌 mm',.4,10)+num(rules,'wall','基壁采样下限 mm',.8,6)+note('安全检查按局部轮廓与采样壁厚执行。孔自身会切穿，强度和装配仍需试件验证。')+row(act('tool:block','画禁开区','shield-x'),act('tool:fit','装配提案','drafting-compass')),'shield-check')+
   group('材料估重',num(rules,'density','密度 g/cm³',.3,3,.01)+note('按封闭实体净体积估算。切片填充、支撑、五金和损耗不计入。'))+group('',act('select:home','回到概览','arrow-left','line wide'))
 }
 if(!t){
  const custom=b.key==='custom';
  return group('', '<div class="tag">'+ic('box')+(custom?'本机导入':'59 cm　/　四槽基准')+'</div><h2>'+G.names[b.key]+(custom?'':'后壳')+'</h2>'+
  (custom?note('未知 STL 的旧孔、原筋、锁舌无法自动关联。选择确认安全的局部内壁后，可在该区域新增结构。')+act('window','指定局部工作面','scan','primary wide'):note('点选孔或主筋即可编辑。用上方工具在内壁增加新结构。')+row(act('select:r:0','选择原筋','spline'),act('toggleHoles','查看原孔','triangle'))+act('startBatch','框选原孔 · 批量调整','scan','line wide')+act('example','孔阵与刻字示例','wand-sparkles','line wide')+act('light','收窄主筋示例','feather','line wide')+note('展开图适合从侧面选孔。按住空格对照，按 H 隐藏标记。')))+
  '<div id="mountBlock"></div>'+group('装配保护',stat('当前锁定三角面',(stats?.protected??b.count).toLocaleString())+stat('原始网格',b.nf.toLocaleString()+' 面')+(custom?'':stat('原轻量孔',b.holes.length+' 个')+stat('基准壳壁',b.thickness.toFixed(1)+' mm'))+act('rules','材料与约束','sliders-horizontal','line wide'),'shield-check')+
  group('体积变化 · cm³',stats?['patch','holes','ribs','plates'].map((k,i)=>stat(['局部补面 / 移除','切孔','加筋','字牌与刻字'][i],(stats[k]>0?'+':'')+stats[k].toFixed(3))).join('')+(stats.mount!=null?stat('装配精修',stats.mount.toFixed(3)):'')+note('按加工顺序计算净变化。估重密度 '+rules.density.toFixed(2)+' g/cm³。'):'等待实体计算','scale')+
  group('检查范围',note('核对闭合、连通、贯通数、编辑区自交与保护面。壁厚为局部采样，未进行有限元分析或实物验证。')+act('report','导出几何报告','file-down','line wide'));
 }
 const n=(...a)=>num(t,...a);
 let s=group('', '<div class="tag">'+ic(names[t.kind])+(t.origin?'替换原件':t.kind==='fit'||t.kind==='note'?'仅方案图':'可编辑特征')+'</div>'+row(input(t,'name',30))+
 '<div class="buttons">'+act('duplicate','复制','copy')+act('mirror','镜像','flip-horizontal-2')+act('visibility',t.off?'显示':'隐藏',t.off?'eye':'eye-off')+act('delete','删除','trash-2','line warn')+'</div>'+
 (t.origin?note('删除替换件会恢复原件。'):'')+(error?'<div class="blocked">'+esc(error)+'</div>':''));
 if(t.kind==='hole'){
  s+=group('孔型与尺寸',select(t,'shape',{...(t.profile?{profile:'原孔轮廓'}:{}),triangle:'三角孔',circle:'圆孔'})+n('size',t.shape==='circle'?'直径 mm':t.shape==='triangle'?'边长 mm':'轮廓宽 mm',3,45)+
  (t.shape==='triangle'?n('round','角部圆角 mm',0,8)+n('edge','孔口倒圆 mm',0,1.2)+select(t,'edges',{both:'两侧孔口倒圆',inside:'只倒圆内侧 · 外侧直角',outside:'只倒圆外侧 · 内侧直角'}):'')+note('圆角设为 0 保留直角。靠近其他结构时，先缩小或移动孔。'));
  s+=group('局部阵列',n('cols','列数',1,12,1)+n('rows','行数',1,12,1)+(t.cols*t.rows>1?n('dx','列间距 mm',6,60)+n('dy','行间距 mm',6,60)+n('grad','末端尺寸变化 %',-65,75,1)+check(t,'stagger','奇偶行错开')+check(t,'flip','交替翻转')+tip('按住 Shift 点击阵列孔可单独屏蔽。触及保护区的孔会自动跳过。')+act('split','拆成单孔独立编辑','ungroup','line wide')+(openings||''):''));
 }
 if(t.kind==='rib'){
  s+=group('筋线 · '+t.path.length+' 个点',row(act('continue',mode==='rib'?'完成绘制':'继续落点',mode==='rib'?'check':'plus','primary'),act('zoom','局部放大','zoom-in'))+
    note('拖动圆点改变路径，双击线段插点。沿筋高方向向壳内增厚。')+
    (t.path.length?row(act('prevPoint','‹'),'<small>控制点 '+(index+1)+'</small>',act('nextPoint','›'),act('dropPoint','删点'))+xy(t.path[index],'pt'):'')+
    check(t,'smooth','平滑曲线')+n('width','根部宽度 mm',1.5,32)+n('top','顶部宽度比例 %',35,100,1)+n('height','隆起高度 mm',.5,8)+n('round','顶边圆角 mm',0,4)+select(t,'edges',{both:'两条顶边都圆润',left:'沿绘制方向只圆左边',right:'沿绘制方向只圆右边'})+note('圆角受顶部半宽和筋高限制。筋交叉时执行实体融合。'));
 }
 if(t.kind==='plate'){
  s+=group('牌面文字',input(t,'text',24)+row(select(t,'font',{'Microsoft YaHei':'微软雅黑',SimSun:'宋体',KaiTi:'楷体',Arial:'Arial','Times New Roman':'Times New Roman'}),check(t,'bold','加粗'))+
   row(act('engrave','凹字','arrow-down',t.engrave?'active':'line'),act('emboss','凸字','arrow-up',!t.engrave?'active':'line'))+n('size','字号 mm',2,20)+n('tracking','字距 mm',0,6)+n('depth',t.engrave?'凹入深度 mm':'凸起高度 mm',.15,3,.05)+note('使用本机字体。保存方案会同时保存当前字形轮廓。'));
 }
 if(['plate','block'].includes(t.kind))s+=group(t.kind==='plate'?'牌框':'禁开范围',n('w','宽度 mm',5,100)+n('h','高度 mm',4,65)+n('round','边角半径 mm',0,16)+(t.kind==='plate'?n('height','牌厚 mm',.4,5):note('区域内的新开孔、筋和字牌均会受到限制。')));
 if(['hole','plate','block'].includes(t.kind))s+=location(t)+group('',act('zoom','局部放大','zoom-in','line wide'));
 if(t.kind==='fit'||t.kind==='note'){
  s+=group('修改说明','<textarea rows="3" data-key="memo" maxlength="180">'+esc(t.memo)+'</textarea>'+
   (t.kind==='fit'?'<div id="drawing">'+fitDiagram(t)+'</div>'+select(t,'part',{slot:'锁孔与安全区',tongue:'锁舌接口',seat:'锁扣底板',rim:'壳口 / 贴脸边',hinge:'转轴'})+n('dx','横向偏移 mm',-12,12,.05)+n('dy','纵向偏移 mm',-12,12,.05)+n('dz','内退量 mm',-5,5,.05)+n('angle','旋转 °',-30,30,1)+n('w','宽度 mm',2,76)+n('h','高度 mm',1,34)+n('round','边角半径 mm',0,8)+(t.part==='tongue'?n('tip','舌端中央厚度 mm',1,9,.05)+n('shoulder','两肩高度 mm',1,18):'')+(t.part==='slot'?n('pitch','孔心距 mm',12,35)+n('safe','留实半径 mm',2,21):'')+tip('橙色为建议轮廓，绿色为留实示意。圆角填 0 表示直角。装配提案仅写入方案图和工程，留实示意不替代禁开区。'):'')+act('poster','导出带标注方案图','image-down','line wide'))
 }
 return s
}
