/* The site can live below a GitHub Pages subpath. Resolve links from this script. */
(() => {
  const script = document.currentScript;
  if (!script || document.getElementById('lt-mobile')) return;
  const site = new URL('./', script.src);
  const page = script.dataset.active || 'home';
  const mobile = matchMedia('(max-width:800px)');
  const host = document.createElement('div');
  host.id = 'lt-mobile';
  const shadow = host.attachShadow({mode:'open'});
  const icon = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  const items = [
    ['gallery','作品库','#gallery','M3 10 12 3l9 7v10H3z M9 20v-7h6v7'],
    ['zhuoliang','灼凉后壳','inspect/?model=zhuoliang&variant=back','M3 7 12 2l9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10','★ v1.7.9'],
    ['hoyo','河妖后壳','inspect/?model=hoyo&variant=v31','M3 7 12 2l9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10','★ v2.7.5'],
    ['compare','版本对比','compare/?model=zhuoliang&a=back&b=v16','M12 2v20 M8 5H5Q3 5 3 7v10q0 2 2 2h3 M16 5h3q2 0 2 2v10q0 2-2 2h-3'],
    ['gscompare','实拍高斯对比','gscompare/','M2 12Q12 -3 22 12Q12 27 2 12Z M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'],
    ['capture','拍摄助手','#capture','M3 7h4l2-3h6l2 3h4v13H3z M8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0'],
    ['designer','头壳设计台','designer/','M4 18C4 4 20 20 20 6 M2 16h4v4H2zM18 4h4v4h-4z'],
    ['workbench','打印工作台','#workbench','M6 8V3h12v5 M6 17H3V8h18v9h-3 M6 14h12v7H6z M17 11h1'],
    ['photos','实物相册','#photos','M3 4h18v16H3z M3 17l5-5 4 4 4-6 5 7 M8 8h.1'],
    ['docs','报告与提示词','#docs','M12 6C8 3 5 4 2 4v15q6-1 10 1 4-2 10-1V4c-3 0-6-1-10 2v14'],
    ['ai','给 AI 的资料','#ai','M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3Z M19 2v6 M16 5h6 M19 17v4 M17 19h4']
  ];
  const url = relative => new URL(relative,site).href;
  shadow.innerHTML = `
  <style>
   :host {all:initial;display:none}
   @media(max-width:800px){:host{display:block}}
   *,*::before,*::after{box-sizing:border-box}
   button,a{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;color:inherit;font:inherit}
   button{display:grid;place-items:center;flex:none;width:44px;height:44px;border:0;padding:0;border-radius:50%;background:transparent}
   svg{width:22px;height:22px;display:block;flex:none}
   #lt-menu{position:fixed;z-index:1000;top:calc(10px + env(safe-area-inset-top));left:calc(12px + env(safe-area-inset-left));color:#183831;background:#fffffcf7;box-shadow:0 1px 4px #20373513;border:1px solid #d9e2dd}
   #lt-menu[aria-expanded=true]{visibility:hidden}
   #lt-menu svg{width:24px;height:24px}
   dialog{position:fixed;inset:0 auto 0 0;max-height:none;max-width:none;width:min(88vw,355px);height:100%;height:100dvh;margin:0;border:0;padding:0 0 env(safe-area-inset-bottom) env(safe-area-inset-left);background:#fbfcf9;color:#162f2b;box-shadow:8px 0 50px #091d191e;overflow:hidden;font:500 17px/1.45 "PingFang SC","Microsoft YaHei UI","Microsoft YaHei",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
   dialog[open]{display:flex;flex-direction:column;animation:enter .2s cubic-bezier(.2,.7,.2,1)}
   dialog::backdrop{background:rgba(9,24,22,.4);animation:shade .18s ease-out}
   @keyframes enter{from{transform:translateX(-100%)}}
   @keyframes shade{from{background:rgba(9,24,22,0)}}
   header, a{display:flex;align-items:center}
   header{justify-content:space-between;flex:none;margin:0 15px 0 17px;padding:calc(14px + env(safe-area-inset-top)) 0 15px;border-bottom:1px solid #dde6e0}
   a{text-decoration:none}
   header a{gap:10px;font-weight:800;font-size:19px;letter-spacing:1.4px;line-height:1.2}
   header img{width:47px;height:46px}
   header small{display:block;font:700 9px/1.3 Arial,sans-serif;color:#5f796f;letter-spacing:1.7px;margin-top:5px}
   nav{overflow-y:auto;overscroll-behavior:contain;padding:12px 13px 18px;scrollbar-width:thin}
   nav a{padding:0 16px;min-height:clamp(46px,6.65dvh,56px);gap:18px;font-weight:600;border-radius:14px}
   nav a + a{margin-top:3px}
   a em{margin-left:auto;color:#5b756a;font:600 12px/1.3 system-ui,sans-serif}
   nav a[aria-current]{background:#e0efe5;color:#195941}
   nav a[aria-current]:not(:has(em))::after{content:"";margin-left:auto;width:7px;height:7px;background:#397357;border-radius:50%}
   hr{border:none;border-top:1px solid #dde6e0;margin:12px 14px}
   button:hover,nav a:hover,nav a:active{background:#edf2ee}
   :focus-visible{outline:3px solid #478970;outline-offset:1px}
   @media(max-height:540px){header{padding-block:6px}nav a{min-height:46px}}
   @media(prefers-reduced-motion:reduce){dialog[open],dialog::backdrop{animation:none}}
  </style>
  <button type="button" id="lt-menu" aria-label="打开导航" aria-haspopup="dialog" aria-controls="lt-drawer" aria-expanded="false">${icon('M4 6h16M4 12h16M4 18h16')}</button>
  <dialog id="lt-drawer" aria-label="站点导航">
    <header>
      <a href="${url('#gallery')}"><img src="${url('mark.svg')}" alt=""><span>长尾山雀<small>LONGTAIL TIT</small></span></a>
      <button type="button" aria-label="关闭导航" autofocus>${icon('M6 6l12 12M18 6 6 18')}</button>
    </header>
    <nav aria-label="功能入口">${items.map(([key,title,route,path,note]) =>
      (['capture','docs'].includes(key)?'<hr>':'')+
      '<a data-key="'+key+'" href="'+url(route)+'">'+icon(path)+title+(note?'<em>'+note+'</em>':'')+'</a>'
    ).join('')}</nav>
  </dialog>`;
  const openButton = shadow.querySelector('#lt-menu');
  const dialog = shadow.querySelector('dialog');
  const closeButton = dialog.querySelector('button');
  const list = dialog.querySelector('nav');
  const anchors = [...dialog.querySelectorAll('a')];
  const style = document.createElement('style');
  style.textContent = `
    html.lt-nav-open,body.lt-nav-open{overflow:hidden!important;overscroll-behavior:none}
    :is(html,body):is(.pure,[data-pure="true"]) #lt-mobile,body:has(.viewer.quiet) #lt-mobile{display:none!important}
    @media print{#lt-mobile{display:none!important}}
    @media screen and (max-width:800px){
      [data-lt-page=viewer] body>header{justify-content:center;min-height:64px}
      :is([data-lt-page=viewer],[data-lt-page=print],[data-lt-page=gscompare],[data-lt-page=report],[data-lt-page=prepare]) body>header{position:sticky;top:0;z-index:15;background:#fcfcf9}
      [data-lt-page=viewer] body>header :is(.back,.crumb,nav,b){display:none}
      [data-lt-page=viewer] body>header .brand{padding:0;margin:0;border:0}
      [data-lt-page=print] body>header{padding-left:calc(66px + env(safe-area-inset-left));min-height:64px}
      [data-lt-page=print] body>header :is(.brand,.slash,.project){display:none}
      [data-lt-page=print] body>header strong{display:block;white-space:nowrap}
      [data-lt-page=print] body>header #compare span{display:none}
      [data-lt-page=print] body>header :is(#compare,#guide){min-width:38px;min-height:38px}
      [data-lt-page=print] body>header #exportTop{min-height:38px}
      [data-lt-page=print] body>header{background:white}
      [data-lt-page=gscompare] .band{justify-content:center;min-height:64px}
      [data-lt-page=gscompare] .band :is(.trail,.back){display:none}
      [data-lt-page=prepare] body>header{padding-left:64px;min-height:64px}
      [data-lt-page=report] body>header .bar{min-height:64px;padding-left:56px;gap:6px}
      [data-lt-page=report] body>header .bar .tools a{display:none}
      [data-lt-page=report] body>header .brand svg{max-width:36px}
      [data-lt-page=angles] main>.home{margin-left:48px}
      [data-lt-page=reportGS] main>nav{padding-left:50px;gap:10px;font-size:14px}
      [data-lt-page=reportGS] main>nav{justify-content:flex-end}
      [data-lt-page=reportGS] main>nav a:first-child{display:none}
    }
    @media screen and (max-width:780px) and (min-height:531px){
      [data-lt-page=viewer] body:not(.pure) #stage{top:64px}
    }
    @media screen and (max-width:800px) and (min-height:641px){
      [data-lt-page=print] .stage{top:64px;height:max(41dvh,270px);min-height:270px}
      [data-lt-page=print] body main nav{top:calc(max(41dvh,270px) + 64px)}
      [data-lt-page=print] #controls{scroll-margin-top:calc(max(41dvh,270px) + 122px)}
    }
    @media screen and (max-width:380px){
      [data-lt-page=print] body>header strong{font-size:13px}
      [data-lt-page=report] body>header .brand svg{display:none}
    }`;
  document.head.append(style);
  document.body.append(host);
  document.documentElement.dataset.ltPage = page;
  const sync = () => {
    const hash = location.hash.slice(1).split(/[/?]/)[0];
    const isHoyo = /^hoyo/.test(new URLSearchParams(location.search).get('model')||'') || page==='print' || (page==='home' && (hash==='work'||location.hash.startsWith('#docs/hoyo')));
    const active = page==='home' ? (hash==='work'?'hoyo':hash||'gallery')
      : ['inspect','viewer'].includes(page) ? (isHoyo?'hoyo':'zhuoliang')
      : ['report','reportGS'].includes(page) ? 'docs'
      : ({angles:'capture',print:'workbench',prepare:'ai'}[page]||page);
    list.querySelector('[data-key=compare]').href = url(isHoyo?'compare/?model=hoyo&a=v30&b=v31':'compare/?model=zhuoliang&a=back&b=v16');
    for (const a of list.querySelectorAll('a')) {
      if (a.dataset.key===active) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
  };
  const restore = (focus=true) => {
    if (openButton.getAttribute('aria-expanded')!=='true') return;
    openButton.setAttribute('aria-expanded','false');
    document.body.classList.remove('lt-nav-open');
    document.documentElement.classList.remove('lt-nav-open');
    if (focus && mobile.matches) openButton.focus({preventScroll:true});
  };
  const close = (focus=true) => {
    if (!dialog.open) return;
    dialog.close();
    restore(focus);
  };
  openButton.onclick = () => {
    sync();
    dialog.showModal();
    openButton.setAttribute('aria-expanded','true');
    document.body.classList.add('lt-nav-open');
    document.documentElement.classList.add('lt-nav-open');
    closeButton.focus({preventScroll:true});
    list.scrollTop=0;
  };
  closeButton.onclick = () => close();
  dialog.onclose = () => {if (!dialog.open) restore()};
  dialog.oncancel = e => {e.preventDefault();close()};
  dialog.onclick = e => {
    if(e.target===dialog && e.clientX>dialog.getBoundingClientRect().right) close();
    else if(e.target.closest('a')) close(false);
  };
  document.addEventListener('keydown', e => {
    if(!dialog.open) return;
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();close()}
    else if(e.key==='Tab'){
      const first=anchors[0],last=anchors[anchors.length-1],x=shadow.activeElement;
      if(e.shiftKey && x===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey && x===last){e.preventDefault();first.focus()}
    }
  },true);
  let start;
  dialog.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  dialog.addEventListener('touchend',e=>{
    const end=e.changedTouches[0];
    if (start && end && start.clientX-end.clientX>72 && Math.abs(end.clientY-start.clientY)<42) close();
    start=null;
  },{passive:true});
  for (const event of ['hashchange','popstate','pagehide']) window.addEventListener(event,()=>{close(false);sync()});
  mobile.addEventListener('change',()=>{if(!mobile.matches) close(false)});
  sync();
})();
