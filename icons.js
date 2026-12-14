(function createIcons(source,layoutHidden){
 const ns='http://www.w3.org/2000/svg';
 const art=new DOMParser().parseFromString(source,'image/svg+xml');
 const symbols=new Map([...art.querySelectorAll('symbol')].map(n=>[n.id,n]));
 const control='button,a[href],[role=button]';
 const rail='[data-app-navigation-rail]';
 const sidebar='.app-shell-left-panel,[data-app-shell-left-panel-appearance],[data-sidebar-navigation-root],'+rail;
 const header='[data-app-shell-page-header],[data-app-shell-inline-page-header],[data-app-shell-header-slot],[data-app-shell-main-titlebar],[data-thread-floating-chat-actions],.shell-header-controls,[data-window-titlebar]';
 const transcript='[data-turn-key],[data-message-author-role],[data-conversation-bubble],[data-final-response]';
 const excluded=layoutHidden+',dialog,[role=dialog],[role=alertdialog],[aria-modal=true],[role=menu],[role=menuitem],pre,code,[contenteditable=true],.monaco-editor,.cm-editor,.xterm,[data-terminal],[data-diff-view],[data-diff],[class*="diff-view" i],[class*="code-editor" i],[data-mcp-app-scroll-host]:not(.thread-scroll-container)';
 const send=/^(发送|发送消息|send|send message)$/i;
 const stop=/^(停止|中止|停止生成|停止响应|停止回复|停止运行|stop|stop generating|stop response|interrupt)$/i;
 const attach=/^(添加附件|添加文件|添加文件等|添加文件及更多内容|添加文件和更多内容|添加照片和文件|add files and more|add attachments?|add files|add photos (?:and|&) files)$/i;
 const open=/^(打开侧栏|显示侧栏|展开侧栏|打开侧边栏|显示侧边栏|展开侧边栏|open sidebar|show sidebar)$/i;
 const close=/^(关闭侧栏|隐藏侧栏|收起侧栏|关闭侧边栏|隐藏侧边栏|收起侧边栏|close sidebar|hide sidebar)$/i;
 const toggle=/^(切换侧栏|切换侧边栏|toggle sidebar)$/i;
 const copy=/^(复制(?:消息|代码|回复|响应)?|copy(?: message| code| response)?)$/i;
 const compact='span[class*="CompactSource-"]';
 const leading='span[class*="LeadingSource-"]';
 const animatedSlot='span.relative.inline-flex.shrink-0[aria-hidden=true]';
 const contrast=matchMedia('(forced-colors: active)');
 const shown=new Map();
 let host,composer,sidebarHost,mode='sunroom';

 function name(el){
  // Do not dereference arbitrary aria-labelledby targets, transcripts or drafts.
  if(el.hasAttribute('aria-labelledby'))return '';
  return [el.getAttribute('aria-label'),el.title,el.getAttribute('data-tooltip')]
   .find(v=>typeof v==='string'&&v.trim())?.trim()||'';
 }
 function composerAction(el){
  if(el.tagName!=='BUTTON'||el.matches('[data-composer-voice-start],[data-dictation-button]')||
   el.closest(excluded)||el.closest('[data-dictation-view],[data-dictation-restoring],[data-dictation-recording-controls]'))return '';
  const label=name(el);
  return send.test(label)?'send':stop.test(label)?'stop':'';
 }
 const nav=[
  ['home',/^(首页|主页|主页面|home)$/i],
  ['library',/^(库|资料库|资源库|素材库|文件库|library)$/i],
  ['scheduled',/^(定时|计划|日程|日程安排|任务|tasks|已安排|已计划|计划任务|定时任务|自动化|scheduled|scheduled tasks|automations)$/i],
  ['filter',/^(筛选|筛选聊天|过滤|聊天侧栏选项|项目侧栏选项|聊天边栏选项|项目边栏选项|聊天侧边栏选项|项目侧边栏选项|筛选对话|聊天侧栏选项菜单|整理侧栏|filter( chats| threads)?|(chat|project) sidebar options|organize sidebar)$/i]
 ];
 const more=/^(更多|更多操作|更多选项|聊天选项|聊天操作|更多应用|更多功能|more( actions| options| apps)?|(chat|thread) (options|actions))$/i;
 const destinations=new Map(Object.entries({home:'home',space:'space',library:'library',scheduled:'scheduled',automations:'scheduled',skills:'plugins',customize:'plugins','pull-requests':'branches',orbit:'orbit',projects:'folder',activity:'activity'}));
 function railIcon(el){
  const dest=el.closest('[data-sidebar-destination]')?.getAttribute('data-sidebar-destination')||'';
  if(dest)return destinations.get(dest.replace(/^builtin:/,''))||'';
  // Only a fixed navigation label, never a conversation title.
  const sr=el.querySelector(':scope > span.sr-only');
  const n=name(el)||(sr?.childNodes.length===1&&sr.firstChild.nodeType===3?sr.firstChild.data.trim():'');
  if(more.test(n))return 'more';
  if(/^(插件|自定义|技能|plugins|customize|skills)$/i.test(n))return 'plugins';
  if(/^(资料空间|空间|space|spaces)$/i.test(n))return 'space';
  if(/^(拉取请求|代码审查|代码评审|pull requests|code review)$/i.test(n))return 'branches';
  return nav.find(([,re])=>re.test(n))?.[0]||'';
 }
 const project='[data-sidebar-project-mode],[data-sidebar-project-drop-zone="project-row"],[data-sidebar-project-expandable]';
 const row='.conversation,[data-thread-id],[data-conversation-id],[data-sidebar-chatgpt-conversation-key],[data-sidebar-archive-chatgpt-id]';
 function identity(el){
  if(!host?.isConnected||el.closest(excluded)||el.matches('[aria-busy=true],[data-custom-icon],[data-avatar]')||
   el.querySelector('img,picture,[data-avatar],[data-custom-icon],[data-brand-icon],svg image'))return '';
  const inRail=el.closest(rail);
  if(!inRail&&el.closest(sidebar)&&!sidebarHost?.contains(el))return '';
  if(inRail&&!el.closest(row))return railIcon(el);
  if(el.querySelector('svg use,svg[role=img]')&&!el.closest(header+',[data-turn-action-width],[data-final-response],[data-turn-response]'))return '';
  if(composer?.contains(el)){
   if(el.tagName!=='BUTTON'||el.getAttribute('aria-busy')==='true')return '';
   if(el.matches('[data-composer-navigation-target="add-context"]')||attach.test(name(el)))return 'attach';
   if(el.closest('[data-dictation-recording-controls],[data-dictation-restoring],[data-dictation-view]:not([data-dictation-view="idle"]):not([data-dictation-view="default"])'))return '';
   if(el.hasAttribute('data-dictation-button')){
    const state=el.dataset.dictationButton;
    if(el.querySelector('canvas')||state&&state!=='idle')return '';
    return state==='idle'||/^(听写|语音输入|开始听写|麦克风|dictate|start dictation|microphone)$/i.test(name(el))?'mic':'';
   }
   if(el.matches('[data-composer-voice-start]:not([data-composer-voice-start=false])')&&!el.querySelector('canvas'))return 'voice';
   const target=el.dataset.composerNavigationTarget;
   if(target==='permissions'&&el.matches('[data-state=warning],[data-state=danger],[aria-invalid=true]'))return '';
   if(['reasoning','permissions'].includes(target))return target;
   if(el.closest('[data-composer-model-picker],[data-composer-trailing-picker]')&&el.matches('[aria-haspopup],[aria-expanded]'))return 'select';
   return composerAction(el);
  }
  const inSidebar=el.closest(sidebar), inHeader=el.closest(header);
  if(inSidebar||inHeader||el.classList.contains('group/sidebar-trigger')){
   if(el.closest(row))return '';
   if(el.matches(project)){
    if(el.dataset.sidebarProjectMode==='chatgpt'||!el.hasAttribute('aria-expanded')||el.querySelector('[data-folder-landscape],[data-project-icon-custom],[data-emoji],svg[style*=color]'))return '';
    return el.ariaExpanded==='true'?'folder-open':'folder';
   }
   if(el.closest(project))return '';
   const destination=el.getAttribute('data-sidebar-destination')?.replace(/^builtin:/,'');
   if(inSidebar&&['new-chat','new-thread','search','settings'].includes(destination)){
    return destination==='new-thread'?'new-chat':destination;
   }
   const label=name(el)||el.getAttribute('aria-label')?.trim()||'';
   if(/^(文件夹侧边栏选项|连接侧边栏选项|聊天侧边栏选项|项目侧边栏选项|整理侧边栏|(folder|connection|project|chat) sidebar options)$/i.test(label))return 'filter';
   if(inSidebar){
    if(['home','library','scheduled','automations'].includes(destination))return destination==='automations'?'scheduled':destination;
    const known=nav.find(([,re])=>re.test(label));if(known)return known[0];
   }
   if(inHeader){
    if(/^(后退|返回|后退一步|go back|back|navigate back)$/i.test(label))return 'back';
    if(/^(前进|前进一步|go forward|forward|navigate forward)$/i.test(label))return 'forward';
    if(/^(显示\/隐藏导航面板|显示目录|目录|聊天导航|切换导航面板|打开导航面板|关闭导航面板|toggle navigation panel|table of contents|show table of contents)$/i.test(label))return 'outline';
    if(/^(显示\/隐藏侧边面板|显示\/隐藏“变更”面板|显示\/隐藏右侧边栏|切换侧边面板|toggle side panel)$/i.test(label))return 'panel';
    if(/^(复制当前聊天的工作目录|复制工作目录|工作目录|copy (current chat )?working directory)$/i.test(label))return 'folder';
    if(more.test(label))return 'more';
    if(/^(分享|共享|分享聊天|分享对话|共享聊天|share( chat| conversation| thread)?)$/i.test(label))return 'share';
    if(/^(打开文件夹|项目文件夹|在文件资源管理器中打开|在资源管理器中打开|open (project )?folder|open in (explorer|file manager)|project folder)$/i.test(label))return 'folder';
    if(/^(打开|关闭|显示|隐藏|切换)(右侧栏|右侧边栏|右侧面板|侧边面板|导航面板|更改面板|侧面板|面板)$|^(open|close|show|hide|toggle) (right sidebar|side panel|navigation panel|changes panel|right panel|panel)$/i.test(label))return 'panel';
   }
   // Expanded navigation rows can have only a visible label. Inspect a single
   // UI label next to the animated slot, never links to conversations or turns.
   if(!label&&inSidebar&&(!destination||/^(sidebar[-:])?(home|library|tasks|scheduled|inbox|search|new-chat)$/i.test(destination))&&!el.closest(transcript+',.conversation,[data-thread-id],[data-conversation-id]')&&
      el.querySelector(animatedSlot)){
    const labels=el.querySelectorAll('span.text-fade-truncate,span.sr-only');
    const item=labels[0];
    if(labels.length===1&&item.closest(control)===el&&item.childNodes.length===1&&item.firstChild.nodeType===3){
     const text=item.firstChild.data.trim();
     const known=nav.find(([,re])=>re.test(text));if(known)return known[0];
     if(/^(搜索|搜索聊天|搜索对话|search|search chats|search threads)$/i.test(text))return 'search';
     if(/^(新聊天|新建聊天|新对话|新建对话|new chat|new thread)$/i.test(text))return 'new-chat';
    }
   }
   if(open.test(label)||close.test(label)||toggle.test(label))return 'sidebar';
   if(/^(设置|打开设置|settings|open settings)$/i.test(label))return 'settings';
   if(/^(搜索|搜索聊天|搜索对话|查找聊天|search|search chats|search threads)$/i.test(label))return 'search';
   if(/^(新聊天|新建聊天|新对话|新建对话|发起新聊天|开始新聊天|new chat|new thread|start a new chat)$/i.test(label))return 'new-chat';
   return '';
  }
  if(host.contains(el)&&el.closest(transcript)){
   const label=name(el);
   if((label==='复制'||/^copy$/i.test(label))&&!el.closest('[data-turn-action-width],[data-turn-response],[data-final-response]'))return '';
   // Icon-only action buttons omit data-turn-action-width. Exclude rendered
   // Markdown and embedded surfaces even if they use the same words.
   if(el.closest('[data-turn-action-width],[data-thread-floating-chat-actions]')||
      (el.tagName==='BUTTON'&&!el.closest('.markdown,[data-user-message-bubble],[data-message-author-role=user],[data-mcp-app-id],[data-code-block]'))){
    if(more.test(label))return 'more';
    if(/^(不错的回复|好的回复|好的回答|回复很好|回答很好|好回复|好评|回答不错|回复不错|赞|点赞|好回答|有帮助|good response|thumbs up|like)$/i.test(label))return 'like';
    if(/^(较差的回复|不好的回复|不好的回答|回复不好|回答不好|差回复|差评|回答不佳|回复不佳|踩|点踩|不好回答|没有帮助|bad response|thumbs down|dislike)$/i.test(label))return 'dislike';
    if(/^(朗读|大声朗读|朗读回复|开始朗读|read aloud|listen)$/i.test(label)&&el.getAttribute('aria-pressed')!=='true')return 'listen';
   }
   if(copy.test(label))return 'copy';
  }
  return '';
 }
 function direction(el){
  const label=name(el);
  if(open.test(label))return true;
  if(close.test(label))return false;
  const expanded=el.getAttribute('aria-expanded');
  return expanded===null ? ![...document.querySelectorAll(sidebar)].some(visible) : expanded==='false';
 }
 function visible(el){
  return el.getClientRects().length>0&&!el.closest(excluded)&&el.checkVisibility({visibilityProperty:true});
 }
 function remove(el){
  const entry=shown.get(el);
  if(!entry)return;
  for(const {glyph,native} of entry.parts){
   glyph.remove();
   native.removeAttribute('data-sun-icon-original');
  }
  el.removeAttribute('data-sun-icon-control');
  shown.delete(el);
 }
 function slots(el,kind){
  const projectSlot=el.matches(project)?el.querySelector('[data-sidebar-project-drop-zone="project-icon"]'):null;
  const icons=[...(projectSlot||el).querySelectorAll('svg:not([data-sun-icon])')].filter(n=>
   !n.parentElement.closest('svg')&&n.closest(control)===el&&!n.closest('[data-loading-indicator]'));
  // Codex can render an animated layer over the same static search/new-chat slot.
  // Keep the wrapper's dimensions and accessibility. Paint just one quiet glyph.
  if(['search','new-chat','home','library','scheduled'].includes(kind)||el.closest(rail)){
   const slots=[...el.querySelectorAll(animatedSlot)].filter(n=>n.closest(control)===el);
   if(slots.length===1&&slots[0].getClientRects().length&&
      icons.every(n=>slots[0].contains(n)||n.closest('kbd,[aria-hidden=true].opacity-0,.absolute.end-0.top-0,[data-badge]')))return slots;
  }
  if(el.closest(rail)){
   const main=icons.filter(n=>!n.closest('.absolute.end-0.top-0,[data-badge],[role=status]')&&n.getClientRects().length&&n.checkVisibility({visibilityProperty:true,opacityProperty:true}));
   if(main.length===1&&!main[0].hasAttribute('tabindex'))return main;
  }
  if(icons.some(n=>n.hasAttribute('tabindex')||n.hasAttribute('id')))return [];
  if(icons.length===1&&icons[0].getClientRects().length)return icons;
  if(icons.length===2){
   const small=icons.find(n=>n.parentElement.matches(compact));
   const large=icons.find(n=>n.parentElement.matches(leading));
   if(small&&large&&small.parentElement.parentElement===large.parentElement.parentElement&&
    Number(!!small.getClientRects().length)+Number(!!large.getClientRects().length)===1)return [small,large];
  }
  if(icons.length>1&&['send','stop','attach','new-chat','search','mic','voice','like','dislike','listen','more','panel','share','outline','filter'].includes(kind)){
   const visibleIcons=icons.filter(svg=>svg.getClientRects().length&&svg.checkVisibility({visibilityProperty:true,opacityProperty:true}));
   if(visibleIcons.length===1)return visibleIcons;
  }
  return [];
 }
 // Measure all native slots before inserting SVGs. Interleaving reads and
 // writes forces repeated layout when a long thread mounts its action buttons.
 const pending=new Set();
 const nearby=new IntersectionObserver(entries=>{
  const ready=[];
  for(const entry of entries){
   if(!entry.isIntersecting||!pending.delete(entry.target))continue;
   nearby.unobserve(entry.target);
   ready.push(entry.target);
  }
  renderAll(ready,true);
 },{rootMargin:'240px 0px'});
 function renderAll(items,inView=false){
  const measured=[];
  for(const el of items){
   if(!el.isConnected)continue;
   if(!inView&&!shown.has(el)&&host?.contains(el)&&el.closest(transcript)&&!composer?.contains(el)){
    if(!pending.has(el)){pending.add(el);nearby.observe(el)}
    continue;
   }
   const kind=identity(el);
   const natives=kind&&symbols.has(kind)&&visible(el)?slots(el,kind):[];
   measured.push({el,kind,natives,opening:kind==='sidebar'&&direction(el)});
  }
  for(const item of measured)render(item);
 }
 function render({el,kind,natives,opening}){
  const current=shown.get(el);
  if(!natives.length){remove(el);return}
  // Cloned or restored app markup can contain copies of our SVG. Reuse only
  // nodes owned by this instance.
  for(const glyph of el.querySelectorAll('[data-sun-icon]')){
   if(glyph.closest(control)!==el||current?.parts.some(part=>part.glyph===glyph))continue;
   glyph.parentElement.removeAttribute('data-sun-icon-original');
   glyph.remove();
  }
  if(current?.kind!==kind||current.parts.length!==natives.length||
   natives.some((n,i)=>current.parts[i].native!==n||!n.contains(current.parts[i].glyph))){
   remove(el);
   const symbol=symbols.get(kind);
   const parts=natives.map(native=>{
    const glyph=document.createElementNS(ns,'svg');
    const bounds=native.viewBox?.baseVal;
    if(bounds?.width){
     for(const k of ['x','y','width','height'])glyph.setAttribute(k,bounds[k]);
     for(const k of ['width','height'])glyph.style.setProperty(k,bounds[k]+'px','important');
    }else{
     glyph.setAttribute('width','100%');glyph.setAttribute('height','100%');
    }
    glyph.setAttribute('viewBox',symbol.getAttribute('viewBox'));
    glyph.setAttribute('aria-hidden','true');glyph.setAttribute('focusable','false');
    glyph.setAttribute('data-sun-icon',kind);
    glyph.append(...[...symbol.children].map(n=>document.importNode(n,true)));
    native.append(glyph);
    native.setAttribute('data-sun-icon-original','');
    return {native,glyph};
   });
   el.setAttribute('data-sun-icon-control',kind);
   shown.set(el,{parts,kind});
  }
  if(kind==='sidebar'){
   for(const {glyph} of shown.get(el).parts)glyph.toggleAttribute('data-sun-icon-open',opening);
  }
  for(const {native} of shown.get(el).parts)native.setAttribute('data-sun-icon-original','');
 }
 function collect(node,items){
  if(!(node instanceof Element)||node.closest('[data-sun-icon]'))return;
  const owner=node.closest(control);
  if(owner)items.add(owner);
  for(const item of node.querySelectorAll(control))items.add(item);
 }
 const maskAttrs=['aria-hidden','data-aria-hidden','inert','data-inert-ed'];
 const masked=new WeakSet();
 const observer=new MutationObserver(records=>{
  const items=new Set(),checked=new Set();
  let removed=false;
  for(const r of records){
   const el=r.target;
   if(el.closest('[data-sun-icon]'))continue;
   // A temporary mask does not change any icon. Avoid scanning the whole
   // transcript on both edges of an overlay, even if it contains many turns.
   if(r.type==='attributes'&&maskAttrs.includes(r.attributeName)){
    if(checked.has(el))continue;
    checked.add(el);
    if(!el.matches(layoutHidden)&&el.matches('[aria-hidden=true][data-aria-hidden=true],[inert][data-inert-ed=true]')){
     masked.add(el);continue;
    }
    if(masked.delete(el)&&!el.matches(layoutHidden))continue;
   }
   // Our own SVG insertions have already been processed. Native replacements
   // and removals still need reconciliation.
   if(r.type==='childList'&&!r.removedNodes.length&&r.addedNodes.length&&
      [...r.addedNodes].every(n=>n instanceof Element&&n.hasAttribute('data-sun-icon')&&
       shown.get(el.closest(control))?.parts.some(part=>part.glyph===n)))continue;
   const owner=el.closest(control);
   if(owner)items.add(owner);
   if(r.type==='childList'){
    for(const node of r.addedNodes)collect(node,items);
    removed||=[...r.removedNodes].some(n=>n instanceof Element&&!n.hasAttribute('data-sun-icon'));
   }else if(!owner)collect(el,items);
  }
  if(removed){
   for(const el of shown.keys())if(!el.isConnected)remove(el);
   for(const el of pending)if(!el.isConnected){nearby.unobserve(el);pending.delete(el)}
  }
  renderAll(items);
 });
 function refresh(){
  observer.disconnect();nearby.disconnect();pending.clear();
  for(const el of shown.keys())remove(el);
  for(const node of document.querySelectorAll('[data-sun-icon],[data-sun-icon-original],[data-sun-icon-control]')){
   if(node.hasAttribute('data-sun-icon'))node.remove();
   else{
    node.removeAttribute('data-sun-icon-original');
    node.removeAttribute('data-sun-icon-control');
   }
  }
  if(mode!=='sunroom'||!host||contrast.matches)return;
  const items=new Set();
  collect(composer,items);
  for(const node of document.querySelectorAll(`${sidebar},${header},.group\\/sidebar-trigger`))collect(node,items);
  for(const node of host.querySelectorAll('[aria-label],[title],[data-tooltip]')){
   if(node.matches(control)&&node.closest(transcript))items.add(node);
  }
  renderAll(items);
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,
   attributeFilter:['aria-label','aria-labelledby','aria-expanded','aria-pressed','aria-busy',...maskAttrs,'title','data-tooltip','hidden','data-sidebar-destination',
    'data-sidebar-project-mode','data-sidebar-project-expandable','data-custom-icon','data-avatar','data-brand-icon','data-turn-action-width','data-dictation-button','data-composer-voice-start','data-composer-navigation-target','data-dictation-view','data-dictation-restoring','data-dictation-recording-controls']});
 }
 contrast.addEventListener('change',refresh);
 return {composerAction,
  kinds(){
   const kinds=new Set();
   for(const {kind,parts} of shown.values()){
    if(parts.some(({glyph})=>{
     if(!glyph.isConnected||!glyph.checkVisibility({opacityProperty:true,visibilityProperty:true}))return false;
     const r=glyph.getBoundingClientRect();
     return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&
      glyph.closest(control)?.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    }))kinds.add(kind);
   }
   return [...kinds].sort();
  },
  use(nextHost,nextComposer,nextSidebar){
   if(nextHost===host&&nextComposer===composer&&nextSidebar===sidebarHost)return;
   host=nextHost;composer=nextComposer;sidebarHost=nextSidebar;refresh();
  },
  setMode(next){if(next!==mode){mode=next;refresh()}},
  stop(){contrast.removeEventListener('change',refresh);host=null;refresh()}
 };
})
