(function createFonts({layoutHidden,families,originals={},defaults,css,mascot,sample,study,privateOutput,onWhisper,onIconStyle,onRoomStyle,onContext,backgroundPercent,previewScene,createPreviewPet,testComposer}){

 function resolveLanguage(choice){
  if(choice==='en'||choice==='zh-CN')return choice;
  return /^en(?:-|$)/i.test((document.documentElement.lang||navigator.language||'').trim())?'en':'zh-CN';
 }
 let lang=resolveLanguage('auto');
 const t=(chinese,english)=>lang==='en'?english:chinese;
 // Bind each static translation to its text or attribute node once. Controls keep their
 // identity, focus and draft values when the panel switches language in its iframe.
 const labels=[],bindings=[];
 function label(chinese,english){return '@@label'+(labels.push([chinese,english])-1)+'@@'}
 function bindLabel(node){
  const source=node.nodeValue;
  if(!source.includes('@@label'))return;
  const render=()=>{node.nodeValue=source.replace(/@@label(\d+)@@/g,(_,i)=>t(...labels[i]))};
  bindings.push(render);render();
 }
 const host=document.createElement('div'), sheet=document.createElement('style');
 host.setAttribute('data-sun-fonts','');host.lang=lang;
 sheet.id='sun-font-overrides';
 document.head.append(sheet);
 const shadow=host.attachShadow({mode:'open'});
 const icon='<svg aria-hidden="true" focusable="false" viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 24a6 6 0 0 1-1-12 8 8 0 0 1 15 2 5 5 0 0 1 0 10Z"/><path d="M25 3v6m-3-3h6M11 18h.2m5 0h.2"/></svg>';
 shadow.innerHTML=`<style></style>
 <button id="entry" aria-haspopup="dialog">${icon}<span><span class="prefix">${label('云窗 · ','Cloud Window · ')}</span>${label('晴空之室','Sunroom')}<small>${label('画面、图标与字体','Scenes, icons and fonts')}</small></span><span class="next">${label('打开设置　›','Open settings ›')}</span></button>
 <dialog aria-label="${label('云窗 · 晴空之室','Cloud Window · Sunroom')}"><div id="panel">
 <header><h2 id="title">${label('晴空之室设置','Sunroom settings')}</h2><img class="cloud-girl" src="${mascot}" alt=""><button id="close" type="button" aria-label="${label('关闭','Close')}"></button>
 <label class="language-choice">${label('语言','Language')}<select id="language"><option value="auto">${label('跟随 Codex','Follow Codex')}</option><option value="zh-CN" lang="zh-CN">中文</option><option value="en" lang="en">English</option></select></label>
 <nav class="tabs" role="tablist" aria-label="${label('设置分类','Settings categories')}"><button role="tab" id="tab-whispers" aria-controls="pane-whispers">${label('悄悄话','Whispers')}</button><button role="tab" id="tab-room" aria-controls="pane-room">${label('房间','Room')}</button><button role="tab" id="tab-dragon" aria-controls="pane-dragon">${label('小龙娘','Little Dragon')}</button><button role="tab" id="tab-fonts" aria-controls="pane-fonts">${label('字体','Fonts')}</button></nav></header>
 <div class="scroll">
 <section id="pane-whispers" role="tabpanel" aria-labelledby="tab-whispers">
 <div class="whisper-controls">
 <div class="paper"><label class="master"><span>${label('小龙娘的悄悄话','Whispers from the little dragon')}</span><input type="checkbox" id="whisper-enabled"></label>
 <label class="activity">${label('活跃程度','How often she speaks')}<select id="whisper-mode"><option value="sometimes">${label('安静','Quiet')}</option><option value="natural">${label('自然','Balanced')}</option><option value="often">${label('活泼','Chatty')}</option></select></label></div>
 <div class="paper choices"><div><label><input type="checkbox" id="whisper-working">${label('工作中插话','Whisper while Codex works')}</label>
 <label><input type="checkbox" id="whisper-closing">${label('回答后说一句','Whisper after a reply')}</label></div><label><input type="checkbox" id="whisper-muted">${label('仅静音本次聊天','Mute this chat only')}</label></div>
 <div class="paper" id="connection"><button type="button" id="connect-whisper">${label('连接并测试','Connect and test')}</button>
 <p>${label('为当前项目配置悄悄话，接通后在本聊天发送一条测试消息。测试会使用一次模型对话。','Set up whispers for this project and send a test message in this chat. The test uses one model turn.')}</p>
 <span id="connection-status" role="status" aria-live="polite"></span></div>
 <div class="panel-note"><strong id="whisper-state" role="status"></strong><p>${label('每个聊天保留最新一句，点气泡就能收起。','Each chat keeps its latest whisper. Click the bubble to dismiss it.')}</p><small>${label('总开关适用于已有和新建聊天。每次传话可能增加用量和等待，工具详情可能保留原句。只用当前模型。','This setting applies to existing and new chats. Whispers use the current model and may add usage and wait time. The text may appear in tool details.')}</small></div>
 </div></section>
 <section id="pane-room" role="tabpanel" aria-labelledby="tab-room" hidden>
 <div class="scene-controls">
 <canvas id="scene-preview" width="0" height="0" aria-label="${label('场景静帧','Scene preview')}"></canvas>
 <label>${label('场景','Scene')}<select id="scene"><option value="auto">${label('自动昼夜','Automatic daylight')}</option><option value="dawn">${label('晨曦初醒','First Light')}</option><option value="day">${label('晴空之室','Sunroom')}</option><option value="sunset">${label('暮色来信','Letters at Dusk')}</option><option value="night">${label('星河入梦','Starry Dreams')}</option></select></label>
 <label><input id="scene-palette" type="checkbox">${label('联动阅读配色','Match reading colors to scene')}</label>
 <button id="preview-scene" type="button">${label('立即预览','Preview')}</button>
 <small id="scene-caption" aria-live="polite"></small>
 <div class="scene-opacity">
 <label>${label('背景浓度','Background intensity')}<select id="background-level"><option value="off">${label('仅底色','Solid color')}</option><option value="soft">${label('淡','Subtle')}</option><option value="standard">${label('标准','Standard')}</option><option value="strong">${label('浓','Strong')}</option><option value="custom">${label('自定义','Custom')}</option></select></label>
 <div><label for="background-opacity">${label('背景不透明度','Background opacity')}</label><output for="background-opacity" id="opacity-value"></output>
 <input type="range" id="background-opacity" min="0" max="100" step="1"></div></div>
 </div>
 <section class="paper room-context" aria-labelledby="context-title">
 <h3 id="context-title">${label('上下文占用','Context window')}</h3>
 <div id="context-display" role="radiogroup" aria-labelledby="context-title">
 <label><input type="radio" name="context-display" value="off">${label('关闭','Off')}</label>
 <label><input type="radio" name="context-display" value="compact">${label('简略','Compact')}</label>
 <label><input type="radio" name="context-display" value="detailed">${label('详细','Detailed')}</label>
 </div>
 <div class="context-sample"><small>${label('示例','Preview')}</small>
 <span id="context-none">${label('输入框旁不显示用量','Hidden from the composer')}</span>
 <span id="context-example"><i aria-hidden="true"></i><span>${label('上下文','Context')}</span><b>32%</b><span>32k / 100k</span><span>${label('剩余 68k','68k left')}</span></span></div>
 <small>${label('跟随 Codex 更新当前聊天的用量。悬停或聚焦圆环可查看准确数字。','Updates with Codex for this chat. Hover or focus the ring for exact token counts.')}</small>
 </section>
 <div class="appearance">
 <label>${label('图标风格','Icon style')}<select id="icon-style"><option value="sunroom">${label('云窗','Cloud Window')}</option><option value="native">${label('原生','Codex')}</option></select></label>
 <label class="check"><input id="input-feedback" type="checkbox">${label('输入边缘光点','Composer sparkles')}</label>
 <label class="check"><input id="environment-motion" type="checkbox">${label('环境动效','Ambient animation')}</label>
 <label>${label('风力强度','Wind strength')}<select id="wind-strength"><option value="0">${label('静止','Still')}</option><option value="45">${label('轻柔','Gentle')}</option><option value="75">${label('标准','Standard')}</option><option value="100">${label('明显','Strong')}</option></select></label>
 <button id="reset-room" type="button">${label('恢复画面默认','Reset appearance')}</button>
 </div>
 </section>
 <section id="pane-dragon" role="tabpanel" aria-labelledby="tab-dragon" hidden>
 <div class="paper dragon-options">
 <label class="check"><input id="mini-dragon" type="checkbox">${label('输入框小龙娘','Little dragon on the composer')}</label>
 <div class="mini-dragon-position">
 <label>${label('小龙娘位置','Dragon position')}<select id="mini-dragon-position"><option value="follow">${label('跟随光标','Follow the cursor')}</option><option value="left">${label('固定靠左','Left')}</option><option value="center">${label('固定居中','Center')}</option><option value="right">${label('固定靠右','Right')}</option><option value="manual">${label('手动调节','Custom')}</option></select></label>
 <label hidden>${label('水平位置','Horizontal position')} <output id="mini-dragon-value" for="mini-dragon-percent"></output><input id="mini-dragon-percent" type="range" min="0" max="100" step="1" aria-label="${label('水平位置','Horizontal position')}"></label>
 </div>
 </div>
 <section class="paper dragon-preview" aria-labelledby="dragon-preview-title">
 <h3 id="dragon-preview-title">${label('动作预览','Action preview')}</h3>
 <div class="preview-track" aria-hidden="true"><div id="preview-pet"></div></div>
 <div class="preview-actions"><button type="button" data-pose="wave">${label('挥手','Wave')}</button><button type="button" data-pose="walk">${label('散步','Walk')}</button><button type="button" data-pose="jump">${label('跳起转圈','Jump and spin')}</button><button type="button" data-pose="nap">${label('打盹','Nap')}</button><button type="button" data-pose="stretch">${label('伸懒腰','Stretch')}</button></div>
 </section>
 <div class="paper dragon-options"><h3>${label('背景小龙娘','Window companion')}</h3>
 <label class="check"><input id="character-motion" type="checkbox">${label('角色动态','Character animation')}</label>
 <label class="check"><input id="interaction" type="checkbox">${label('陪伴互动','Companion interactions')}</label>
 <label class="check"><input id="follow-pointer" type="checkbox">${label('鼠标视线跟随','Look toward the pointer')}</label>
 </div>
 <button id="reset-dragon" type="button">${label('恢复小龙娘默认设置','Reset dragon settings')}</button>
 </section><section id="pane-fonts" role="tabpanel" aria-labelledby="tab-fonts" hidden>
 <div class="groups"><button data-key="ui">${label('界面','Interface')}<span></span></button><button data-key="body">${label('正文','Body text')}<span></span></button><button data-key="code">${label('代码','Code')}<span></span></button></div>
 <div id="font-status" role="status"></div>
 <div class="columns">
 <section class="picker"><label class="search"><svg width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="5"/><path d="m11 11 4 4"/></svg><input id="search" type="search" placeholder="${label('搜索晴空或本机字体','Search Sunroom or local fonts')}" aria-label="${label('搜索晴空或本机字体','Search Sunroom or local fonts')}" autocomplete="off" spellcheck="false"></label>
 <div id="list" role="listbox" aria-label="${label('字体','Fonts')}" tabindex="0"></div></section>
 <section class="reading"><div class="sample">
 <div class="label">${label('试读','Font preview')}</div>
 <div id="ui"><svg width="16" height="16" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M16 14H8l-5 3V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2Z"/></svg>${label('窗边的微风','A breeze by the window')}</div>
 <p id="body">${label('窗外起风了，铃兰轻轻晃了两下。','A breeze stirs the lilies of the valley.')}<br>CloudWindow 2.0 ☁️</p>
 <pre id="code"><b>const</b> sky = [0, 1, <em>"IlO"</em>];
<b>if</b> (sky.length) {
  console.log(<em>${label('"晴空"','"clear sky"')}</em>, sky);
}</pre></div>
 <div class="adjust"><label>${label('正文字号','Body text size')}<select id="size"></select></label><label>${label('正文行距','Line spacing')}<select id="leading"></select></label></div>
 </section></div></section></div>
 <div id="compat-status" role="status" hidden></div>
 <div id="status" role="status"></div>
 <footer><button id="reset">${label('恢复默认字体','Reset fonts')}</button><button id="cancel">${label('取消','Cancel')}</button><button id="save">${label('保存','Save')}</button></footer>
 </div></dialog>`;
 const walker=document.createTreeWalker(shadow,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
 while(walker.nextNode()){
  const node=walker.currentNode;
  if(node.nodeType===Node.TEXT_NODE)bindLabel(node);
  else for(const name of ['aria-label','placeholder']){
   const attr=node.getAttributeNode(name);if(attr)bindLabel(attr);
  }
 }
 // A local blank frame keeps modal keystrokes out of the host capture phase.
 // Move the same controls on open and close, preserving the draft and bindings.
 const panel=shadow.querySelector('#panel'), entry=shadow.querySelector('#entry');
 const $=s=>shadow.querySelector(s)||panel.querySelector(s), dlg=$('dialog'), search=$('#search'), list=$('#list');
 let previewPet;
 const compatStatus=$('#compat-status'),toast=document.createElement('div');
 toast.setAttribute('data-sun-compat-notice','');toast.setAttribute('role','status');
 let detected='',reported='',reportTimer,toastTimer;
 function renderCompatibility(){
  const names={composer:t('输入框','Composer'),sidebar:t('侧栏','Sidebar'),both:t('输入框和侧栏','Composer and sidebar')};
  const message=reported?t(names[reported]+'正在使用 Codex 原生外观，等待晴空之室适配。','Using the Codex appearance for '+names[reported].toLowerCase()+' until Sunroom supports this layout.'):'';
  compatStatus.textContent=message;compatStatus.hidden=!message;
  toast.textContent=message;toast.lang=lang;
 }
 function compatibility(composer,sidebar){
  const next=composer&&sidebar?'both':composer?'composer':sidebar?'sidebar':'';
  if(detected===next)return;
  detected=next;clearTimeout(reportTimer);clearTimeout(toastTimer);toast.remove();
  reported='';renderCompatibility();
  if(next)reportTimer=setTimeout(()=>{
   if(document.hidden){detected='';return}
   reported=next;renderCompatibility();
   if(!dlg.open){document.body.append(toast);toastTimer=setTimeout(()=>toast.remove(),6500)}
  },1800);
 }
 const previewHost=$('#preview-pet'),track=previewHost.parentElement;
 function fitPreview(){previewPet?.setRoom(Math.max(0,track.clientWidth-previewHost.offsetLeft-previewHost.offsetWidth-4))}
 const previewSize=new ResizeObserver(fitPreview);
 function mountPreview(on){
  if(!on){previewSize.disconnect();previewPet?.mount(false);return}
  previewPet??=createPreviewPet(previewHost);
  fitPreview();previewPet.mount(true);previewSize.observe(track);
 }
 $('.preview-actions').onclick=e=>{
  const button=e.target.closest('button[data-pose]');
  if(button&&dlg.open&&!$('#pane-dragon').hidden){fitPreview();previewPet.play(button.dataset.pose)}
 };
 const tabs=Array.from(panel.querySelectorAll('[role=tab]'));
 function selectTab(tab){
  for(const b of tabs){const selected=b===tab;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;$('#'+b.getAttribute('aria-controls')).hidden=!selected}
  $('#reset').hidden=tab.id!=='tab-fonts';$('.scroll').scrollTop=0;
  mountPreview(tab.id==='tab-dragon'&&dlg.open);
  if(tab.id==='tab-room'&&dlg.open)showScene()
 }
 for(const [i,tab] of tabs.entries()){
  tab.onclick=()=>selectTab(tab);
  tab.onkeydown=e=>{
   const step={ArrowRight:1,ArrowLeft:-1,Home:-i,End:tabs.length-1-i}[e.key];
   if(step===undefined)return;e.preventDefault();const next=tabs[(i+step+tabs.length)%tabs.length];selectTab(next);next.focus()
  }
 }
 selectTab(tabs[0]);
 $('style').textContent=css;
 const keys=['ui','body','code'];
 let follow=t('跟随 Codex','Use Codex default');
 const preferred=['Microsoft YaHei','DengXian','KaiTi','SimSun','FangSong','LXGW WenKai','Source Han Serif SC','Segoe UI','Georgia'];
 const mono=['Consolas','Cascadia Mono','Cascadia Code','JetBrains Mono','Courier New','Lucida Console'];
 if(!families.length){
  // FontFace.local fails for unavailable names, unlike document.fonts.check().
  for(const name of [...preferred,...mono]){
   const face=new FontFace('sun-probe','local("'+name+'")');
   face.load().then(()=>{families.push([name]);refresh();apply()}).catch(()=>{});
  }
 }
 let saved={...defaults}, draft={...saved}, baseline={...saved}, key='body', revision=0, warning=false, pending=null;
 let cursor=0, matches=[], anchor, timeout, stopped=false, error='';
 const fontTitles={SunroomCloudRound:'Cloud Round',SunroomLilyNote:'Lily Note',SunroomHornPudding:'Horn Pudding'};
 const localizedRows=()=>Object.entries(originals).map(([id,[title]])=>[id,t(title,fontTitles[id]||title)]);
 let originalRows=localizedRows();
 const family=name=>originalRows.find(row=>row[0]===name)||families.find(row=>row.includes(name));
 const loaded=new WeakMap();
 function ensure(doc,id,previewOnly=false){
  if(id==='SunroomCloudRound'&&!previewOnly&&originals[id]?.[3])register(doc,'CloudCompanionCN',originals[id][3]);
  if(Object.hasOwn(originals,id))register(doc,id,originals[id][2]);
 }
 function register(doc,id,encoded){

  if(!loaded.has(doc))loaded.set(doc,new Map());
  const faces=loaded.get(doc);
  if(faces.has(id))return;
  try{
   const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
   const face=new doc.defaultView.FontFace(id,bytes.buffer,{display:'swap'});
   faces.set(id,face);doc.fonts.add(face);
   face.load().catch(()=>{doc.fonts.delete(face);if(!stopped&&doc===panel.ownerDocument)$('#font-status').textContent=t('试样加载失败，已使用本机字体。','The font sample could not load. Using a local font.')});
  }catch{faces.set(id,null)}
 }
 const display=row=>row&&Object.hasOwn(originals,row[0])?row[1]:
  (lang==='en'?row?.[0]:row?.find(n=>/[\u3400-\u9fff]/.test(n)))||row?.[0]||follow;
 function stack(k,name){
  if(name==='SunroomCloudRound'&&originals[name]?.[3]&&k!=='code')return '"SunroomCloudRound","CloudCompanionCN","Segoe UI","Microsoft YaHei","Segoe UI Emoji",sans-serif';
  if(Object.hasOwn(originals,name))return k==='code'?'':'"'+name+'","Segoe UI","Microsoft YaHei","Segoe UI Emoji",sans-serif';
  const row=family(name);
  return row ? row.map(x=>'"'+CSS.escape(x)+'"').join(',')+
   (k==='code'?',Consolas,"Microsoft YaHei","Segoe UI Symbol","Segoe UI Emoji",monospace':',"Segoe UI","Microsoft YaHei","Segoe UI Symbol","Segoe UI Emoji",sans-serif') : '';
 }
 const chat='[data-sun-room] :is([data-message-author-role="assistant"],[data-message-author-role="user"],[data-user-message-bubble],[data-markdown-text-style="assistant-message"],[data-turn-key] .markdown,.markdown)';
 const protectedArea=':is([data-sun-native-region],.monaco-editor,.cm-editor,.xterm,[data-terminal],[data-diff-view],[data-diff],[class*="diff-view" i],[class*="code-editor" i])';
 const exclude=':not('+protectedArea+','+protectedArea+' *)';
 const prose=chat+', '+chat+' :is(p,li,blockquote,td,th,[class*="bubble" i],.whitespace-pre-wrap,.font-content):not(pre *,code *,button *,pre,code), [data-sun-composer] :is([contenteditable=true],textarea,[contenteditable=true] p)';
 const code=chat+' :is(pre,code,pre .font-mono,code .font-mono):not(button *)'+exclude;
 const ui=':is(.app-shell-left-panel,[data-sidebar-navigation-root],[data-app-shell-main-titlebar],[data-app-shell-page-header],nav,[data-settings-nav-scroll-container],[data-settings-panel],button,[role=button],[role=menuitem])';
 function apply(){
  if(stopped)return;
  const rules=[];
  function rule(sel,values){
   const props=Object.entries(values).filter(([,v])=>v).map(([k,v])=>k+':'+v+'!important').join(';');
   if(props)rules.push(sel+'{'+props+'}');
  }
  for(const k of ['ui','body'])ensure(document,saved[k]);
  const font=k=>stack(k,saved[k]);
  rule(ui+exclude,{'font-family':font('ui')});
  rule(':is('+prose+')'+exclude,{'font-family':font('body'),'font-size':saved.size&&saved.size+'px','line-height':saved.leading});
  rule(chat+' :is(h1,h2,h3,h4,h5,h6)'+exclude,{'font-family':font('body')});
  if(saved.body==='SunroomCloudRound'&&Object.hasOwn(originals,saved.body)){
   // Use the same restrained emphasis on custom and fallback glyphs.
   const emphasis=chat+' :is(h1,h2,h3,h4,h5,h6,strong,b):not(pre *,code *,button *,[role=button] *)'+exclude;
   rule(emphasis,{'font-family':font('body'),'font-weight':'400','-webkit-text-stroke':'0.032em currentColor'});
   rule(chat+' :is(pre,code,button,[role=button])'+exclude,{'-webkit-text-stroke':'0px'});
  }
  rule(code,{'font-family':font('code')});
  sheet.textContent=rules.join('\n');
 }
 function ranges(id,start,end,step,suffix){
  const select=$('#'+id);
  select.add(new Option(follow,''));
  for(let i=start;i<=end;i++)select.add(new Option((i/step)+suffix,String(i/step)));
  select.onchange=()=>{draft[id]=Number(select.value)||null;preview()};
 }
 ranges('size',12,24,1,' px');ranges('leading',12,24,10,t(' 倍','×'));
 // A sample has one fixed synthetic conversation. Never infer a live ID from the DOM.
 let muted=false,muteDraft=false,muteDirty=false,chatId='',chatRevision=0,editChat='',editRevision=0,muteRequest=null,connected=false;
 let test=null,testTimer;
 const connection=$('#connection-status'),connectButton=$('#connect-whisper');
 $('#connection').hidden=!privateOutput||sample||study;
 let connectionMessage;
 function setConnection(message){
  connectionMessage=message;
  connection.textContent=message?t(...message):'';
 }
 function finishTest(message){
  clearTimeout(testTimer);test=null;setConnection(message);connectButton.disabled=false;
 }
 function waitTest(delay,message){
  clearTimeout(testTimer);testTimer=setTimeout(()=>finishTest(message),delay);
 }
 connectButton.onclick=e=>{
  if(!e.isTrusted||!dlg.open||test||!privateOutput||sample||study)return;
  let reason='';
  if(!chatId||chatId!==editChat||!connected)reason=['请从一条已有消息的本地项目聊天打开设置。','Open settings from a local project chat that already has a message.'];
  else if(pending||muteDirty||Object.keys(baseline).some(k=>draft[k]!==baseline[k]))reason=['请先保存本页的更改，再连接并测试。','Save your changes before connecting and testing.'];
  else if(saved.whisperMode==='off'||!saved.whisperClosing||muted)reason=['请开启悄悄话和「回答后说一句」，关闭本次聊天静音后保存。','Turn on whispers and “Whisper after a reply”, unmute this chat, then save.'];
  else reason=testComposer(chatId);
  if(reason){finishTest(reason);return}
  const digits=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'零一二三四五六七八九'[n%10]).join('');
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  test={chat:chatId,id,line:'小云收到试信，云印是'+digits+'。',phase:'connect'};
  connectButton.disabled=true;setConnection(['正在检查当前项目的连接…','Checking the connection for this project…']);
  waitTest(12000,['主题暂未回应，请从晴空之室快捷方式打开后重试。','Sunroom did not respond. Reopen Codex using the Sunroom shortcut (晴空之室) and try again.']);
 };
 const connectionIssues={
  'special-file':['配置指向特殊文件，请在项目里手动核对。','The configuration points to a special file. Check the project configuration manually.'],
  'no-index':['找不到本地聊天索引，请从已有消息的本地项目聊天重试。','The local chat index is missing. Try again from a local project chat that already has a message.'],
  'unknown-project':['无法确认这条聊天的本地项目。','Sunroom could not identify the local project for this chat.'],
  'untrusted-project':['请先在 Codex 中信任这条聊天的本地项目。','Trust this chat’s local project in Codex first.'],
  'global-config':['请选择单独的项目目录，避免写入全局配置。','Choose a separate project directory so the global configuration stays untouched.'],
  'redirected-config':['配置目录被重定向，请在项目里手动核对。','The configuration directory is redirected. Check the project configuration manually.'],
  'install-path':['安装路径含有特殊符号，请按使用手册手动接入。','The installation path contains special characters. Follow the manual setup steps in the user guide.'],
  'python-path':['请先将启动晴空之室的 Python 加入 PATH。','Add the Python interpreter that launches Sunroom to PATH and try again.'],
  'server-conflict':['已有不同的 sunroom_whisper 配置，请核对路径或启用状态。','A different sunroom_whisper configuration already exists. Check its path and whether it is enabled.'],
  'hook-conflict':['发现不同的晴空之室收尾钩子，请先在 Codex 中核对。','A different Sunroom Stop hook already exists. Review it in Codex first.'],
  'config-changed':['配置刚被改动，请重试。','The configuration changed during setup. Try again.'],
  'missing-crypto':['当前 Python 缺少 cryptography，请按使用手册安装后重试。','This Python installation is missing cryptography. Install it as described in the user guide, then try again.'],
  'config-error':['读取或保存项目配置失败，请检查配置格式、项目权限和聊天索引。','Could not read or save the project configuration. Check the configuration format, project permissions and local chat index.']
 };
 function connectionReply(id,result){
  if(!test||test.id!==id||test.phase!=='connect'||!dlg.open||chatId!==test.chat)return;
  if(result!=='ready'){
   finishTest(result==='configured'?['已写入项目配置。请在 Codex 设置的 Hooks 中审阅收尾钩子，从托盘退出，再用晴空之室重开并测试。','Project configured. Review the Stop hook under Hooks in Codex settings. Quit Codex from the system tray, reopen it using the Sunroom shortcut (晴空之室), and test again.']:connectionIssues[result]||connectionIssues['config-error']);return
  }
  const reason=testComposer(chatId);
  if(reason){finishTest(reason);return}
  test.phase='display';const attempt=test;
  setConnection(['已发起测试，正在等这轮回答的收尾气泡。','Test started. Waiting for the whisper bubble at the end of this reply.']);
  waitTest(180000,['尚未看到本次气泡。请核对钩子信任、工具权限，并从晴空之室重开后重试。','The test bubble did not appear. Check that the hook is trusted and the whisper tool is allowed. Reopen Codex using the Sunroom shortcut (晴空之室) and try again.']);
  close();
  testComposer(chatId,attempt.line,()=>test===attempt).then(message=>{
   if(test!==attempt||!message)return;
   if(message==='manual')setConnection(['测试消息已填入。请回到聊天，核对后点发送。','The test message is in the composer. Review it in the chat, then click Send.']);
   else finishTest(message);
   if(!dlg.open&&chatId===attempt.chat&&document.hasFocus())entry.click()
  }).catch(()=>{if(test===attempt)finishTest(['当前输入框无法发送测试消息。','The composer could not send the test message.'])});
 }
 function displayed(chat,line,isVisible){
  if(test?.phase==='display'&&test.chat===chat&&test.line===line&&isVisible())finishTest(['测试气泡已显示。','The test bubble appeared.']);
 }
 function chatPolicy(chat,value,rev){
  if(connected&&chatId===chat&&muted===value&&chatRevision===rev)return;
  if(chatId!==chat||value)finishTest('');
  connected=true;chatId=chat;muted=value;chatRevision=rev;
  if(dlg.open&&!editChat&&chatId&&!muteDirty)editChat=chatId;
  if(dlg.open&&editChat!==chatId)muteDirty=false;
  if(!dlg.open||!muteDirty){muteDraft=muted;editRevision=rev}
  onWhisper(muted?'off':saved.whisperMode,saved.whisperWorking,saved.whisperClosing);
  if(dlg.open)whisperControls()
 }
 let whisperBaseRevision=0;
 const whisperFields=['whisperMode','whisperActivity','whisperWorking','whisperClosing'];
 function whisperControls(){
  const enabled=draft.whisperMode!=='off';
  if(sample||study){
   $('#whisper-state').textContent=sample?t('离线试演 · 静音只在本页有效。','Offline preview · Mute applies only to this page.'):t('隔离试验 · 由试验入口控制。','Isolated test · Whisper settings are controlled by the test.');
  }else{
   const wanted=saved.whisperMode!=='off';
   let status=t('当前偏好为关闭','Whispers are off.');
   if(enabled!==wanted)status=t('更改尚未保存','You have unsaved changes.');
   else if(wanted){
    if(!connected)status=t('已保存开启偏好 · 桌面传话未接通','Whispers are enabled. The desktop relay is disconnected.');
    else if(!chatId)status=host.dataset.place==='appearance'
      ?t('这里可调整总开关。请从本地聊天内打开晴空之室设置来调整当前聊天。','You can turn whispers on or off here. To mute a single chat, open Sunroom settings from that chat.')
      :t('此窗口尚未确认当前本地聊天。可打开一条已有消息的本地聊天后重试。','Sunroom could not identify the current local chat. Open a local chat that already has a message and try again.');
    else if(dlg.open&&editChat!==chatId)status=t('聊天已切换 · 重新打开设置可调整静音','You switched chats. Reopen settings to mute this chat.');
    else status=muted?t('当前聊天已静音','This chat is muted.'):t('当前聊天已开启悄悄话','Whispers are on for this chat.');
   }
   $('#whisper-state').textContent=status;
  }
  const editable=sample||(!study&&revision>0);
  $('#whisper-enabled').disabled=!editable;
  $('#whisper-enabled').checked=enabled;
  for(const id of ['mode','working','closing'])$('#whisper-'+id).disabled=!editable||!enabled;
  $('#whisper-muted').disabled=!(sample||connected&&chatId&&editChat===chatId)||!enabled;
  $('#whisper-mode').value=enabled?draft.whisperMode:draft.whisperActivity;
  $('#whisper-working').checked=draft.whisperWorking;
  $('#whisper-closing').checked=draft.whisperClosing;
  $('#whisper-muted').checked=(sample||Boolean(connected&&chatId&&editChat===chatId))&&muteDraft;
 }
 $('#whisper-enabled').onchange=e=>{
  if(draft.whisperMode!=='off')draft.whisperActivity=draft.whisperMode;
  draft.whisperMode=e.target.checked?draft.whisperActivity:'off';whisperControls()
 };
 $('#whisper-mode').onchange=e=>{draft.whisperActivity=draft.whisperMode=e.target.value};
 $('#whisper-working').onchange=e=>{draft.whisperWorking=e.target.checked};
 $('#whisper-closing').onchange=e=>{draft.whisperClosing=e.target.checked};
 $('#whisper-muted').onchange=e=>{muteDraft=e.target.checked;muteDirty=true};
 $('#icon-style').onchange=e=>{draft.iconStyle=e.target.value};
 function showScene(){
  const key=previewScene($('#scene-preview'),draft.scene);
  $('#scene-caption').textContent=({dawn:t('晨曦初醒','First Light'),day:t('晴空之室','Sunroom'),sunset:t('暮色来信','Letters at Dusk'),night:t('星河入梦','Starry Dreams')}[key]||t('仅底色','Solid color'))+t(' · 明暗跟随 Codex，保存后应用',' · Light and dark modes follow Codex. Save to apply.');
 }
 $('#scene').onchange=e=>{draft.scene=e.target.value;showScene()};
 $('#scene-palette').onchange=e=>{draft.scenePalette=e.target.checked};
 function expandPreview(on){
  $('#scene-preview').parentElement.classList.toggle('large',on);
  $('#preview-scene').textContent=on?t('收起预览','Collapse preview'):t('立即预览','Preview');
  $('#preview-scene').setAttribute('aria-expanded',String(on));
 }
 $('#preview-scene').onclick=()=>{
  showScene();expandPreview($('#preview-scene').getAttribute('aria-expanded')!=='true');
  $('#scene-preview').parentElement.scrollIntoView({block:'nearest'});
 };
 function opacityControls(){
  const percent=backgroundPercent(draft.backgroundLevel,draft.backgroundOpacity);
  $('#background-level').value=draft.backgroundLevel;
  $('#background-opacity').value=String(percent);
  $('#opacity-value').value=percent+'%';
  $('#scene-preview').style.opacity=String(percent/100);
 }
 $('#background-level').onchange=e=>{draft.backgroundLevel=e.target.value;opacityControls()};
 $('#background-opacity').oninput=e=>{
  draft.backgroundLevel='custom';draft.backgroundOpacity=e.target.valueAsNumber;opacityControls();
 };
 $('#environment-motion').onchange=e=>{draft.environmentMotion=e.target.checked;$('#wind-strength').disabled=!draft.environmentMotion};
 $('#wind-strength').onchange=e=>{draft.windStrength=Number(e.target.value)};
 $('#interaction').onchange=e=>{draft.interaction=e.target.checked;preview()};
 $('#follow-pointer').onchange=e=>{draft.followPointer=e.target.checked};
 const miniToggle=$('#mini-dragon'),miniPosition=$('#mini-dragon-position'),miniPercent=$('#mini-dragon-percent');
 const miniValue=$('#mini-dragon-value');
 function miniControls(){
  miniToggle.checked=draft.miniDragon;
  miniPosition.value=draft.miniDragonPosition;
  miniPosition.disabled=!draft.miniDragon;
  miniPercent.parentElement.hidden=draft.miniDragonPosition!=='manual';
  miniPercent.disabled=!draft.miniDragon;
  miniPercent.value=String(draft.miniDragonPercent);
  miniValue.value=miniPercent.value+'%';
 }
 miniToggle.onchange=e=>{draft.miniDragon=e.target.checked;miniControls()};
 miniPosition.onchange=e=>{draft.miniDragonPosition=e.target.value;miniControls()};
 miniPercent.oninput=e=>{draft.miniDragonPercent=e.target.valueAsNumber;miniValue.value=draft.miniDragonPercent+'%'};
 $('#character-motion').onchange=e=>{draft.characterMotion=e.target.checked};
 $('#input-feedback').onchange=e=>{draft.inputFeedback=e.target.checked};
 function contextControls(){
  for(const radio of $('#context-display').querySelectorAll('input'))radio.checked=radio.value===draft.contextDisplay;
  $('#context-none').hidden=draft.contextDisplay!=='off';
  $('#context-example').hidden=draft.contextDisplay==='off';
  $('#context-example').classList.toggle('compact',draft.contextDisplay==='compact');
 }
 $('#context-display').onchange=e=>{draft.contextDisplay=e.target.value;contextControls()};
 $('#reset-room').onclick=()=>{
  draft.contextDisplay=defaults.contextDisplay;
  draft.scene=defaults.scene;draft.scenePalette=defaults.scenePalette;showScene();
  draft.backgroundLevel=defaults.backgroundLevel;draft.backgroundOpacity=defaults.backgroundOpacity;draft.inputFeedback=defaults.inputFeedback;
  draft.environmentMotion=defaults.environmentMotion;draft.windStrength=defaults.windStrength;preview();
 };
 $('#reset-dragon').onclick=()=>{
  for(const key of ['miniDragon','miniDragonPosition','miniDragonPercent','characterMotion','interaction','followPointer'])draft[key]=defaults[key];
  preview();
 };
 function preview(){
  contextControls();
  const missing=[];
  for(const k of keys){
   const row=family(draft[k]), label=$('[data-key='+k+'] span');
   if(draft[k]&&!row)missing.push(draft[k]);
   label.textContent=display(row);label.title=row?.join(' · ')||follow;
   $('[data-key='+k+']').setAttribute('aria-pressed',k===key);
   if(k!=='code')ensure(panel.ownerDocument,draft[k]);
   $('#'+k).style.fontFamily=stack(k,draft[k]);
  }
  const trial=Object.hasOwn(originals,draft.body);
  const example=draft.body==='SunroomCloudRound'&&originals[draft.body]?.[3]?t('今天窗外有朵云，悄悄藏起了半个月亮。','A cloud outside the window hides half the moon.'):trial?t('今天风有点大，快把我的刘海吹成代码了！','The wind is blowing my bangs into lines of code!'):t('窗外起风了，铃兰轻轻晃了两下。','A breeze stirs the lilies of the valley.');
  if($('#body').firstChild.data!==example)$('#body').firstChild.data=example;
  $('#ui').lastChild.data=Object.hasOwn(originals,draft.ui)?t('新建聊天　搜索　设置','New chat　Search　Settings'):t('窗边的微风','A breeze by the window');
  $('#body').style.fontSize=draft.size?draft.size+'px':'';
  $('#body').style.lineHeight=draft.leading||'';
  for(const k of ['size','leading'])$('#'+k).value=draft[k]??'';
  whisperControls();
  $('#icon-style').value=draft.iconStyle;
  $('#scene').value=draft.scene;$('#scene-palette').checked=draft.scenePalette;
  opacityControls();
  $('#environment-motion').checked=draft.environmentMotion;
  $('#wind-strength').value=String(draft.windStrength);$('#wind-strength').disabled=!draft.environmentMotion;
  $('#interaction').checked=draft.interaction;
  $('#follow-pointer').checked=draft.followPointer;
   miniControls();
  $('#follow-pointer').disabled=!draft.interaction;
  $('#character-motion').checked=draft.characterMotion;
  $('#input-feedback').checked=draft.inputFeedback;
  $('#status').textContent=error?t(...error):(pending?t('正在保存…','Saving…'):warning?t('无法读取外观偏好，已使用默认设置。','Appearance settings could not be read. Using defaults.'):'');
  let fontStatus='';
  if(missing.length)fontStatus=t('未找到 '+missing.join('、')+'，已跟随 Codex。','Font not found: '+missing.join(', ')+'. Using the Codex default.');
  else if(!families.length)fontStatus=t('本机字体列表不可用，仍可跟随 Codex。','Local fonts are unavailable. You can still use the Codex default.');
  else if([draft.ui,draft.body].some(id=>originals[id]?.[4]))fontStatus=t('云朵圆体含资源圆体补字，覆盖 GB 2312 全部 6763 个汉字。字库外使用本机字体。','Cloud Round includes supplemental glyphs for all 6,763 GB 2312 Chinese characters. Local fonts supply other missing glyphs.');
  else if(trial||Object.hasOwn(originals,draft.ui))fontStatus=t('晴空原创仍在扩字，缺字会用本机字体补齐。','Sunroom fonts are still growing. Local fonts supply missing glyphs.');
  $('#font-status').textContent=fontStatus;
  $('#language').value=draft.language;
  $('#language').disabled=!!pending;
  $('.scroll').inert=!!pending;
  for(const id of ['save','reset'])$('#'+id).disabled=!!pending;
 }
 function highlight(scroll){
  const old=list.querySelector('.current'), el=list.querySelector('[data-index="'+cursor+'"]');
  old?.classList.remove('current');
  if(!el){list.removeAttribute('aria-activedescendant');return}
  el.classList.add('current');list.setAttribute('aria-activedescendant',el.id);
  if(scroll)el.scrollIntoView({block:'nearest'});
 }
 function refresh(){
  if(stopped)return;
  preview();
  const term=search.value.trim().toLowerCase();
  const top=key==='code'?mono:preferred;
  const rank=row=>{const i=top.indexOf(row[0]);return i<0?999:i};
  const rows=families.filter(row=>row.some(n=>n.toLowerCase().includes(term))).sort((a,b)=>rank(a)-rank(b)||display(a).localeCompare(display(b),lang));
  const trials=key==='code'?[]:originalRows.filter(row=>row.some(n=>n.toLowerCase().includes(term))||t('晴空原创','Sunroom originals').toLowerCase().includes(term));
  matches=term?[...trials,...rows]:[null,...trials,...rows];
  const fragment=document.createDocumentFragment();
  let heading='';
  matches.forEach((row,i)=>{
   const original=trials.includes(row);
   const title=original?t('晴空原创 · 云朵含开放字形','Sunroom originals · Cloud Round includes open-source glyphs'):term?t('搜索结果','Search results'):!row?'':rank(row)<999?(key==='code'?t('常用等宽','Common monospace fonts'):t('常用','Common fonts')):t('全部字体','All fonts');
   if(title!==heading){
    const h=document.createElement('div');h.className='label';h.textContent=heading=title;fragment.append(h);
   }
   const el=document.createElement('div');
   el.role='option';el.id='sun-option-'+i;el.dataset.index=i;
   el.setAttribute('aria-selected',row?row.includes(draft[key]):!draft[key]);
   el.textContent=display(row);el.title=row?.join(' · ')||follow;
   if(original){
    const id=row[0];ensure(panel.ownerDocument,id,true);
    el.dataset.face=id;el.style.fontFamily=stack(key,id);
    const info=document.createElement('small');
    info.textContent=originals[id][4]?originals[id][4]+t(' 汉字 · 资源圆体补字',' Chinese characters including supplemental glyphs'):originals[id][1]+t(' 字符 · ',' characters · ')+({SunroomCloudRound:t('菜单与正文','Menus and body text'),SunroomLilyNote:t('短句','Short phrases'),SunroomHornPudding:t('标题','Headings')})[id];
    el.title=display(row)+' · '+info.textContent+t('，缺字由本机字体补上',' · Local fonts supply missing glyphs');el.append(info);
   }else if(row&&display(row)!==row[0]){
    const alias=document.createElement('small');alias.textContent=row[0];el.append(alias);
   }
   fragment.append(el);
  });
  if(!matches.length)fragment.append(t('未找到匹配的字体','No matching fonts'));
  list.replaceChildren(fragment);
  cursor=Math.max(0,matches.findIndex(row=>row?.includes(draft[key])));
  list.scrollTop=0;highlight(false);
 }
 function choose(i){
  if(i<0||i>=matches.length)return;
  cursor=i;draft[key]=matches[i]?.[0]||'';
  for(const n of list.querySelectorAll('[role=option]'))n.setAttribute('aria-selected',+n.dataset.index===i);
  preview();highlight(true);
 }
 list.onclick=e=>{const n=e.target.closest('[role=option]');if(n){list.focus({preventScroll:true});choose(+n.dataset.index)}};
 search.oninput=refresh;
 for(const el of [search,list])el.onkeydown=e=>{
  if(e.isComposing||e.keyCode===229)return;
  if(e.key==='Enter'||(el===list&&e.key===' ')){e.preventDefault();choose(cursor)}
  else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
   if(el===search&&['Home','End'].includes(e.key))return;
   e.preventDefault();
   if(el===search)list.focus();
   else cursor=Math.max(0,Math.min(matches.length-1,e.key==='Home'?0:e.key==='End'?matches.length-1:cursor+(e.key==='ArrowDown'?1:-1)));
   highlight(true);
  }
 };
 for(const btn of shadow.querySelectorAll('[data-key]'))btn.onclick=()=>{key=btn.dataset.key;search.value='';refresh();search.focus()};
 let frame=null;
 function mountPanel(){
  frame=document.createElement('iframe');
  frame.title=t('云窗外观设置','Sunroom appearance settings');
  dlg.append(frame);
  const doc=frame.contentDocument;
  if(!doc?.body){frame.remove();frame=null;return}
  doc.documentElement.lang=lang;
  doc.body.style.margin='0';
  const wrapper=doc.createElement('div');
  wrapper.toggleAttribute('dark',host.hasAttribute('dark'));
  doc.body.append(wrapper);
  const local=wrapper.attachShadow({mode:'open'}),style=doc.createElement('style');
  style.textContent=css;
  local.append(style,panel);
 }
 function applyLanguage(choice){
  const next=resolveLanguage(choice);
  if(next===lang)return;
  lang=next;host.lang=lang;renderCompatibility();
  for(const render of bindings)render();
  entry.title=t('打开晴空之室设置','Open Sunroom settings');
  entry.setAttribute('aria-label',entry.title);
  const note=$('#whisper-note');
  if(note){note.textContent=t('有一句悄悄话','New whisper');note.setAttribute('aria-label',t('查看本轮悄悄话','Read the whisper for this turn'))}
  if(frame){frame.title=t('云窗外观设置','Sunroom appearance settings');frame.contentDocument.documentElement.lang=lang}
  follow=t('跟随 Codex','Use Codex default');originalRows=localizedRows();
  for(const id of ['size','leading'])$('#'+id).options[0].text=follow;
  for(const option of $('#leading').options)if(option.value)option.text=option.value+t(' 倍','×');
  setConnection(connectionMessage);
  if(dlg.open){
   expandPreview($('#preview-scene').getAttribute('aria-expanded')==='true');
   if(!$('#pane-room').hidden)showScene();
   refresh();
  }
 }
 $('#language').onchange=e=>{draft.language=e.target.value;applyLanguage(draft.language)};
 function close(){
  mountPreview(false);
  if(test?.phase==='connect')finishTest(t('已取消本次测试。','Test canceled.'));
  expandPreview(false);
  $('#scene-preview').width=$('#scene-preview').height=0;
  if(frame){dlg.append(panel);frame.remove();frame=null}
  if(dlg.open)dlg.close();
  applyLanguage(saved.language);
  if(host.isConnected)entry.focus({preventScroll:true});
 }
 entry.onclick=()=>{
  if(dlg.open)return;
  toast.remove();
  whisperBaseRevision=revision;
  editChat=chatId;editRevision=chatRevision;muteRequest=null;muteDirty=false;
  muteDraft=muted;baseline={...saved};draft={...saved,...pending};key='body';search.value='';error='';
  applyLanguage(draft.language);dlg.showModal();mountPanel();refresh();selectTab(tabs[0]);tabs[0].focus({preventScroll:true});
 };
 $('#close').onclick=$('#cancel').onclick=close;
 dlg.oncancel=e=>{e.preventDefault();close()};
 // Handle panel shortcuts exclusively inside the settings shadow root.
 function shortcut(e){
  if(!dlg.open||e.isComposing||e.keyCode===229)return;
  const target=e.target;
  if(e.key==='Escape'&&target?.tagName!=='SELECT'){
   e.preventDefault();e.stopPropagation();close();
  }else if(e.key==='Enter'&&(target===search||target===list)){
   e.preventDefault();e.stopPropagation();choose(cursor);
  }
 }
 panel.addEventListener('keydown',shortcut,true);
 for(const event of ['keydown','keypress','keyup'])panel.addEventListener(event,e=>{
  e.stopPropagation();
  if(event==='keydown'&&e.key==='Escape'&&!e.isComposing&&e.keyCode!==229&&dlg.open){e.preventDefault();close()}
 });
 $('#reset').onclick=()=>{
  for(const k of [...keys,'size','leading'])draft[k]=defaults[k];
  search.value='';error='';refresh();
 };
 $('#save').onclick=()=>{
  if(pending)return;
  // Only submit changes. Another renderer can save different settings while this dialog is open.
  pending=Object.fromEntries(Object.keys(defaults).filter(k=>draft[k]!==baseline[k]).map(k=>[k,draft[k]]));error='';preview();
  if(!sample&&connected&&muteDirty&&editChat===chatId)
   muteRequest={chat:editChat,revision:editRevision,muted:muteDraft};
  if(sample){
   const values={...saved,...pending};
   try{
    if(!study)localStorage.setItem('sunroom.demo.v1',JSON.stringify(values));
    muted=muteDraft;receive(values,false,revision+1,true);
    if(study)window.dispatchEvent(new CustomEvent('sunroom-demo-mode',{detail:{...values,muted}}));
   }
   catch{receive(saved,warning,revision,false)}
  }else timeout=setTimeout(()=>{if(pending)receive(saved,warning,revision,false)},8000);
 };
 function receive(values,bad,rev,reply){
  revision=rev;saved={...defaults,...values};warning=bad;
  if(dlg.open&&reply==null){
   if(!whisperFields.some(k=>draft[k]!==baseline[k]))whisperBaseRevision=rev;
   for(const k of Object.keys(defaults))if(draft[k]===baseline[k])draft[k]=baseline[k]=saved[k];
  }
  if(reply!=null){
   clearTimeout(timeout);pending=null;muteRequest=null;
   if(reply==='conflict'){
    for(const k of whisperFields)draft[k]=baseline[k]=saved[k];
    whisperBaseRevision=rev;
    error=['另一窗口已更改悄悄话设置。请核对最新选择，再保存。','Whisper settings changed in another window. Review the updated choices and save again.'];
   }else{
    error=reply?'':['保存失败，已保留上次设置。请检查本机写入权限后重试。','Could not save. Your previous settings are still in use. Check local write permissions and try again.'];
    if(reply)close();
   }
  }
  applyLanguage(dlg.open?draft.language:saved.language);
  apply();
  onWhisper((sample||study||privateOutput)&&!muted?saved.whisperMode:'off',saved.whisperWorking,saved.whisperClosing);
  onIconStyle(saved.iconStyle);
  onContext(saved.contextDisplay,resolveLanguage(saved.language));
   onRoomStyle(saved.backgroundLevel,saved.backgroundOpacity,saved.inputFeedback,saved.characterMotion,saved.environmentMotion,saved.windStrength,saved.interaction,saved.followPointer,saved.scene,saved.scenePalette,saved.miniDragon,saved.miniDragonPosition,saved.miniDragonPercent);
  if(dlg.open)preview();
 }
 if(sample&&!study){
  try{
   const data=JSON.parse(localStorage.getItem('sunroom.demo.v1'));
   if(data?.version===1&&keys.every(k=>typeof data[k]==='string')&&
    (data.size===null||Number.isInteger(data.size)&&data.size>=12&&data.size<=24)&&
    (data.leading===null||typeof data.leading==='number'&&data.leading>=1.2&&data.leading<=2.4)&&
    (data.language===undefined||['auto','zh-CN','en'].includes(data.language))&&
    (data.contextDisplay===undefined||['off','compact','detailed'].includes(data.contextDisplay))&&
    (data.iconStyle===undefined||['sunroom','native'].includes(data.iconStyle))&&
    (data.backgroundLevel===undefined||['off','soft','standard','strong','custom'].includes(data.backgroundLevel))&&
    (data.backgroundOpacity===undefined||Number.isInteger(data.backgroundOpacity)&&data.backgroundOpacity>=0&&data.backgroundOpacity<=100)&&
    (data.whisperClosing===undefined||typeof data.whisperClosing==='boolean')&&
    (data.whisperActivity===undefined||['sometimes','natural','often'].includes(data.whisperActivity))&&
    (data.whisperWorking===undefined||typeof data.whisperWorking==='boolean')&&
    (data.whisperMode===undefined||['off','sometimes','natural','often'].includes(data.whisperMode))&&
    (data.scene===undefined||['auto','dawn','day','sunset','night'].includes(data.scene))&&
    (data.scenePalette===undefined||typeof data.scenePalette==='boolean')&&
    (data.interaction===undefined||typeof data.interaction==='boolean')&&
    (data.followPointer===undefined||typeof data.followPointer==='boolean')&&
    (data.environmentMotion===undefined||typeof data.environmentMotion==='boolean')&&
    (data.windStrength===undefined||[0,45,75,100].includes(data.windStrength))&&
    (data.characterMotion===undefined||typeof data.characterMotion==='boolean')&&
    (data.miniDragon===undefined||typeof data.miniDragon==='boolean')&&
     (data.miniDragonPosition===undefined||['follow','left','center','right','manual'].includes(data.miniDragonPosition))&&
     (data.miniDragonPercent===undefined||Number.isInteger(data.miniDragonPercent)&&data.miniDragonPercent>=0&&data.miniDragonPercent<=100)&&
    (data.inputFeedback===undefined||typeof data.inputFeedback==='boolean'))receive(data,false,1,null);
  }catch{warning=true}
 }
 const ids=['code-font-size','ui-font-size','code-font','font-family','content-font','mode','reduced-motion','theme'];
 function visibleSlot(node){
  if(node.closest(layoutHidden))return false;
  const rect=node.getBoundingClientRect();
  return rect.width>0&&rect.height>0&&rect.right>0&&rect.left<innerWidth&&node.checkVisibility({visibilityProperty:true});
 }
 function sync(){
  applyLanguage(dlg.open?draft.language:saved.language);
  if(saved.language==='auto')onContext(saved.contextDisplay,resolveLanguage('auto'));
  const root=document.documentElement;
  host.toggleAttribute('dark',root.matches('[data-theme=dark],.dark,[data-color-mode=dark]')||getComputedStyle(root).colorScheme==='dark');
  frame?.contentDocument?.body.firstElementChild?.toggleAttribute('dark',host.hasAttribute('dark'));
  if(dlg.open&&!$('#pane-room').hidden)opacityControls();
  const appearance=ids.flatMap(id=>[...document.querySelectorAll('#appearance-'+id+',[data-settings-search-entry="appearance-'+id+'"]')]).find(visibleSlot);
  const chat=document.querySelector('[data-sun-room]');
  let target=appearance,place='appearance';
  if(!target&&chat&&visibleSlot(chat)){
   // Reserve a row in the navigation column so the control never covers messages.
   for(const selector of ['[data-sidebar-navigation-root]','aside.app-shell-left-panel','aside[data-app-shell-left-panel-appearance]']){
    target=[...document.querySelectorAll(selector)].find(node=>node.closest('[data-sun-sidebar]')&&visibleSlot(node)&&node.clientWidth>=145&&node.clientHeight>200);
    if(target)break;
   }
   place='sidebar';
   if(!target){
    target=[...chat.querySelectorAll('[data-sun-composer] [data-composer-leading-controls]')].find(visibleSlot);
    place='compact';
   }
  }
  if(dlg.open&&host.isConnected&&chat&&!appearance&&anchor?.isConnected&&host.dataset.place!=='appearance')return;
  if(target!==anchor||!host.isConnected&&target){
   if(anchor)close();
   host.remove();anchor=target;
   if(!target)return;
   host.dataset.place=place;
   entry.id=appearance?'entry':'sun-quick';
   entry.title=t('打开晴空之室设置','Open Sunroom settings');
   entry.setAttribute('aria-label',t('打开晴空之室设置','Open Sunroom settings'));
   if(appearance)target.after(host);
   else target.append(host);
  }
 }
 function whisperAnchor(){return entry.isConnected&&entry.getClientRects().length?entry:null}
 function whisperEntry(){
  if(!whisperAnchor()||placeHidden())return null;
  const b=document.createElement('button');b.id='whisper-note';b.type='button';b.textContent=t('有一句悄悄话','New whisper');
  b.setAttribute('aria-label',t('查看本轮悄悄话','Read the whisper for this turn'));entry.before(b);return b;
 }
 function placeHidden(){return dlg.open||host.dataset.place==='appearance'}
 return {compatibility,previewMotionChanged(){previewPet?.motionChanged()},translate:t,isEditing:()=>dlg.open,anchor:whisperAnchor,whisperEntry,chatPolicy,connectionReply,displayed,
  connectionRequest:()=>test?.phase==='connect'&&dlg.open?{chat:test.chat,id:test.id}:null,
  lily:()=>{ensure(document,'SunroomLilyNote');ensure(document,'SunroomCloudRound')},sync,receive,state:()=>({revision,editing:dlg.open,saveFonts:pending,whisperBaseRevision,muteRequest,
  settingsSlot:host.isConnected&&entry.getClientRects().length?host.dataset.place:'none'}),
  stop(){stopped=true;clearTimeout(reportTimer);clearTimeout(toastTimer);toast.remove();finishTest('');for(const face of loaded.get(document)?.values()||[])if(face)document.fonts.delete(face);clearTimeout(timeout);panel.removeEventListener('keydown',shortcut,true);close();host.remove();sheet.remove()}};
})

