import {fitTitle,fitKeys,activePart,isEar,isSlot,isBand,kindOf,numberRanges,edgeFlags,station,slotShape,neutral,rev276,revisionData} from './fittings.js?v=14';
import {bladeShape} from './blade.js?v=14';
import {esc,ic,action as act,group,note,row,stat} from './panels.js?v=14';
const icons=k=>isSlot(k)?'rectangle-horizontal':(isEar(k)||isBand(k))?'spline':'component';
export const atMount=s=>s.startsWith('mount:')?s.split(':')[1]:'';
const initial=(b,doc,k)=>activePart(b,revisionData(doc)||{},k);
export const listTitle=(b,doc)=>revisionData(doc)?'河妖 v'+doc.revision.split('').join('.'):'';
export const slotLabel=k=>k.startsWith('right')?'A 侧 · X+':'B 侧 · X−';
export function mountTree(b,doc,sel,permit,expand){
 const keys=fitKeys(b);if(!keys.length)return '';
 const count=Object.keys(doc.mount||{}).length;
 return '<div class="folder hardware">'+act('fold:fits','装配精修<small>'+(count?count+' 处调整':'已锁定')+'</small>',expand?'chevron-down':'chevron-right','treeRow')+
 (expand?keys.map(k=>act('mount:'+k,'<span>'+fitTitle[k]+'</span><small>'+(doc.mount?.[k]?'<i class="hasFit"></i>':'')+ic(permit.startsWith(k)?'lock-keyhole-open':'lock-keyhole')+'</small>',icons(k),'treeRow indent'+(atMount(sel)===k?' active':''))).join(''):'')+'</div>'
}
export function mountBlock(b,doc){
 if(!fitKeys(b).length)return '';
 return group('装配精修',note(b.fittings.tongue?'锁舌、耳后、锁孔和安全区可按部位解锁。通过复核后直接导出 STL。':'四个锁孔和各自的安全区可逐个解锁。转轴筒保留原件。')+
 act('mount:open','选择装配部位','component','primary wide')+
 (b.key==='hy'&&doc.revision!=='278'?act('open278','打开河妖 v2.7.8 · 双侧耳后','corner-up-right','line wide'):'')+
 (b.key==='hy'&&doc.revision!=='277'?act('open277','打开河妖 v2.7.7 · 直角','corner-up-right','line wide'):'')+
 (b.key==='hy'&&doc.revision!=='276'?act('open276','打开河妖 v2.7.6','corner-up-right','line wide'):'')+
 (revisionData(doc)?'<div class="revisionNote">已载入 '+(doc.revision==='278'?'2.7.8 双侧耳后版':doc.revision==='277'?'2.7.7 舌根直角版':'2.7.6 试装版')+'。按空格看 2.7.5 原件。</div>':''),'settings-2')
}
const labels={start:'从整段的 %',finish:'到整段的 %',blend:'两端渐变 mm',lower:'整体下移 mm',pitch:'放平角度 °',shift:'横向偏移 mm',width:'总宽 mm',reach:'中央伸出 mm',shoulder:'侧肩高度 mm',center:'中央厚度 mm',sides:'侧端厚度 mm',fall:'端部下坡 mm',band:'下坡宽度 mm',bow:'横向拱高 mm',planR:'平面转角 R',edgeR:'纵向棱边 R',noseR:'前缘圆角 R',pull:'沿接缝回缩 mm',inset:'向壳内收 mm',station:'弧段中心 mm',span:'影响半长 mm',feather:'渐变比例',depth:'向壳身过渡 mm',outer:'外侧边 R',inner:'贴头边 R',u:'沿孔排 U mm',v:'向壳内 V mm',angle:'旋转角 °',length:'槽总长 mm',r:'角部 R 上限',safe:'安全半径 mm',land:'最少留料 mm'};
const edgeName={planL:'轮廓 −X',planH:'轮廓 +X',topL:'贴合面 −X',topH:'贴合面 +X',backL:'舌背 −X',backH:'舌背 +X',noseTop:'前缘 · 正面',noseBack:'前缘 · 背面',c0:'① 右上',c1:'② 左上',c2:'③ 左下',c3:'④ 右下'};
const svg=(vb,path)=>'<svg class="fitDrawing" viewBox="'+vb+'" aria-label="装配局部截面">'+path+'</svg>';
export function partDrawing(b,k,p,safe){
 const poly=(ps,cls)=>'<polygon class="'+cls+'" points="'+ps.map(v=>v.join(',')).join(' ')+'"/>';
 if(isSlot(k)){
  const pt=v=>v.map(([x,y])=>[x-station(k),-y]);
  const q=safe?Math.max(9,p.safe+1):Math.max(7,Math.abs(p.u)+p.length*.58+1,Math.abs(p.v)+p.length*.48+1);
  const vb=[-q*1.55+p.u,-q-p.v,3.1*q,2*q].join(' ');
  return svg(vb,'<circle class="guardline" cx="'+p.u+'" cy="'+(-p.v)+'" r="'+p.safe+'"/>'+poly(pt(slotShape(k,neutral(b,k))),'nominal')+poly(pt(slotShape(k,p,p.land)),'land')+poly(pt(slotShape(k,p)),'solid')+'<g transform="translate('+p.u+' '+(-p.v)+') rotate('+(-p.angle)+')"><path d="M-1,0H1M0,-1V1" class="centerline"/>'+(!safe?['1','2','3','4'].map((n,i)=>'<text x="'+((p.length/2+1)*([1,2].includes(i)?-1:1))+'" y="'+((p.width/2+1.13)*(i>1?1:-1))+'" font-size="1.55">'+n+'</text>').join(''):'')+'</g>')
 }
 if(k==='tongue'){
  const section=q=>{
   const s=bladeShape(b,q);
   const pt=(x,front)=>[x+q.shift,-s.face(x,s.end(x),front)];
   const x=Array.from({length:241},(_,i)=>s.w*(i/120-1));
   return x.map(t=>pt(t,true)).concat(x.reverse().map(t=>pt(t,false)))
  };
  return svg('-28 -6 56 14',poly(section(neutral(b,k)),'nominal')+poly(section(p),'solid')+'<path class="centerline" d="M0,-5 V7"/><text x="-24" y="-3.45" font-size="1.9">−X</text><text x="24" y="-3.45" font-size="1.9">+X</text>')
 }
 const arc=(r,x,y,z,w)=>r?' Q'+x+','+y+' '+z+','+w:' L'+z+','+w;
 const rx=p.outer,ri=p.inner;
 return svg('-3 -1 13 6','<path class="nominal" d="M8 0H.3 Q0 0 0 .3V3.2 Q0 3.5 .3 3.5H8"/><g transform="translate('+(p.pull||0)+' '+(p.inset||0)+')"><path class="solid" d="M7.5 0H'+rx+arc(rx,0,0,0,rx)+'V'+(3.5-ri)+arc(ri,0,3.5,ri,3.5)+'H7.5"/></g>')
}
const chip=(name,label,css='')=>act(name,label,'','fitChip '+css);
export function mountPanel(b,doc,sel,permit,error,stats){
 const k=atMount(sel),safe=sel.endsWith(':safe'),p=activePart(b,doc.mount,k),edit=permit===sel.slice(6),kind=kindOf(k);
 const n=a=>{
  const [min,max,step]=numberRanges[kind][a];
  return '<div class="ctrl"><span>'+labels[a]+'</span>'+['number','range'].map(t=>'<input type="'+t+'" aria-label="'+labels[a]+(t==='range'?' 滑块':'')+'" data-part="'+a+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+p[a]+'">').join('')+'</div>'
 };
 const edges=()=>'<div class="edgeSwitch">'+edgeFlags[kind].map(a=>'<button data-act="edge:'+a+'" class="'+(p[a]?'rounded':'')+'" aria-pressed="'+p[a]+'">'+edgeName[a]+'<b>'+(p[a]?'圆':'直')+'</b></button>').join('')+'</div>';
 const comp=fitKeys(b).map(j=>'<option value="'+j+'" '+(k===j?'selected':'')+'>'+fitTitle[j]+(j==='tongue'?' · 中央':j==='neck'?' · A 至 B':j.startsWith('right')?' · X+':' · X−')+'</option>').join('');
 const sub=isSlot(k)?row(chip('mount:'+k,'孔形与位置',safe?'':'selected'),chip('mount:'+k+':safe','安全区',safe?'selected':'')):'';
 const initialText=revisionData(doc)?doc.revision.split('').join('.')+' 初始':'原件';
 const title=safe?'安全区':fitTitle[k];
 let result='<div class="mountTop"><div class="miniLabel">'+ic('component')+'装配精修　·　'+(safe?'加工约束':'写入 STL')+'</div><select id="partChoice" aria-label="选择装配部位">'+comp+'</select>'+sub+
 '<div class="permitRow">'+act('togglePermit',edit?'锁定并保留':'解锁'+title,edit?'lock-keyhole-open':'lock-keyhole',edit?'unlock':'primary')+act('trial','导出试件','download','line','title="按当前参数导出局部 STL"')+'</div>'+
 '<div class="localViews">'+(k==='tongue'?[['iso','斜看'],['plane','俯视'],['profile','侧视'],['end','端面']]:(isEar(k)||isBand(k))?[['iso','内侧'],['outer','外侧'],['profile','顺边']]:[['iso','正视'],['inside','反面'],['pair','双孔']]).map(([a,n])=>chip('fitView:'+a,n)).join('')+'</div></div>';
 if(k==='tongue'&&b.key==='hy'){
  result+='<section class="seatCard"><h3>舌根与壳口</h3>'+
   [['L','−X'],['H','+X']].map(([s,side])=>{
    const a='hard'+s,v=p[a];
    return '<div><button class="seatZoom" data-act="fitView:seat'+s+'" title="放大舌根 '+side+'">'+ic('zoom-in')+side+' 侧近看</button>'+
     '<button data-act="shoulder:'+a+'" aria-pressed="'+v+'" aria-label="'+side+' 侧舌根硬直角" '+(edit?'':'disabled')+' title="'+(edit?'切换硬直角和斜面':'先解锁锁舌')+'">'+
     '<svg viewBox="0 0 24 18" aria-hidden="true"><path d="'+(v?'M2 16H10V3H22':'M2 16H10V11L18 3H22')+'" fill="none" stroke="currentColor" stroke-width="2"/></svg>'+(v?'硬直角':'斜面过渡')+'</button></div>'
   }).join('')+'<small>'+(edit?'点右侧按钮切换。只改对应侧的舌根。':'可先近看。解锁锁舌后可分别切换。')+'</small></section>'
 }
 result+='<div class="mountSketch" id="hardwareDiagram">'+partDrawing(b,k,p,safe)+'</div>'+
 '<div id="mountNote">'+note(k==='tongue'?'舌尖截面 · 虚线为原件，实线为当前轮廓。':isSlot(k)?'橙线为孔边留料，绿线为当前孔形。':'示意截面 · 上侧为外壁，下侧为贴头面。')+'</div>';
 if(!edit)result+='<div class="partInfo">'+ic('lock-keyhole')+'仅查看。切换部位会自动锁回。</div>';
 if(error)result+='<div class="blocked">'+esc(error)+'</div>';
 const fields=(h,content)=>'<section class="hardwareField"><h3>'+h+'</h3><fieldset '+(edit?'':'disabled')+'>'+content+'</fieldset></section>';
 if(k==='tongue'){
  result+=fields('位置与角度',n('lower')+n('pitch')+n('shift')+note('下移朝魔术贴。正角度把舌尖抬回，负角度让舌尖继续下降。侧视拖动可调下移与角度。')+
    (b.key==='hy'?row(...['少退','主版','多退'].map((v,i)=>chip('fitPreset:'+i,v))):''))+
   fields('形状与截面',n('reach')+n('width')+n('shoulder')+n('center')+n('sides')+n('fall')+n('band')+n('bow')+note('端部厚度按倒圆前计算。俯视可拖动舌尖和侧边。'))+
   fields('逐边选择',edges()+n('planR')+n('edgeR')+n('noseR')+note('单击对应棱边切换圆角或直角。下方 R 值只作用于标有「圆」的边，单位为 mm。'))
 }else if(isBand(k)){
  const length=b.fittings[k].rail.at(-1)[0];
  result+=fields('选择口沿区段',n('start')+n('finish')+n('blend')+stat('整段弧长',length.toFixed(1)+' mm')+
    note((k==='neck'?'从 A 侧向 B 侧量取。':'从锁孔方向往锁舌量取。')+'拖动两端圆点选择范围，两端与原边平滑衔接。')+
    row(chip('fitPreset:entire','选取整段'),chip('fitPreset:mid','中间一半')))+
   fields('逐边选择',n('outer')+n('inner')+row(chip('fitPreset:flat','外直内圆'),chip('fitPreset:both','两边直角'))+note('R 为 0 即直角。范围外和锁座附近保持原件。试件截取选段中央附近最多 52 mm 的壳口，靠锁座时缩短。'))
 }else if(isEar(k)){
  result+=fields('耳后贴合',n('pull')+n('inset')+note('回缩让开前脸，内收压低向外的鼓包。负值反向。')+n('station')+n('span')+n('feather')+n('depth')+note('中心从锁孔旁的弧段起点量起。绿色为当前接缝，灰线为原轮廓。')+row(chip('fitPreset:ear','沿用 2.7.6 让位量')))+
  (b.fittings[k].profile?fields('口沿两条边',n('outer')+n('inner')+row(chip('fitPreset:flat','外直内圆'),chip('fitPreset:both','两边直角'))+note('R 为 0 即直角。只改选中弧段，两端与原件渐变连接。')):group('',note('当前基准保留原口沿截面，可调整这段弧线的位置和范围。')))
 }else if(safe){
  result+=fields('随孔移动的安全区',n('safe')+n('land')+note('安全圈拦截进入范围的新筋、开孔和字牌。孔边留料要求孔外仍有完整壳壁。安全圈不会增加打印材料。')+note('缩小安全圈仍保留基准件的固定保护面。'))+
   group('定位基准',stat('对应锁孔',fitTitle[k])+stat('原中心 U',station(k).toFixed(1)+' mm')+note('切到「孔形与位置」后单独解锁，才能改动这个孔。'))
 }else{
  const k2=k.slice(0,-1)+(k.endsWith('1')?'0':'1'),p2=activePart(b,doc.mount,k2);
  const pitch=Math.hypot(station(k)+p.u-station(k2)-p2.u,p.v-p2.v);
  result+=fields('孔位 · '+slotLabel(k),n('u')+n('v')+n('angle')+stat('当前孔距','<span id="pitchReadout">'+pitch.toFixed(2)+'</span> mm')+note('U 正向沿孔排从 1 指向 2，V 正向离开壳口。拖动中心点可移孔。'))+
   fields('孔形与角位',n('length')+n('width')+n('r')+edges()+row(chip('fitPreset:capsule','长圆孔'),chip('fitPreset:rect','直角孔'))+note('角号与上图一致。圆角不超过短边的一半。总长需不小于孔宽。'))+
   group('',stat('安全半径',p.safe+' mm')+stat('最少留料',p.land+' mm')+act('mount:'+k+':safe','查看安全区','shield-check','line wide'))
 }
 return result+fields('还原',act('resetPart','仅还原此处至'+initialText,'rotate-ccw','line wide'))+group('',act('select:home','回到整壳','arrow-left','line wide'))
}
export function resetFields(b,doc,k,safe){
 const old=initial(b,doc,k);
 return Object.fromEntries(Object.entries(old).filter(([s])=>['safe','land'].includes(s)===safe))
}
export function settingsFor(k,name,p){
 if(k==='tongue')return [{...rev276.tongue,lower:.6,pitch:1,fall:.35,sides:3},rev276.tongue,{...rev276.tongue,lower:1.1,pitch:1.8,fall:.65,sides:2.75}][+name];
 if(isBand(k)&&['entire','mid'].includes(name))return name==='mid'?{start:25,finish:75}:{start:0,finish:100};
 if(isEar(k)||isBand(k))return name==='ear'?rev276.rightEar:name==='flat'?{inner:.55,outer:0}:{inner:0,outer:0};
 const turn=name!=='rect';return {c0:turn,c1:turn,c2:turn,c3:turn,r:turn?p.width/2:0}
}
