const setA=[170,2,90,50,150,1400,35.9,8256,.5,160,11,800,160,11,12];
const setB=[170,2,100,52,150,1400,35.9,8256,.5,160,11,800,160,11,9];
const params=[['转一圈用时','秒',1,86400,.1],['拍摄间隔','整秒',1,3600,1],['每组张数','张',2,9999,1],['镜头焦距','mm',1,1500,.1],['最外点旋转半径','mm',1,10000,.1],['相机至转轴距离','mm',10,50000,1],['感光元件长边','mm',1,100,.1],['照片长边','px',128,100000,1],['目标拖影上限','px',.05,5,.05],['原快门分母','1/s',1,32000,1],['原光圈','F',.7,64,.1],['原 ISO','',1,512000,1],['新快门分母','1/s',1,32000,1],['新光圈','F',.7,64,.1],['拍摄组数','组',1,200,1]];
const steps=[1,2,3,4,5,6,8,10,13,15,20,25,30,40,50,60,80,100,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000,2500,3200,4000,5000,6400,8000,10000,12500,16000,20000,25000,32000];
export function capture({main,lead,btn,icon,copy,msg,redraw}){
 const $=s=>main.querySelector(s);
 const input=i=>{const [n,u,min,max,step]=params[i];return `<label>${n}<span class="unit"><input id="c${i}" type="number" min="${min}" max="${max}" step="${step}" value="${setA[i]}" inputmode="${step===1?'numeric':'decimal'}"><small>${u}</small></span></label>`};
 const set=ids=>`<div class="inputs">${ids.map(input).join('')}</div>`;
 main.innerHTML=`<div class="wrap sub">${lead('CAPTURE LAB','拍摄助手','输入实际圈速和相机距离，估算每组覆盖、运动拖影与同光照下的等效 ISO。')}
 <div class="actions presets">${btn('docs/angles.html','实测转角回放','rotate-3d','ink')}<button class="btn" id="z1">灼凉 · 第一批</button><button class="btn" id="z2">灼凉 · 第二批整组</button><button class="btn" id="hy">河妖 · 曝光参照</button></div>
 <div class="calc"><div>
 <section class="paper"><h2>${icon('rotate-3d')}转台与间隔</h2>${set([0,1,2,14])}<p>计算预设采用标称 170 秒一圈，第二批整组预设不含停转的 40 张。首张在第 0 秒。Z8 使用整秒间隔。实测圈速有变化时，以图像定位为准。</p></section>
 <section class="paper"><h2>${icon('scan')}构图与运动</h2>${set([3,4,5,8])}<details><summary>感光元件与像素</summary>${set([6,7])}</details><p>沿镜头方向估计至转轴的距离。半径和机距是可改的示例，需按现场测量。以近侧点的针孔投影近似，不含振动与失焦。</p></section>
 <section class="paper"><h2>${icon('aperture')}等效曝光</h2>${set([9,10,11,12,13])}<p>用当前光线下一张曝光合适的照片作基准。快门 1/160 秒填 160。光圈数越大，进光量越少。</p></section>
 </div><aside class="results"><div class="eyebrow">LIVE　/　拍摄方案</div><div id="values" aria-live="polite"></div><div class="actions"><button class="btn" id="copyPlan">${icon('copy')}复制方案</button><button class="btn" id="useSpeed">采用建议快门</button></div></aside></div>
 <div class="sectionline"><h2>实拍参数档案</h2></div>
 <div class="note actual"><h3>为什么要按实拍角度取样？</h3><p>拍摄间隔稳定在 2 秒，盘面仍会停转或变速。第 237 组转了约 718°，第 240 组只转了约 53°。打开回放可逐帧检查 19 组的 1,740 张照片，查看候选机位和转角空档。</p><div class="actions">${btn('docs/angles.html?group=237','237 · 近两圈','orbit')}${btn('docs/angles.html','240 · 停转','pause')}${btn('docs/angles.html?group=241','241 · 补拍','rotate-3d')}${btn('docs/rotation.csv','逐组转角表','download')}</div></div>
 <div class="tablebox"><table><thead><tr><th>项目</th><th>组号</th><th>焦距</th><th>曝光</th><th>张数</th></tr></thead><tbody>
 <tr><td>灼凉 · 第一批</td><td>226–235</td><td>50–51 mm</td><td>F11　1/160　ISO 800</td><td>10 × 90</td></tr>
 <tr><td>灼凉 · 第二批</td><td>237–245</td><td>52–53 mm</td><td>F11　1/160　ISO 800</td><td>8 × 100 ＋ 40</td></tr>
 <tr><td>灼凉 · 手持</td><td>246</td><td>52–53 mm</td><td>F11　1/160　ISO 800</td><td>53</td></tr>
 <tr><td>河妖 · 转台</td><td>214–225</td><td>50–51 mm</td><td>F10　1/640　ISO 5000</td><td>12 × 50</td></tr>
 </tbody></table></div>
 <div class="note"><h3>尼康 Z8 · 连续旋转拍摄</h3><p>灼凉两批转台照片的白平衡为 5500 K，手动对焦，间隔中位数均为 2 秒。第 240 组在第 13 张后基本停转，整组留作排查，建模采用相近高度补拍的第 241 组。河妖的曝光参照只载入旧曝光值。</p>
 <ol><li>按现场灯光设置 M 档、固定白平衡和 ISO。三脚架固定，检查最远和最近孔边是否清晰，锁定本圈焦距和焦点。</li><li>选用 SDR、大尺寸 JPEG 精细★。如需保留调整余量，同时记录高效率★ RAW。照片按组归档，保留文件名与 EXIF。</li><li>照片拍摄菜单 → 间隔拍摄 → 间隔时间 2 秒 → 间隔 × 拍摄张数/间隔设为 0090 × 1 或 0100 × 1。关闭曝光平滑和每次拍摄前对焦。</li><li>确认转动平稳再启动。出现停顿或手动变速时记下组号和时间，补拍空档，解算时按标记恢复实际转角。</li></ol>
 <div class="actions">${btn('https://onlinemanual.nikonimglib.com/z8/zh-cn-prc/psm_interval_timer_shooting_153.html','Z8 间隔拍摄手册','external-link')}${btn('#docs/hoyo-01-capture','拍摄质检清单','book-open')}${btn('docs/exposure.csv','灼凉逐组参数','download')}</div></div></div>`;
 const fields=params.map((_,i)=>$('#c'+i));let text='',rec;
 const fmt=n=>Number(n.toFixed(2)).toLocaleString('zh-CN',{maximumFractionDigits:2});
 const clock=n=>Math.floor(n/60)+'分'+Math.round(n%60)+'秒';
 function calc(){
  const [T,dt,n,f,r,d,w,pix,limit,t0,a0,i0,t1,a1,groups]=fields.map(e=>e.valueAsNumber);
  let err=fields.findIndex(e=>!Number.isFinite(e.valueAsNumber)||e.valueAsNumber<+e.min||e.valueAsNumber>+e.max||(+e.step===1&&!Number.isInteger(+e.value)));
  if(err!==-1||d<=r){
   $('#values').innerHTML=`<p>${err!==-1?'请检查「'+params[err][0]+'」的取值范围'+(+fields[err].step===1?'，请输入整数。':'。'):'机距需要大于旋转半径。'}</p>`;$('#copyPlan').disabled=$('#useSpeed').disabled=true;return
  }
  const rot=360/T,step=rot*dt,span=step*(n-1),duration=dt*(n-1),rate=2*Math.PI/T*r*pix*f/w/(d-r),b=rate/t1,iso=i0*(a1/a0)**2*(t1/t0),extra=span-360;
  rec=steps.find(v=>v>=rate/limit);
  const exact=Math.ceil(T/dt)+1,buffer=Math.ceil(T*375/360/dt)+1;
  const notes=dt>=T?'间隔不小于一圈，容易重复取到相同视角。':step>9?'相邻视角较疏，建议缩短间隔。':extra<0?'首末尚差 '+fmt(-extra)+'°，考虑增加张数。':'名义首尾重叠 '+fmt(extra)+'°，卡顿与变速要另查。';
  const lines=[['相邻角度',fmt(step)+'°'],['整组转角',fmt(span)+'°'],['首张到末张',clock(duration)],['覆盖一圈＋15°',buffer<=9999?buffer+' 张':'超过单次上限'],['总张数',fmt(n*groups)+' 张'],['组内计时合计',clock(duration*groups)],['预计运动拖影',b.toFixed(2)+' px'],['建议快门',rec?'1/'+rec+' 秒或更快':'需减速或调整机位'],['等效 ISO',fmt(Math.round(iso))]];
  text='每圈 '+T+' 秒，间隔 '+dt+' 秒，每组 '+n+' 张，共 '+groups+' 组。\\n焦距 '+f+' mm，半径 '+r+' mm，机距 '+d+' mm，F'+a1+'，1/'+t1+' 秒。\\n'+lines.map(x=>x.join('　')).join('\\n')+'\\n'+notes;
  $('#values').innerHTML=`<div class="speed"><b>${fmt(rot)}</b>° / 秒 <span>${(60/T).toFixed(3)} RPM</span></div><dl>${lines.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p>${notes}${b>limit?' 运动拖影超过目标值。':''}</p>`;
  $('#copyPlan').disabled=false;$('#useSpeed').disabled=!rec;
 }
 fields.forEach(n=>n.addEventListener('input',calc));function apply(arr){arr.forEach((v,i)=>fields[i].value=v);calc()}
 $('#z1').onclick=()=>apply([ ...setA.slice(0,14),10]);$('#z2').onclick=()=>apply([ ...setB.slice(0,14),8]);$('#hy').onclick=()=>{[640,10,5000].forEach((v,i)=>fields[i+9].value=v);calc();msg('已载入河妖的原曝光参数')};
 $('#copyPlan').onclick=()=>copy(text.replaceAll('\\n','\n'));$('#useSpeed').onclick=()=>{if(rec){fields[12].value=rec;calc()}};
 fields[14].value=10;calc();redraw()
}

