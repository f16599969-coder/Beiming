const fs=require('node:fs')
const read=file=>fs.readFileSync(file,'utf8')
// One cover and instruction layout for local and network editions. The
// WebGL canvas stays dormant until the community page has all its assets.
module.exports=function page(web,source,mini='',lang='zh'){
 const guide=read('src/guide.html'),css=(read('src/interface.css')+'\n'+read('src/locale.css')).replace('__PREVIEW__',()=>mini?'url(data:image/jpeg;base64,'+mini+')':'none')
 const side=web?'<button id="wxview"><svg viewBox="0 0 26 26"><path d="M2 4.5h22v17H2zM2 18l6-6 4 3 5-8 7 11"/><circle cx="8.5" cy="9" r="1.5"/></svg>实机画卷</button>':'<button id="trial"><svg viewBox="0 0 26 26"><path d="M3 3l4 1 13 14-2 2L4 7zm11 18 7-7m-2 5 4 4M23 3l-4 1-5 5 3 3 5-5zM4 14l7 7m-4-2-4 4M9 13l-3 4 2 2 4-3"/></svg>凌霄剑会</button>'
 const expand=id=>'<button id="'+id+'" class="round screenToggle" type="button" title="全屏 (L)" aria-label="全屏" aria-keyshortcuts="L"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/></svg><span data-screen-label'+(id==='fullscreen'?' id="fullLabel"':'')+'>全屏</span><kbd>L</kbd></button>'
 const gateway=read('src/gateway.html')
   .replace('__SIDE__',side).replace('__PLAY__',web?'wxplay':'enter')
   .replace('__ART__',()=>'<img id="wxcover" alt="" draggable="false" fetchpriority="high" src="'+source+'">')
   .replace('__FULL__',web?expand('wxfull'):'')
   .replace('__BAR__',web?'<div id="wxbar" role="progressbar" aria-label="载入秘境" aria-valuemin="0" aria-valuemax="100" hidden><i></i></div><div id="wxinfo" class="note" role="status"></div>':'')
 const journal=read('src/folio.html').replace('__GUIDE__',guide).replace('__NETWORK__',web?'<p class="finePrint">微信加载中断时可点「继续载入」。若无法打开，请点右上角菜单，选择在 Safari 中打开。</p>':'')
 let html=read('src/index.html')
  .replace('__FONTS__',()=>read('assets/type/masthead.css')+(web?'':read('assets/type/ink.css')))
  .replace('__SKIN__',()=>css)
  .replace('__ENTRY__',()=>web?'<button hidden id="enter">入城</button><button hidden id="trial">凌霄剑会</button>':gateway)
  .replace('__GUIDE__',guide)
  .replace('__TOOL_FULL__',()=>expand('fullscreen'))
  .replace('__DISPLAY__',()=>read('src/fullscreen.js'))
  .replace('__JOURNAL__',()=>journal)
 if(web)html=html.replace('<script>__GAME__</script>',()=>read('wx-start.html').replace('__GATEWAY__',()=>gateway))
 if(lang==='en')html=require('./english.cjs')(html)
 if(web){
  const en=lang==='en',url=en?'./?v=starfall17b':'en.html?v=starfall17b'
  const switcher='<span></span><a class="language" href="'+url+'" hreflang="'+(en?'zh-CN':'en')+'" lang="'+(en?'zh-CN':'en')+'"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19"/></svg>'+(en?'中文':'English')+'</a>'
  html=html.replace('</nav>',()=>switcher+'</nav>')
   .replace('</head>','<link rel="alternate" hreflang="zh-CN" href="./"><link rel="alternate" hreflang="en" href="en.html"></head>')
 }
 return html
}

