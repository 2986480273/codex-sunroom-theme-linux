(async function sunroom(css,png,createFonts,createIcons,options,createWhisper,createCompanion,createCharacter,createEnvironment,paintScene,paintWings,createMiniPet,createContextMeter) {
 'use strict';
 if(window.top!==window || !document.head)return 'pending';
 if(globalThis.sunroom)return 'ready';
 const root=document.documentElement;
 const style=document.createElement('style');style.id='sky-room-css';style.textContent=css;
 document.head.append(style);
 if(!style.sheet){style.remove();return 'style-unavailable'}
 let original=null;
 try{if(png)original=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}))}catch{}
 let art=original,sceneChoice=options.defaults.scene||'auto',linked=false,rendered='',transition=null;
 const anchoredArt=options.anchoredArt!==false;
 if(!original||!anchoredArt){createCharacter=createEnvironment=paintScene=paintWings=null}
 const drawArt=(brush,image,width=1122,height=1402)=>{
  if(anchoredArt){brush.drawImage(image,0,0,width,height);return}
  const s=Math.min(width/image.width,height/image.height),w=s*image.width,h=s*image.height;
  brush.clearRect(0,0,width,height);brush.drawImage(image,(width-w)/2,(height-h)/2,w,h);
 };
 const layer=document.createElement('div');layer.className='sun-layer';
 const stage=document.createElement('div');stage.setAttribute('aria-hidden','true');stage.setAttribute('data-sun-decor','');
 const pic=document.createElement('canvas'),fx=document.createElement('canvas'),signal=document.createElement('canvas');
 const atmosphere=document.createElement('div'),light=document.createElement('div');
 pic.width=fx.width=signal.width=1122;pic.height=fx.height=signal.height=1402;light.className='sun-light';
 pic.setAttribute('data-sun-scenery','');atmosphere.className='sun-atmosphere';
 signal.setAttribute('data-sun-signal','');const edges=document.createElement('canvas');
 edges.setAttribute('data-sun-wings','');edges.style.cssText='inset:0;width:100%;height:100%;mask-image:none;display:none';
 layer.append(edges,pic);atmosphere.append(layer,light,fx);stage.append(atmosphere,signal);
 const ctx=pic.getContext('2d'),g=fx.getContext('2d'),status=signal.getContext('2d');
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),contrast=matchMedia('(forced-colors: active)');
 // A portal can mask a painted page from assistive technology. Only its paired
 // markers are layout-neutral. Keep native hidden/inert pages out of selection.
 const layoutHidden='[hidden],[data-app-shell-active-page=false],[aria-hidden=true]:not([data-aria-hidden=true]),[inert]:not([data-inert-ed=true])';
 const unavailable='[hidden],[data-app-shell-active-page=false],[aria-hidden=true],[inert]';
 const icons=createIcons(options.icons,layoutHidden);
 // Artwork coordinates. Keep the ring and its farewell sparkles beside the viewer-right horn.
 const ring={x:804,y:94};
 const editorSelector='[contenteditable="true"],[contenteditable="plaintext-only"],textarea';
 const protectedArea='[role=dialog],dialog,[role=alertdialog],[aria-modal=true],[role=menu],[role=alert],.monaco-editor,.cm-editor,.xterm,[data-terminal],[data-diff-view],[data-diff],[class*="diff-view" i],[class*="code-editor" i],[data-mcp-app-scroll-host]:not(.thread-scroll-container),[data-app-shell-trailing-sidebar]';
 let main,compose,editor,shellPage=false,busy=false,dark=false,moving=false;
 let actor=null,characterMotion=options.defaults.characterMotion;
 try{actor=createCharacter?.(ctx,art,original)}catch{/* Keep the original illustration and signals if local sampling is unavailable. */}
 let wind=null,environmentMotion=options.defaults.environmentMotion,windStrength=options.defaults.windStrength;
 let elapsed=0,previous=null,lastWind=-Infinity,lastFabric=-Infinity,dustMargin=0,wasStill=false,wasSignal=false;
 try{wind=createEnvironment?.(ctx,g,art)}catch{/* Retain the still background and character. */}
 function suspendClock(){previous=null;dirty=true}

 let customOpacity=options.defaults.backgroundOpacity;
 let backgroundLevel=options.defaults.backgroundLevel,inputFeedback=options.defaults.inputFeedback;
 let composing=false,glow,glowTimer,lastGlow=-Infinity;
 let marks=new Map(),next=new Map(),frame=0,lastFrame=0,dirty=true,clock='';
 function mark(n,k,v=''){
  if(!n)return;
  let keys=next.get(n);if(!keys)next.set(n,keys=new Set());keys.add(k);
  if(n.getAttribute(k)!==v)n.setAttribute(k,v);
 }
 function finish(){
  for(const [node,keys] of marks)for(const key of keys)if(!next.get(node)?.has(key))node.removeAttribute(key);
  marks=next;next=new Map();
 }
 function clearGlow(){clearTimeout(glowTimer);glow?.remove();glow=null}
 const companion=createCompanion(actor);
 let interaction=options.defaults.interaction,followPointer=options.defaults.followPointer;
 let valid=false,focused=document.hasFocus(),greeted=false,engaged=false,watching=null;
 let selected=null,stopControl=null,stale=null,view=null,ready=options.sample;
 const surface='[class*="ComposerLayoutRoot"],[data-composer-surface-variant],.composer-surface-chrome';
 const sidebarRoots='.app-shell-left-panel,[data-app-shell-left-panel-appearance],[data-sidebar-navigation-root]';
 function visibleSidebarNode(node){
  return !node.closest(layoutHidden+',main,[role=main],'+protectedArea)&&node.checkVisibility({visibilityProperty:true})&&inView(node);
 }
 const shellWorkspace='[data-app-shell-workspace]';
 const shellContent='[data-app-shell-main-surface],[data-settings-panel],[data-codex-history-swipe-page],main,[role=main]';
 const current='.app-shell-left-panel [aria-current=page],[data-app-shell-left-panel-appearance] [aria-current=page]';
 const blocked=protectedArea+','+layoutHidden+',.app-shell-left-panel,[data-app-shell-left-panel-appearance],[data-turn-key],[data-message-author-role],[data-final-response]';
 // Codex also marks its own transcript as an MCP scroll host.
 const threadScroll='.thread-scroll-container[data-mcp-app-scroll-host]';
 function shown(n){
  return !!n?.getClientRects().length&&!n.closest(blocked)&&n.checkVisibility({visibilityProperty:true,opacityProperty:true});
 }
 function inView(n){
  const r=n.getBoundingClientRect();
  return r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;
 }
 // The appearance can stay mounted without granting input or whisper access.
 const editorAvailable=()=>valid&&editor?.isConnected&&!editor.closest(unavailable);
 const responsive=()=>valid&&ready&&focused&&!document.hidden&&interaction&&characterMotion&&!!actor&&!motion.matches&&backgroundLevel!=='off';
 function greet(){
  if(!editorAvailable()||!focused||document.hidden||!ready)return false;
  if(!greeted&&!engaged&&!busy&&responsive())companion.greet(elapsed);
  if(!greeted&&miniOn&&!busy)pet.greet();
  greeted=true;return true;
 }
 function activity(){if(responsive()){engaged=true;companion.wake(elapsed)}}
 function point(e){
  // Text overlays the face. Only use the pointer position, never the message.
  if(!responsive()||e.pointerType!=='mouse'||e.target.closest(protectedArea)||compose?.contains(e.target)){companion.leave();return}
  const r=pic.getBoundingClientRect();
  if(!r.width||!r.height)return;
  companion.pointer(elapsed,((e.clientX-r.left)*1122/r.width-610)/405,((e.clientY-r.top)*1402/r.height-475)/370);
 }
 function leave(){companion.leave()}
 function watch(host){
  if(host===watching)return;
  watching?.removeEventListener('pointermove',point,true);
  watching?.removeEventListener('pointerleave',leave);
  leave();watching=host;
  host?.addEventListener('pointermove',point,{passive:true,capture:true});
  host?.addEventListener('pointerleave',leave,{passive:true});
 }
 function bind(host){
  for(const name of ['scroll','pointerdown','focusin']){
   main?.removeEventListener(name,activity,true);
   host?.addEventListener(name,activity,{capture:true,passive:true});
  }
 }
 const whispers=createWhisper(()=>({main,pic,valid:editorAvailable(),focused,busy,dark,forced:contrast.matches,study:options.sample&&options.study,
  level:original&&anchoredArt?backgroundLevel:"off",scene:anchoredArt&&art===original?"day":rendered,companion,ring,still:motion.matches||!characterMotion||!interaction,font:fonts.lily,entry:fonts.whisperEntry,anchor:fonts.anchor,
  blink:()=>actor?.cloudBlink(elapsed)}));
 function clearState(keepWhisper=false){
  if(!keepWhisper)whispers.clear();
  companion.reset(elapsed);composing=false;clearGlow();lastGlow=-Infinity;dirty=true;
  if(wasSignal&&!document.hidden){status.clearRect(728,18,152,152);wasSignal=false}
 }
 function sense(ime){
  if(!responsive()||!editor?.isConnected)return;
  engaged=true;
  if(!busy)companion.input(elapsed,ime);
 }
 function startComposition(){if(!whispers.retained())whispers.clear();composing=true;sense(true)}
 function endComposition(){composing=false;sense(false)}
 function input(event){
  if(!whispers.retained())whispers.clear();
  if(composing||event.isComposing){sense(true);return}
  sense(false);
  const now=performance.now();
  if(!main||!valid||!focused||!inputFeedback||busy||motion.matches||now-lastGlow<170)return;
  clearGlow();lastGlow=now;
  glow=document.createElement('span');glow.setAttribute('data-sun-input-glow','');glow.setAttribute('aria-hidden','true');
  compose.append(glow);
  glowTimer=setTimeout(clearGlow,470);
 }
 const mini=document.createElement('div');
 mini.setAttribute('aria-hidden','true');mini.inert=true;mini.dataset.sunMiniGirl='';
 const pet=createMiniPet(mini,options,motion);
 const meter=createContextMeter();
 let refreshChatView=()=>{},contextLayout=false,contextOn=false;
 let miniOn=options.defaults.miniDragon,miniMode=options.defaults.miniDragonPosition;
 let miniPercent=options.defaults.miniDragonPercent,pointerX=null,miniFrame=0;
 function caretX(){
  const selection=document.getSelection();
  if(!editor)return null;
  if(editor.matches('textarea')){
   if(!editor.createValueRange)return null;
   const offset=editor.selectionDirection==='backward'?editor.selectionStart:editor.selectionEnd;
   return editor.createValueRange(offset,offset).getClientRects()[0]?.left;
  }
  if(!selection?.rangeCount||!editor.contains(selection.focusNode))return null;
  const range=document.createRange();
  range.setStart(selection.focusNode,selection.focusOffset);range.collapse(true);
  return range.getClientRects()[0]?.left??editor.getBoundingClientRect().left;
 }
 function positionMini(){
  miniFrame=0;
  if(!miniOn||!valid||!compose?.isConnected||document.hidden||contrast.matches||fonts.isEditing()){pet.mount(false);mini.remove();return}
  // Keep the current pose and timers while a modal covers the pet.
  mini.style.visibility=document.querySelector('dialog[open],[aria-modal=true]')?'hidden':'';
  const rect=compose.getBoundingClientRect(),width=rect.width<400?42:52;
  if(rect.width<100||rect.top<42||rect.top>innerHeight||rect.right<=0||rect.left>=innerWidth){pet.mount(false);mini.remove();return}
  if(!mini.isConnected)document.body.append(mini);
  const start=rect.left+3,end=rect.right-width-3;
  let left=start+(end-start)*miniPercent/100;
  if(miniMode==='follow'){
   const x=pointerX??caretX()??(rect.left+rect.width/2);
   left=Math.max(start,Math.min(end,x-width/2));
  }
  mini.style.width=width+'px';mini.style.left=Math.round(left)+'px';mini.style.top=Math.round(rect.top+5)+'px';
  mini.style.setProperty('--pet-width',width+'px');
  pet.setRoom(left-start>end-left?start-left:end-left);
  pet.mount(true);
 }
 function queueMini(){if(!document.hidden&&(miniOn||mini.isConnected)&&!miniFrame)miniFrame=requestAnimationFrame(positionMini)}
 const miniEvents=new AbortController(),miniListen={capture:true,passive:true,signal:miniEvents.signal};
 function trackPointer(e){
  pet.activity(false);
  if(miniOn&&miniMode==='follow'&&!pet.sleeping()&&compose?.contains(e.target)){pointerX=e.clientX;queueMini()}
 }
 function trackCaret(){
  if(!miniOn||miniMode!=='follow'||!editor?.contains(document.activeElement))return;
  pointerX=null;queueMini()
 }
 document.addEventListener('pointermove',trackPointer,miniListen);
 document.addEventListener('selectionchange',trackCaret,miniListen);
 document.addEventListener('input',trackCaret,miniListen);
 for(const type of ['input','compositionstart','wheel','pointerdown','keydown','click']){
  document.addEventListener(type,e=>{
   const typing=editor?.contains(e.target);
   if(type!=='click')pet.activity(typing&&(type==='input'||type==='compositionstart'||type==='keydown'));
   if(!valid||!miniOn)return;
   const button=e.target.closest?.('button');
   if(type==='click'&&button&&compose.contains(button)&&button.closest('[data-composer-trailing-controls]')){
    const action=icons.composerAction(button);
    if(action==='send')pet.send();
    if(action==='stop')pet.stopTurn();
   }else if(type==='keydown'&&typing&&!e.isComposing&&!composing&&e.keyCode!==229){
    if(e.key==='Enter'&&!e.shiftKey&&!e.repeat)pet.send();
    if(e.key==='Escape'&&busy)pet.stopTurn();
   }
  },miniListen);
 }
 document.addEventListener('scroll',queueMini,miniListen);
 window.addEventListener('resize',queueMini,miniListen);
 function useEditor(next){
  if(next===editor)return;
  editor?.removeEventListener('input',input);
  editor?.removeEventListener('compositionstart',startComposition);
  editor?.removeEventListener('compositionend',endComposition);
  clearGlow();composing=false;editor=next;pointerX=null;queueMini();
  editor?.addEventListener('input',input,{passive:true});
  editor?.addEventListener('compositionstart',startComposition,{passive:true});
  editor?.addEventListener('compositionend',endComposition,{passive:true});
 }
 let edgeKey='';
 function expand(){
  const w=stage.clientWidth,h=stage.clientHeight,s=Math.min(w/870,h/1030),left=(w-1122*s)*.56;
  const d=Math.min(2,devicePixelRatio,Math.sqrt(6000000/(w*h||1)));
  const key=[w,h,d,rendered,backgroundLevel==='off'].join('/');
  if(edgeKey===key)return;
  edgeKey=key;
  let blend=art&&paintWings&&s&&backgroundLevel!=='off'?Math.min(1,Math.max(0,left/(50*s))):0;
  if(blend){
   try{
    edges.style.display='block';edges.width=Math.round(w*d);edges.height=Math.round(h*d);
    // The original daytime bitmap has no canvas context. Only sample its two static edges.
    paintWings(edges,art===original?pic:art,s,left,Math.min(0,72-(ring.y+34)*s),art===original?'day':rendered);
    edges.style.opacity=blend;
   }catch{blend=0}
  }
  if(!blend){edges.style.display='none';edges.width=edges.height=0}
  for(const el of [pic,fx])el.style.maskImage=blend?'linear-gradient(90deg,transparent,#000 '+(10-8.1*blend)+'%,#000 '+(93+5.1*blend)+'%,transparent)':'';
 }
 let layoutKey='';
 const size=new ResizeObserver(layout);
 function layout(){
  const backing=stage.parentElement;
  if(!main||!backing)return;
  if(backing!==main){
   const r=backing.getBoundingClientRect(),pane=main.getBoundingClientRect(),zoom=r.width/backing.clientWidth;
   if(!Number.isFinite(zoom)||zoom<=0)return;
   const frame=backing.hasAttribute('data-app-shell-surface-backing')&&backing.closest('[data-app-shell-frame][data-app-shell-application-menu-bar=true]');
   const rail=frame&&frame.querySelector('[data-app-navigation-rail]');
   const top=rail&&rail.checkVisibility({visibilityProperty:true})?Math.max(0,rail.getBoundingClientRect().top-r.top):0;
   const inset=[top,Math.max(0,r.right-pane.right),Math.max(0,r.bottom-pane.bottom),Math.max(0,pane.left-r.left)]
    .map(offset=>offset/zoom+'px').join(' ');
   if(stage.style.getPropertyValue('--sun-wallpaper-inset')!==inset)stage.style.setProperty('--sun-wallpaper-inset',inset);
  }
  const w=stage.clientWidth,h=stage.clientHeight;
  const key=w+'/'+h;
  if(!w||!h||layoutKey===key)return;
  layoutKey=key;endFade();
  const scale=Math.min(w/870,h/1030),left=(w-1122*scale)*.56;
  // Leave the first message row clear while keeping the illustration and signal aligned.
  const top=Math.min(0,72-(ring.y+34)*scale);
  for(const c of [pic,fx,signal])Object.assign(c.style,{width:1122*scale+'px',height:1402*scale+'px',left:left+'px',top:top+'px'});
  if(clock)expand();dirty=true;whispers.refresh();wakeDraw();
 }
 function phase(choice=sceneChoice){
  if(choice!=='auto')return choice;
  const h=new Date().getHours();return h<6||h>=20?'night':h<9?'dawn':h<17?'day':'sunset';
 }
 function source(key){
  if(!original||!paintScene||key==='day')return original;
  const c=document.createElement('canvas');c.width=1122;c.height=1402;
  try{c.eyeLight=paintScene(c,original,key);return c}catch{c.width=c.height=0;return original}
 }
 function release(c){if(c&&c!==original)c.width=c.height=0}
 function backgroundPercent(level,custom){
  if(level==='custom')return custom;
  return {off:0,soft:dark?25:22,standard:dark?38:35,strong:53}[level];
 }
 function previewScene(c,choice){
  const key=phase(choice),image=key===rendered?art:source(key);
  c.width=336;c.height=420;
  const brush=c.getContext('2d');brush.imageSmoothingQuality='high';
  if(image)drawArt(brush,image,c.width,c.height);
  if(image!==art)release(image);
  return !image?'off':image===original?'day':key;
 }
 function endFade(){
  if(!transition)return;
  const {snapshot,fade}=transition;transition=null;
  fade.onfinish=null;fade.cancel();snapshot.remove();release(snapshot);
 }
 function changeScene(key){
  if(key===rendered)return;
  endFade();
  const nextArt=source(key);
  if(rendered&&clock&&nextArt!==art&&!motion.matches&&!document.hidden&&backgroundLevel!=='off'){
   const snapshot=document.createElement('canvas');
   snapshot.width=1122;snapshot.height=1402;snapshot.style.cssText=pic.style.cssText;
   snapshot.getContext('2d').drawImage(pic,0,0);layer.append(snapshot);
   const fade=snapshot.animate([{opacity:1},{opacity:0}],{duration:620,easing:'ease-in-out'});
   transition={snapshot,fade};fade.onfinish=endFade;
  }
  rendered=key;
  if(nextArt===art)return;
  const old=art;art=nextArt;
  actor=wind=null;g.clearRect(0,0,1122,1402);
  try{actor=createCharacter?.(ctx,art,original)}catch{}
  try{wind=createEnvironment?.(ctx,g,art)}catch{}
  release(old);drawArt(ctx,art);dirty=true;moving=false;
 }
 function sync(){
  if(document.hidden)return;
  queueMini();
  // Only the unambiguous visible composer can own a signal. Nested layout wrappers count once.
  const boxes=contrast.matches?[]:[...document.querySelectorAll(surface)].filter(el=>
   el.clientWidth>100&&shown(el)&&inView(el)&&el.querySelector(editorSelector)&&el.closest('main,[role=main],[data-app-shell-main-content-layout]'));
  const candidates=boxes.filter(el=>!boxes.some(inner=>inner!==el&&el.contains(inner)));
  let box=candidates.length===1?candidates[0]:null;
  let host=box?.closest('main,[role=main]')||box?.closest('[data-app-shell-main-content-layout]');
  if(host&&(!shown(host)||host.clientHeight<280))host=null;
  // Keep the artwork mounted while the native composer is being replaced.
  const thread=contrast.matches?null:[...document.querySelectorAll(threadScroll)].find(n=>shown(n)&&inView(n));
  if(!box&&thread){
   const pane=thread.closest('main,[role=main]')||thread.closest('[data-app-shell-main-content-layout]');
   if(pane&&shown(pane)&&pane.clientHeight>=280)host=pane;
  }
  let workspace=host?.closest(shellWorkspace);
  const page=!host&&!contrast.matches;
  if(page){
   workspace=[...document.querySelectorAll('[data-app-shell-frame] '+shellWorkspace)].find(el=>shown(el)&&inView(el));
   if(workspace)host=[...workspace.querySelectorAll(shellContent)].find(el=>shown(el)&&inView(el))||workspace;
  }
  const editors=host&&box?[...box.querySelectorAll(editorSelector)].filter(shown):[];
  const activeEditor=editors.length===1?editors[0]:null;
  const selection=document.querySelector(current);
  const changedPage=selected!==selection;
  if(box!==compose)stale=null;
  else if(changedPage&&stopControl)stale=stopControl;
  const unique=candidates.length===1&&!!activeEditor&&inView(activeEditor)&&
    !activeEditor.matches('[role=searchbox],[type=search]')&&!activeEditor.closest('[role=search],search');
  // Only attach composer styling and actions to the same surface we accepted for input.
  if(!unique)box=null;
  const sides=host?[...document.querySelectorAll(sidebarRoots)].filter(visibleSidebarNode):[];
  const outerSides=sides.filter(side=>!sides.some(other=>other!==side&&other.contains(side)));
  const side=outerSides.length===1?outerSides[0]:null;
  const sideHints=host&&!side?[...document.querySelectorAll('[data-sidebar-destination],[data-app-action-sidebar-thread-id]')]
   .filter(n=>!n.closest('[data-app-navigation-rail]')&&visibleSidebarNode(n)):[];
  const sideMismatch=outerSides.length>1||sideHints.length>0;
  if(sideMismatch){
   for(const node of outerSides)mark(node,'data-sun-native-region');
   for(const hint of sideHints)mark(hint.closest('aside,[role=navigation],nav')||hint,'data-sun-native-region');
  }
  const inputHints=surface+',[data-composer-body],[data-thread-composer-backdrop],'+editorSelector;
  const uncertainInputs=!unique&&thread&&host?.contains(thread)?[...host.querySelectorAll(inputHints)]
   .filter(n=>shown(n)&&inView(n)&&!n.closest('search,[role=search]')&&!n.matches('[type=search],[role=searchbox]')):[];
  const composerMismatch=!unique&&(candidates.length>0||uncertainInputs.length>0);
  if(composerMismatch){
   for(const node of [...candidates,...uncertainInputs])mark(node,'data-sun-native-region');
  }
  if(side)mark(side,'data-sun-sidebar');
  if(host&&sideMismatch)mark(root,'data-sun-native-sidebar');
  fonts?.compatibility(composerMismatch,sideMismatch);
  const layoutChanged=changedPage||host!==main||box!==compose||activeEditor!==editor||valid!==unique;
  if(layoutChanged)clearState();
  const canMeasure=!!(host&&unique&&!sideMismatch&&contextOn&&ready&&!box.closest(editorSelector));
  const contextChanged=canMeasure!==contextLayout;
  contextLayout=canMeasure;
  if(contextChanged&&!contextLayout)meter.clear();
  selected=selection;compose=box;valid=unique;
  shellPage=page;
  useEditor(valid?activeEditor:null);
  watch(responsive()&&followPointer?host:null);
  // Share the backing with the titlebar and align its top with the navigation rail.
  const backing=workspace?.querySelector(':scope > [data-app-shell-surface-backing]');
  const split=host?.closest('[data-app-shell-workspace-layout=split]');
  // The new-chat scroller starts below the titlebar. Paint inside its owning
  // main surface, clipped to this column even when the right panel is open.
  const homeSurface=split&&host.matches('[class~="[container-name:home-main-content]"]')
   ?split.closest('[data-app-shell-main-surface]'):null;
  const shared=homeSurface||(backing&&!split?backing:null);
  const toolbar=shared&&workspace&&
   [...workspace.querySelectorAll('[data-app-shell-main-titlebar]')].find(el=>shown(el)&&inView(el));
  const stageHost=shared||host;
  if(host!==main||stageHost!==stage.parentElement){
   bind(host);size.disconnect();stage.remove();main=host;suspendClock();
   layoutKey='';
   stage.style.removeProperty('--sun-wallpaper-inset');
   if(stageHost){
    stageHost.prepend(stage);size.observe(host);
    if(shared)size.observe(shared)
   }
  }
  icons.use(host,box,side);
  if(!host){busy=false;stopControl=null;finish();return}
  const nextDark=root.matches('[data-theme=dark],.dark,[data-color-mode=dark]')||getComputedStyle(root).colorScheme==='dark';
  if(dark!==nextDark){dark=nextDark;dirty=true}
  layer.style.setProperty('--sun-art',String(backgroundPercent(backgroundLevel,customOpacity)/100));
  mark(root,'data-sun-active');if(dark)mark(root,'data-sun-dark');
  changeScene(phase());
  if(clock)expand();
  const scene=anchoredArt&&art===original?'day':rendered;
  mark(host,'data-sun-room',scene);mark(root,'data-sun-scene',scene);
  if(linked)mark(host,'data-sun-palette');
  mark(host,'data-sun-background',backgroundLevel);
  if(page){
   mark(stage,'data-sun-page-decor');
   // Clear page-sized surfaces and keep cards, controls and overlays on their native surfaces.
   for(const pane of host.querySelectorAll('[class~="bg-surface"],[class~="electron:bg-surface"],[data-settings-panel]')){
    if(pane.clientWidth>=host.clientWidth*.8&&pane.clientHeight>=host.clientHeight*.65&&shown(pane))mark(pane,'data-sun-clear');
   }
  }
  if(shared){
   mark(stage,'data-sun-wallpaper');
   mark(stage,'data-sun-background',backgroundLevel);
   mark(toolbar,'data-sun-wallpaper-toolbar');
   for(let pane=host;pane&&pane!==(homeSurface||workspace);pane=pane.parentElement)mark(pane,'data-sun-wallpaper-path');
  }
  if(host.hasAttribute('data-sun-pos')||getComputedStyle(host).position==='static')mark(host,'data-sun-pos');
  mark(box,'data-sun-composer');
  mark(box?.closest('[data-thread-scroll-footer]'),'data-sun-composer-footer');
  if(box&&(inputFeedback||contextLayout)&&(box.hasAttribute('data-sun-composer-pos')||getComputedStyle(box).position==='static'))mark(box,'data-sun-composer-pos');
  const clean=node=>{for(let p=node?.parentElement;p&&p!==host&&host.contains(p);p=p.parentElement){
    if(!p.closest(protectedArea)&&p.clientWidth>=host.clientWidth*.65&&p.clientHeight>=host.clientHeight*.5)mark(p,'data-sun-clear')
  }};
  clean(box); clean(host.querySelector('[data-message-author-role], [data-turn], .markdown'));
  if(thread&&host.contains(thread)){
   mark(thread,'data-sun-clear');
   clean(thread);
  }
  // Only use the boundary of the reading column. No text or message contents.
  const column=host.querySelector('article,[data-message-author-role],[data-markdown-text-style="assistant-message"]');
  const bounds=pic.getBoundingClientRect();
  dustMargin=column&&bounds.width?Math.min(125,Math.max(0,(column.getBoundingClientRect().left-bounds.left-18)*1122/bounds.width)):0;
  const stops=[],sends=[];
  for(const b of box?.querySelectorAll('button')??[]){
   if(!shown(b)||!inView(b)||b.closest(editorSelector)||!box.contains(b.closest('[data-composer-trailing-controls]')))continue;
   const action=icons.composerAction(b);
   if(action==='send'){sends.push(b);mark(b,'data-sun-send')}
   if(action==='stop'){stops.push(b);mark(b,'data-sun-stop')}
  }
  stopControl=stops.length===1?stops[0]:null;
  if(stale&&(!stale.isConnected||icons.composerAction(stale)!=='stop'))stale=null;
  const active=!!(valid&&stopControl&&stopControl!==stale&&!sends.length&&
   !stopControl.matches(':disabled,[aria-disabled=true],[aria-busy=true]'));
  if(active){mark(box,'data-sun-composer-busy');clearGlow();engaged=true}
  if(active&&!busy&&!whispers.retained())whispers.clear();
  const changed=busy!==active;busy=active;
  if(changed||layoutChanged||contextChanged)refreshChatView();
  if(contextLayout)meter.queue();
  // Stop disappearing is not proof of success. Never infer a celebration.
  if(!valid||!focused||motion.matches||document.hidden||!interaction||stale||(stops.length&&!active))companion.reset(elapsed);
  companion.signal(elapsed,busy);
  whispers.refresh();
  if(options.sample&&!greeted)greet();
  if(changed)dirty=true;
  finish();
  layout();
  wakeDraw();
 }
 function wakeDraw(){
  if(!frame&&main&&stage.isConnected&&!document.hidden)frame=requestAnimationFrame(draw);
 }
 function draw(t){
  frame=0;
  if(!main||document.hidden||!stage.isConnected){previous=null;return}
  const still=motion.matches,visible=!shellPage&&!still&&backgroundLevel!=='off';
  const animate=visible&&characterMotion&&!!actor;
  const breeze=visible&&environmentMotion&&windStrength>0&&!!wind;
  const signalMoves=anchoredArt&&!still&&interaction&&characterMotion;
  if(animate||breeze||signalMoves&&(busy||wasSignal))wakeDraw();
  if(previous!==null&&!still)elapsed+=Math.max(0,Math.min(100,t-previous));
  previous=t;
  view=companion.sample(elapsed,{interactive:interaction&&valid&&ready,still:!animate,focused});
  const quick=animate&&(view.quick||actor.active(elapsed)),force=dirty||moving&&!animate||wasStill!==still;
  wasStill=still;
  const hasSignal=anchoredArt&&(view.alpha>0||view.burst>=0&&view.burst<1);
  if(!force&&!animate&&!breeze&&(!signalMoves||!hasSignal&&!wasSignal)){previous=null;return}
  if(!force&&(still||t-lastFrame<(quick?16:animate||breeze?47:busy?55:95)))return;
  lastFrame=t;dirty=false;

  if(!clock){if(art)drawArt(ctx,art);clock='painted';expand()}
  const air=breeze?wind.sample(elapsed,windStrength/100):null;
  if(!breeze)wind?.reset();
  else if(force||elapsed-lastWind>=40){
   wind.draw(air,{margin:dustMargin,gain:dark?.28:.68});lastWind=elapsed;
  }
  if(animate){
   const pose=actor.pose(elapsed);
   if(air?.hair){
    pose.hair=Math.max(-1.15,Math.min(1.15,pose.hair+.6*air.hair));
    pose.sleeve=Math.max(-1.15,Math.min(1.15,pose.sleeve+.48*air.bell));
   }
   if(interaction&&valid&&ready)pose.gaze=view.gaze;
   // Eye tracking may run at display rate. Keep the larger patches at idle cadence.
   const fabric=force||elapsed-lastFabric>=40;
   actor.draw(elapsed,pose,fabric);moving=true;
   if(fabric)lastFabric=elapsed;
  }else if(moving){actor.reset();moving=false}
  if(hasSignal||wasSignal)companion.paint(status,view,signalMoves?elapsed:0,dark);
  wasSignal=hasSignal;
 }
 function resume(e){
  // Focus can move inside the settings iframe without leaving this window.
  if(e.type==='blur'&&document.hasFocus()&&fonts.isEditing())return;
  if(e.type==='focus'&&focused&&document.hasFocus())return;
  focused=e.type==='focus'||(e.type!=='blur'&&document.hasFocus());
  if(document.hidden){
   cancelAnimationFrame(frame);frame=0;cancelAnimationFrame(miniFrame);miniFrame=0;pet.mount(false);mini.remove();
  }
  suspendClock();clearState(options.privateOutput&&!document.hidden);sync();
 }
 function navigate(){
  stale=stopControl||stale;clearState();sync();
 }
 // React to control or pane replacement before paint. Never observe character data.
 const observer=new MutationObserver(records=>{
  for(const r of records){
   if(r.target.closest?.('[data-sun-context]'))continue;
   if(r.type==='attributes'){
    if(r.attributeName==='aria-current'||r.target===main||r.target===compose||r.target===editor||
       r.target.matches(surface+',main,[role=main],[data-app-shell-main-content-layout]')||r.target.contains(compose)||compose?.contains(r.target)&&!editor?.contains(r.target)){sync();return}
   }else if((main&&!main.isConnected)||(compose&&!compose.isConnected)||(editor&&!editor.isConnected)||
      [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&!n.matches('[data-sun-icon],[data-sun-input-glow]')&&
       (n.matches(surface+','+current)||n.querySelector(surface+','+current)||compose?.contains(r.target)&&!editor?.contains(r.target)&&
        (n.matches('button,'+editorSelector)||n.querySelector('button,'+editorSelector))))){sync();return}
  }
 });
 let testComposer=()=>['请从本地聊天内打开设置。','Open settings from a local chat.'];
 let fonts;
 fonts=createFonts({...options,layoutHidden,onContext(mode,lang){
  contextOn=options.privateOutput&&mode!=='off';
  meter.configure(mode,lang);
 },createPreviewPet:node=>createMiniPet(node,options,motion,true),testComposer:(...args)=>testComposer(...args),onWhisper:whispers.set,onIconStyle:icons.setMode,previewScene,backgroundPercent,onRoomStyle(level,opacity,feedback,enabled,environment,strength,interactive,follow,choice,palette,showMini,miniPosition,manualPercent){
  miniOn=showMini;
  if(miniMode!==miniPosition)pointerX=null;
  miniMode=miniPosition;
  miniPercent=miniPosition==='manual'?manualPercent:({left:0,right:100}[miniPosition]??50);
  sceneChoice=choice||'auto';linked=palette;
  ready=true;
  if(interaction!==interactive||characterMotion!==enabled)clearState();
  interaction=interactive;followPointer=follow;
  environmentMotion=environment;windStrength=strength;
  characterMotion=enabled;dirty=true;
  customOpacity=opacity;backgroundLevel=level==='custom'&&opacity===0?'off':level;inputFeedback=feedback;
  fx.style.opacity=level==='custom'?String(opacity/100):'';
  if(!feedback)clearGlow();
  sync();
 }});
 window.addEventListener('blur',resume);window.addEventListener('focus',resume);
 document.addEventListener('visibilitychange',resume);
 window.navigation?.addEventListener('currententrychange',navigate);
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,
  attributeFilter:['aria-current','data-app-shell-active-page','role','contenteditable','aria-labelledby','aria-label','aria-hidden','data-aria-hidden','data-inert-ed','aria-disabled','aria-busy','hidden','inert','disabled','title','data-tooltip','data-composer-trailing-controls']});
 let timer=setInterval(()=>{if(!document.hidden){fonts.sync();sync()}},650);sync();fonts.sync();wakeDraw();
 const reset=()=>{clearState();pet.motionChanged();fonts.previewMotionChanged();dirty=true;sync()};motion.addEventListener('change',reset);contrast.addEventListener('change',reset);
 let closePrivateOutput;
 globalThis.sunroom={greet,...(options.sample||options.study?{armWhisper:whispers.arm,showWhisper:whispers.show,cancelWhisper:whispers.clear}:{}),state:(diagnostics=true)=>({canGreet:!greeted&&editorAvailable()&&focused&&!document.hidden&&ready,
  ...(diagnostics?{iconKinds:icons.kinds()}:{}),editorReady:!!editorAvailable(),composerStyled:!!compose?.hasAttribute('data-sun-composer'),
  ...(options.sample?{mode:view?.mode,alpha:view?.alpha,following:!!watching,interaction,followPointer}:{}),painted:!!clock,active:!!main,busy,composer:!!compose,css:!!style.sheet,characterMotion,characterReady:!!actor,environmentMotion,windStrength,environmentReady:!!wind,...fonts.state()}),
 fonts(...args){fonts.receive(...args);return this.state()},stop(){
  closePrivateOutput?.();meter.clear();whispers.clear();fonts.stop();icons.stop();actor=null;wind=null;
  observer.disconnect();watch(null);bind(null);
  window.removeEventListener('blur',resume);window.removeEventListener('focus',resume);
  window.navigation?.removeEventListener('currententrychange',navigate);
  document.removeEventListener('visibilitychange',resume);
  clearInterval(timer);cancelAnimationFrame(frame);size.disconnect();motion.removeEventListener('change',reset);
  contrast.removeEventListener('change',reset);
  useEditor(null);miniEvents.abort();cancelAnimationFrame(miniFrame);pet.mount(false);mini.remove();stage.remove();finish();style.remove();endFade();release(art);original?.close();delete globalThis.sunroom
 }};
 if(options.privateOutput){
  // Only the launcher's isolated-world object handle receives this port.
  // Rendered chat attributes can veto delivery. They cannot authorize a sender.
  let binding=null,closed=false,epoch=0,viewKey='',lastPage=null;
  const activePage='[data-app-shell-active-page=true]',activeRow='[data-app-action-sidebar-thread-active=true]';
  function visibleMark(node){return !node.closest(layoutHidden)&&node.getClientRects().length>0}
  function available(page,last){
   return !!page&&!document.hidden&&!page.closest(unavailable)&&
    !last?.closest(unavailable)&&!editor?.closest(unavailable);
  }
  function lastVisibleMark(marks){
   for(let i=marks.length-1;i>=0;i--)if(visibleMark(marks[i]))return marks[i];
   return null;
  }
  function allVisibleFrom(marks,thread){
   // Matching metadata needs no layout read. A conflicting visible turn
   // must still veto delivery, including while two chats overlap.
   for(const node of marks)if((node.dataset.responseUpdateHost!=='local'||node.dataset.responseUpdateThread!==thread)&&visibleMark(node))return false;
   return true;
  }
  function matches(b){
   const rows=document.querySelectorAll(activeRow),pages=document.querySelectorAll(activePage);
   if(rows.length!==1||pages.length!==1||!document.hasFocus()||document.hidden||!busy)return false;
   const row=rows[0],page=pages[0],marks=page.querySelectorAll('[data-response-update-turn]');
   const last=lastVisibleMark(marks);
   if(!last||!available(page,last)||!allVisibleFrom(marks,b.thread))return false;
   return row===b.row&&page===b.page&&row.dataset.appActionSidebarThreadHostId==='local'&&
    row.dataset.appActionSidebarThreadId==='local:'+b.thread&&last?.dataset.responseUpdateThread===b.thread&&
    last.dataset.responseUpdateHost==='local'&&last.dataset.responseUpdateTurn===b.turn
  }
  function cancel(){
   if(!binding)return;
   clearTimeout(binding.timer);binding.guard.disconnect();binding.events.abort();binding=null;whispers.clear()
  }
  // Only the meter can use this fallback. It never authorizes whispers or a
  // test send. A virtualized conversation may have no mounted response turn.
  const localId=/^(?:local:)?([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i;
  const ownerId=value=>value?.match(localId)?.[1]||'';
  function contextThread(page,composerPage,rows,thread,turn,standalone){
   if(!contextLayout||document.hidden||!compose?.isConnected||!editor?.isConnected)return '';
   const pane=composerPage||page||(standalone&&main?.contains(compose)?main:null);
   if(!pane||pane.closest(layoutHidden))return '';
   const owner=ownerId(compose.closest('[data-map-composer-conversation]')?.dataset.mapComposerConversation);
   if(pane===page&&turn)return !owner||owner===thread?thread:'';
   // Prefer the composer's own page over unrelated tabs or split panes. Accept
   // duplicate sidebar entries only when they identify the same local thread.
   let selected='';
   for(const el of rows){
    if(rows.length>1&&el.closest(layoutHidden))continue;
    const row=el.dataset,id=row.appActionSidebarThreadId;
    if(row.appActionSidebarThreadHostId!=='local'||!id?.startsWith('local:')||!id.slice(6))return '';
    if(selected&&selected!==id.slice(6))return '';
    selected=id.slice(6);
   }
   let body='';
   for(const mark of pane.querySelectorAll('[data-response-update-thread],[data-response-update-turn]')){
    if(!visibleMark(mark))continue;
    const id=mark.dataset.responseUpdateThread;
    if(!id||mark.dataset.responseUpdateHost!=='local'||body&&id!==body)return '';
    body=id;
   }
   let attached=owner;
   if(!body&&!attached){
    for(const portal of pane.querySelectorAll('[data-above-composer-portal][data-above-composer-conversation-id]')){
     if(portal.closest('[hidden],[inert]:not([data-inert-ed=true]),[data-app-shell-active-page=false],[data-message-author-role]'))continue;
     const id=ownerId(portal.dataset.aboveComposerConversationId);
     if(!id)continue;
     if(attached&&attached!==id)return '';
     attached=id;
    }
   }
   const route=location.protocol==='app:'&&location.pathname.match(/^\/local\/([^/]+)\/?$/);
   const routeId=route?ownerId(route[1]):'';
   if(routeId&&(new URLSearchParams(location.search).get('hostId')||'local')!=='local')return '';
   const id=body||attached||routeId;
   if(!id||[selected,body,attached,routeId].some(other=>other&&other!==id))return '';
   // A row alone may still belong to the previous chat during navigation.
   return body||routeId||selected||pane.hasAttribute('data-app-shell-shared-local-frame')?id:'';
  }
  function view(){
   const pages=document.querySelectorAll(activePage),rows=document.querySelectorAll(activeRow);
   const page=pages.length===1?pages[0]:null;
   const marks=page?page.querySelectorAll('[data-response-update-turn]'):[];
   const last=lastVisibleMark(marks),mark=last?.dataset;
   const row=rows.length===1?rows[0].dataset:null;
   const fromRow=row?.appActionSidebarThreadHostId==='local'&&row.appActionSidebarThreadId?.startsWith('local:')?
    row.appActionSidebarThreadId.slice(6):'';
   const thread=page&&rows.length<=1&&(fromRow||(!rows.length&&mark?.responseUpdateHost==='local'&&mark.responseUpdateThread))||'';
   const matching=thread&&mark?.responseUpdateHost==='local'&&allVisibleFrom(marks,thread);
   const turn=matching?mark.responseUpdateTurn:'';
   const composerPage=compose?.closest('[data-app-shell-active-page]');
   const samePage=(!composerPage||composerPage===page)&&(!last||matching);
   const contextChat=contextThread(page,composerPage,rows,thread,turn,!pages.length);
   const key=JSON.stringify([thread,turn,document.hidden,contextChat!==thread?contextChat:'']);
   if(key!==viewKey||lastPage!==page){viewKey=key;lastPage=page;epoch++;if(sharedLine){sharedLine=null;whispers.clear()}}
   const final=!!(matching&&mark&&last.matches('[data-final-response]'));
   if(!page||!valid){
    pet.update('',false,'',false);
   }else if(miniOn&&!document.hidden){
    const status=matching?last.closest('[data-talvt-turn-state]')?.dataset.talvtTurnState:null;
    if(status==='interrupted'||status==='failed'||status==='error')pet.stopTurn();
    pet.update(samePage?thread:'',!!(samePage&&thread&&(status==='in_progress'||busy&&stopControl?.isConnected)),
               turn,final&&(!status||status==='complete'||status==='completed'));
   }
   const context=meter.track(contextChat?compose:null,editor,epoch);
   return {chat:thread,turn,epoch,contextChat,context,contextPending:context&&meter.pending(),dismissed,hasRetained:!!sharedLine,visible:available(page,last),busy,final}
  }
  let sharedLine=null,dismissed=null,lastDrawn=null;
  refreshChatView=view;
  const attachments='[data-composer-attachment-pill],[data-attachment-id],[data-appshot-attachment],[data-office-selection-chip],[data-dependency-chip],[data-composer-attachments-row]:not(:empty),[data-visible-attachments=true]';
  // Codex renders an unaccepted prediction, including its mention icons, inside the editor.
  const prediction='span[data-cumberbatch][inert][aria-hidden=true]';
  function draftText(){
   if(editor.matches('textarea'))return editor.value;
   if(!editor.querySelector(prediction))return editor.textContent;
   const walker=document.createTreeWalker(editor,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
    acceptNode:n=>n.nodeType===Node.TEXT_NODE?NodeFilter.FILTER_ACCEPT:
     n.matches(prediction)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_SKIP
   });
   let text='',n;
   while(n=walker.nextNode())text+=n.data;
   return text;
  }
  function outsidePrediction(node){
   const hint=node.closest(prediction);
   if(node.matches('img.ProseMirror-separator[alt=""]:not([src]):not([srcset])')&&
      node.previousElementSibling?.matches(prediction)&&editor.contains(node))return false;
   return !hint||!editor.contains(hint);
  }
  function canTest(chat,expected=''){
   const v=view();
   if(closed||!editorAvailable()||!v.visible||!v.turn||v.chat!==chat||!document.hasFocus())return ['请回到有消息的本地聊天再测试。','Return to a local chat that already has a message, then test again.'];
   if(v.busy||compose.querySelector('[data-sun-stop]'))return ['当前任务还在进行，等它结束后再测试。','Wait for the current task to finish, then test again.'];
   if(compose.closest(attachments)||[...compose.querySelectorAll(attachments)].some(outsidePrediction)||
      [...editor.querySelectorAll('[contenteditable=false],img,[data-node-view-wrapper]')].some(outsidePrediction))
    return ['输入框里有附件或引用，请先处理后再测试。','Send or remove the attachments or references in the composer, then test again.'];
   if(draftText()!==expected||(!expected&&[...editor.querySelectorAll('p+p')].some(outsidePrediction)))return ['输入框已有草稿，请先处理后再测试。','Send or clear your draft before testing.'];
   return '';
  }
  async function sendTest(chat,line,current){
   const prompt=fonts.translate(
    '晴空之室收尾气泡连接测试。请调用 sunroom_whisper 的 whisper 工具一次，phase 选 closing，text 填「'+line+'」。然后简短结束本轮。',
    'Sunroom closing whisper test. Call the whisper tool from sunroom_whisper once with phase set to closing and text set to this exact marker: “'+line+'”. Then finish with a short reply.'
   );
   const reason=canTest(chat);
   if(reason)return reason;
   const box=editor,initial=view().epoch;
   box.focus({preventScroll:true});
   if(!document.execCommand('insertText',false,prompt))return ['当前输入框无法填入测试消息。','The test message could not be inserted into the composer.'];
   for(let i=0;i<12;i++){
    await new Promise(r=>setTimeout(r,40));
    if(!current()||editor!==box||document.activeElement!==box||view().epoch!==initial||canTest(chat,prompt))
     return ['输入框或聊天已变化，已停止自动发送。','The composer or chat changed. Automatic sending stopped.'];
    const buttons=[...compose.querySelectorAll('[data-composer-trailing-controls] button')].filter(b=>
     !b.closest(unavailable)&&shown(b)&&inView(b)&&icons.composerAction(b)==='send'&&!b.matches(':disabled,[aria-disabled=true],[aria-busy=true]'));
    if(buttons.length===1){buttons[0].click();return ''}
   }
   return 'manual';
  }
  testComposer=(chat,line,current)=>line?sendTest(chat,line,current):canTest(chat);
  function redrawGuard(){view()}
  const guard=new MutationObserver(redrawGuard);
  guard.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:[
   'data-app-shell-active-page','data-app-action-sidebar-thread-active','data-app-action-sidebar-thread-id',
   'data-app-action-sidebar-thread-host-id','data-response-update-thread','data-response-update-turn','data-response-update-host','data-final-response','data-talvt-turn-state',
   'data-map-composer-conversation','data-above-composer-conversation-id']});
  function moved(){epoch++;meter.clear();sharedLine=null;whispers.clear()}
  window.navigation?.addEventListener('currententrychange',moved);
  document.addEventListener('visibilitychange',moved);
  closePrivateOutput=()=>{closed=true;cancel();guard.disconnect();window.navigation?.removeEventListener('currententrychange',moved);document.removeEventListener('visibilitychange',moved)};
  return Object.freeze({view,connectionRequest:fonts.connectionRequest,connectionReply:fonts.connectionReply,context(chat,expected,usage){
   if(closed)return false;
   const v=view();
   return !!(v.context&&v.contextChat===chat&&v.epoch===expected&&meter.receive(expected,usage))
  },finalSeen(chat,turn){
   const v=view();if(!chat||v.chat!==chat||v.turn===turn&&v.busy)return false;
   return [...document.querySelector(activePage).querySelectorAll('[data-final-response][data-response-update-turn]')].some(n=>
    n.dataset.responseUpdateThread===chat&&n.dataset.responseUpdateTurn===turn&&n.dataset.responseUpdateHost==='local')
  },retain(chat,expected,id,line){
   const v=view();if(closed||v.chat!==chat||v.epoch!==expected||!v.visible||id&&!v.turn)return false;
   if(!id){if(sharedLine){sharedLine=null;whispers.dissolve()}return true}
   if(dismissed?.id===id)return false;
   if(sharedLine?.id===id&&whispers.retained()){
    if(line.phase==='closing')fonts.displayed(chat,line.text,whispers.visible);
    return true
   }
   const token=whispers.arm(true,()=>{dismissed={chat,id};sharedLine=null},lastDrawn!==id);
   if(!token)return false;
   if(!whispers.show(token,line))return false;
   sharedLine={chat,id};lastDrawn=id;return true
  },policy(chat,muted,revision){
   if(view().chat!==chat)return false;
   fonts.chatPolicy(chat,muted,revision);if(muted){sharedLine=null;whispers.clear()}return true
  },deliver(chat,turn,expected,line){
   const v=view();
   if(closed||!chat||!turn||!v.visible||v.chat!==chat||v.turn!==turn||expected!==v.epoch||
      (line.phase==='working'?!v.busy:v.busy||!v.final))return false;
   const token=whispers.arm(true);if(!token)return false;
   sharedLine={chat,turn};return whispers.show(token,line)
  },arm(thread,turn){
   cancel();
   if(closed)return null;
   const b={thread,turn,row:document.querySelector(activeRow),page:document.querySelector(activePage)};
   if(!matches(b))return null;
   const token=whispers.arm();if(!token)return null;
   b.token=token;b.events=new AbortController();
   b.guard=new MutationObserver(changes=>{
    if(changes.some(c=>c.type==='attributes'&&(c.target===b.row||c.target===b.page)||
     [...c.removedNodes].some(n=>n===b.row||n===b.page||n.contains?.(b.row)||n.contains?.(b.page)))||!matches(b))cancel()
   });
   binding=b;
   b.timer=setTimeout(cancel,10000);
   b.guard.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:[
    'data-app-shell-active-page','data-app-action-sidebar-thread-active','data-app-action-sidebar-thread-id','data-response-update-turn']});
   for(const name of ['blur','pagehide','visibilitychange','beforeinput','compositionstart','pointerdown','keydown'])
    window.addEventListener(name,cancel,{capture:true,signal:b.events.signal});
   window.navigation?.addEventListener('currententrychange',cancel,{signal:b.events.signal});
   return token
  },show(token,line){
   if(!binding||binding.used||binding.token!==token)return false;
   if(!matches(binding)||line?.phase!=='working'){cancel();return false}
   binding.used=true;
   return whispers.show(token,line)
  }})
 }
 return 'ready'
})
