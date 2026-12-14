"""Offline structural and renderer check from a new directory with only listed files."""
import argparse
import base64
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

SOURCE = Path(__file__).resolve().parents[1]


def rendering(root, edge):
    sys.path.insert(0, str(root))
    import engine
    import fontprefs
    assert engine.here == root
    faces = engine.local_faces()
    assert {key:face[:2] for key, face in faces.items()} == {
        'SunroomCloudRound': ['云朵圆体', 308],
        'SunroomLilyNote': ['铃兰手札', 70],
        'SunroomHornPudding': ['龙角布丁', 70],
    }
    assert faces['SunroomCloudRound'][4] == 6763
    supplement = root / 'sunroom-cloud-supplement.woff2'
    supplement.write_bytes(b'synthetic invalid supplement')
    assert engine.local_faces()['SunroomCloudRound'] == faces['SunroomCloudRound'][:3]
    supplement.write_bytes(base64.b64decode(faces['SunroomCloudRound'][3]))
    assert not engine.accepted('https://example.invalid/') and not engine.accepted('app://-/browser')
    assert engine.accepted('app://-/local/example') and not engine.accepted('app://other/local/example')
    assert fontprefs.read(root / 'fonts.v1.json') == (fontprefs.DEFAULT, False)
    background = base64.b64encode((root / 'window.png').read_bytes()).decode('ascii')
    assert engine.art_payload() == (background, True)
    assert 'data:image/webp;base64,' in engine.payload(sample=True)
    override = root / 'local-art.png'
    override.write_bytes(b'not an image')
    assert engine.art_payload() == (background, True)
    override.write_bytes((root / 'mascot.png').read_bytes())
    assert engine.art_payload() == (base64.b64encode(override.read_bytes()).decode('ascii'), False)
    override.unlink()
    assert engine.art_payload() == (background, True)
    (root / 'window.png').unlink()
    assert engine.art_payload()[0] and not engine.art_payload()[1]
    (root / 'placeholder.png').unlink()
    assert engine.art_payload() == ('', False)
    page = root / 'synthetic.html'
    page.write_text('''<!doctype html><meta charset="utf-8"><title>合成聊天</title>
<style>body{display:flex;height:100vh}aside{width:210px}main{width:72%;height:92vh}
article{padding:32px}footer{height:100px;width:82%;margin:90px auto}button{min-width:30px}
.footer-A8ZvKV:has([data-thread-composer-backdrop] [data-composer-body])::before{content:"";background:linear-gradient(to bottom,transparent,white)}
.footer-A8ZvKV:has([data-thread-composer-backdrop] [data-composer-body])::after{content:"";background-color:white}
[data-app-shell-surface-backing]::after{content:"";box-shadow:inset 0 0 0 1px gray}
.sticky.bg-surface{background:white}
[class~="after:from-surface"]::after{content:"";background:linear-gradient(white,transparent)}</style>
<div id="shell" style="display:contents"><aside class="app-shell-left-panel"><button aria-label="设置">设置</button></aside>
<main><div class="thread-scroll-container" data-mcp-app-scroll-host><article data-message-author-role="assistant">合成回复。𠮷，繁體，🙂。<pre>print('test')</pre></article></div>
<div class="footer-A8ZvKV absolute pointer-events-none"><div data-thread-scroll-footer="true"><div data-thread-composer-backdrop>
<footer data-composer-surface-variant="default">
<div id="footer-fade" aria-hidden="true" class="background-uNUrfY fade-AcMqqj absolute pointer-events-none from-surface" style="background-image:linear-gradient(transparent,white)"></div>
<div id="footer-fill" aria-hidden="true" class="background-uNUrfY surface-nr8PSS absolute pointer-events-none bg-surface" style="background-color:white"></div>
<div data-composer-body contenteditable="true">合成草稿</div>
<div data-composer-trailing-controls><button aria-label="发送" data-testid="send-button"><svg width="16" height="16"><path d="M0 0 L16 16"/></svg></button></div></footer></div></div></div></main></div>
<output id="result">pending</output><script>window.onerror=()=>{document.querySelector('#result').textContent='error'};
// Headless DOM dumping advances virtual timers while display frames can be suspended.
window.requestAnimationFrame=callback=>setTimeout(()=>callback(performance.now()),16);
window.cancelAnimationFrame=clearTimeout;
(async()=>{
 const result=document.querySelector('#result');
 const english=location.hash.startsWith('#en');
 document.documentElement.lang=english?'en-US':'zh-CN';
 result.textContent='starting theme';
 const port=await (PAYLOAD);
 if(!port?.view||!port?.context)throw Error('startup');
 for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
 const s=sunroom.state();
 if(!s.painted||!s.composerStyled||s.characterReady||s.environmentReady)throw Error('empty artwork fallback '+JSON.stringify(s));
 if(document.querySelectorAll('[data-sun-decor]').length!==1)throw Error('duplicate decor');
 const settingsRoot=document.querySelector('[data-sun-fonts]').shadowRoot;
 const entry=settingsRoot.querySelector('[aria-haspopup=dialog]');
 entry.click();
 const settingsDoc=settingsRoot.querySelector('iframe').contentDocument;
 let panel=settingsDoc.body.firstElementChild.shadowRoot;
 const label=(id,expected)=>{if(panel.querySelector(id).textContent!==expected)throw Error('settings label '+id)};
 label('#title',english?'Sunroom settings':'晴空之室设置');
 label('#connect-whisper',english?'Connect and test':'连接并测试');
 const selectLanguage=value=>{
  const control=panel.querySelector('#language');
  control.value=value;control.dispatchEvent(new Event('change'));
 };
 const reopen=()=>{
  entry.click();panel=settingsRoot.querySelector('iframe').contentDocument.body.firstElementChild.shadowRoot;
 };
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 // Capture only the synthetic preview's renderer to check the poses actually drawn.
 const preview=panel.querySelector('#preview-pet'),attachPreview=preview.attachShadow.bind(preview);
 let sprites;
 preview.attachShadow=init=>(sprites=attachPreview(init));
 panel.querySelector('#tab-dragon').click();
 if(panel.querySelector('#pane-dragon').hidden||!panel.querySelector('#pane-dragon #mini-dragon'))throw Error('dragon tab');
 const track=preview.parentElement;
 const play=name=>panel.querySelector('.preview-actions [data-pose="'+name+'"]').click();
 const pose=()=>sprites.querySelector('.pose.active').dataset.pose;
 const previewTravel=sprites.querySelector('#travel'),figure=sprites.querySelector('#figure');
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(location.hash.endsWith('reduced')&&!still)throw Error('reduced motion fixture');
 track.style.width='114px';
 result.textContent='loading preview images';
 async function loadedImage(image){
  if(!image.complete)await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('preview image load'))});
  if(!image.naturalWidth)throw Error('empty preview image');
 }
 for(const image of sprites.querySelectorAll('img'))await loadedImage(image);
 result.textContent='loading preview sheets';
 for(const cell of sprites.querySelectorAll('.cel')){
  const image=new Image();image.src=cell.style.backgroundImage.slice(5,-2);await loadedImage(image);
 }
 const checkPose=async(action,expected)=>{
  result.textContent='playing '+action;
  play(action);await sleep(230);
  if(preview.dataset.petState!==action||pose()!==expected)throw Error('preview pose '+action);
 };
 await checkPose('wave','wave');
 await checkPose('wave','wave');
 await checkPose('nap','sleep');
 if(!sprites.querySelector('.active .snore'))throw Error('missing nap detail');
 await checkPose('stretch','stretch');
 play('jump');await sleep(600);
 if(pose()!=='jump'||(!still&&!figure.style.transform.includes('translateY(-')))throw Error('preview jump');
 await sleep(1100);
 if(preview.dataset.petState!=='rest')throw Error('jump did not land');
 await checkPose('walk','walk');
 if(!still){
  const edge=track.clientWidth-preview.offsetLeft-preview.offsetWidth-4;
  let peak=0,turned=false;
  for(let i=0;i<60&&preview.dataset.petState==='walk';i++){
   const x=parseFloat(previewTravel.style.transform.slice(11))||0;
   if(x>edge+1)throw Error('preview walk escaped track');
   peak=Math.max(peak,x);
   turned||=peak>5&&x<peak-2;
   await sleep(100);
  }
  if(Math.abs(peak-edge)>1||!turned)throw Error('preview walk missed edge or return');
 }else{
  if(figure.style.transform||previewTravel.style.transform)throw Error('reduced motion preview moved');
  await sleep(800);
 }
 if(preview.dataset.petState!=='rest'||previewTravel.style.transform)throw Error('preview did not return to rest');
 track.style.width='';
 play('nap');panel.querySelector('#tab-room').click();
 if(preview.dataset.petState!=='rest')throw Error('preview continued on hidden tab');
 panel.querySelector('#tab-dragon').click();
 const position=panel.querySelector('#mini-dragon-position');
 if(position.selectedOptions[0].textContent!==(english?'Follow the cursor':'跟随光标'))throw Error('pet position');
 position.value='manual';position.dispatchEvent(new Event('change'));
 const slider=panel.querySelector('#mini-dragon-percent');
 if(slider.parentElement.hidden||slider.getAttribute('aria-label')!==(english?'Horizontal position':'水平位置'))throw Error('manual pet position');
 slider.value='34';slider.dispatchEvent(new Event('input'));
 selectLanguage(english?'zh-CN':'en');
 label('#tab-dragon',english?'小龙娘':'Little Dragon');
 label('#connect-whisper',english?'连接并测试':'Connect and test');
 if(panel.querySelector('#pane-dragon').hidden||position.value!=='manual'||slider.value!=='34')throw Error('language switch lost draft');
 const settingsFrame=settingsRoot.querySelector('iframe');
 settingsFrame.style.width='310px';
 const tabBar=panel.querySelector('.tabs');
 if(tabBar.scrollWidth>tabBar.clientWidth+1||!slider.getBoundingClientRect().width)throw Error('narrow dragon settings '+[tabBar.scrollWidth,tabBar.clientWidth,slider.getBoundingClientRect().width]);
 settingsFrame.style.width='';
 play('jump');panel.querySelector('#cancel').click();await sleep(300);
 if(preview.dataset.petState!=='rest'||pose()!=='rest')throw Error('preview continued after close');
 reopen();
 label('#title',english?'Sunroom settings':'晴空之室设置');
 if(panel.querySelector('#language').value!=='auto'||position.value!=='follow')throw Error('cancel language or pet changes');
 const override=english?'zh-CN':'en';
 selectLanguage(override);
 panel.querySelector('#save').click();reopen();
 label('#title',english?'晴空之室设置':'Sunroom settings');
 if(panel.querySelector('#language').value!==override||JSON.parse(localStorage.getItem('sunroom.demo.v1')).language!==override)throw Error('saved language');
 selectLanguage('auto');
 panel.querySelector('#save').click();reopen();
 panel.querySelector('#tab-fonts').click();
 label('[data-key=body] span',english?'Use Codex default':'跟随 Codex');
 panel.querySelector('#cancel').click();
 const composerBox=document.querySelector('[data-composer-surface-variant]');
 const inputBox=composerBox.querySelector('[contenteditable]');
 // Exercise the private port with synthetic chat IDs only. No rollout is opened.
 result.textContent='testing context window';
 const currentRow=document.querySelector('aside button'),reply=document.querySelector('article');
 document.querySelector('main').dataset.appShellActivePage='true';
 Object.assign(currentRow.dataset,{appActionSidebarThreadActive:'true',appActionSidebarThreadId:'local:a',appActionSidebarThreadHostId:'local'});
 Object.assign(reply.dataset,{responseUpdateThread:'a',responseUpdateTurn:'a1',responseUpdateHost:'local'});
 const meter=()=>document.querySelector('[data-sun-context]'),chip=()=>meter()?.firstChild;
 const selectDisplay=mode=>panel.querySelector('#context-display input[value='+mode+']').click();
 const openRoom=()=>{reopen();panel.querySelector('#tab-room').click()};
 const v=port.view();
 if(!v.context||!port.context('a',v.epoch,[32001,100000]))throw Error('missing current context');
 await sleep(60);
 if(chip().innerText.trim()!=='32%'||!chip().getAttribute('aria-label').includes('32,001'))throw Error('compact context');
 // Model the paired accessibility attributes placed outside a menu or image
 // preview. Keep the very same nodes across the periodic 650 ms reconciliation.
 const shell=document.querySelector('#shell');
 const kept=['[data-sun-decor]','[data-sun-icon]','[data-sun-fonts]','[data-sun-mini-girl]','[data-sun-context]']
  .map(selector=>document.querySelector(selector));
 if(kept.some(n=>!n))throw Error('missing overlay fixture');
 let detached=false;
 const removed=new MutationObserver(records=>{
  if(records.some(r=>[...r.removedNodes].some(n=>kept.includes(n))))detached=true;
 });
 removed.observe(document.body,{subtree:true,childList:true});
 for(const [role,attr,flag] of [['menu','aria-hidden','data-aria-hidden'],['dialog','aria-hidden','data-aria-hidden'],['dialog','inert','data-inert-ed']]){
  const popup=document.createElement('div');
  popup.setAttribute('role',role);popup.tabIndex=-1;
  if(role==='dialog')popup.setAttribute('aria-modal','true');
  else popup.dataset.radixMenuContent='';
  popup.style.cssText='position:fixed;inset:40px 50px auto auto;width:260px';
  popup.innerHTML='<main style="height:300px"><div data-composer-surface-variant><textarea></textarea></div></main>';
  document.body.append(popup);popup.focus();
  shell.setAttribute(flag,'true');shell.setAttribute(attr,'true');
  await sleep(720);
  const covered=port.view();
  if(covered.visible||sunroom.state().editorReady||covered.epoch!==v.epoch||chip()?.innerText.trim()!=='32%'||
     !composerBox.hasAttribute('data-sun-composer')||!shell.querySelector('[data-sun-sidebar]')||
     shell.getAttribute(attr)!=='true'||popup.querySelector('[data-sun-room],[data-sun-composer]')||
     kept.some(n=>!n.isConnected))throw Error('lost theme or exposed input under '+role+' '+attr);
  if(role==='dialog'&&getComputedStyle(kept[3]).visibility!=='hidden')throw Error('pet covers preview');
  shell.removeAttribute(attr);shell.removeAttribute(flag);popup.remove();
  await sleep(60);
  if(!port.view().visible||!sunroom.state().editorReady||port.view().epoch!==v.epoch||
     getComputedStyle(kept[3]).visibility==='hidden'||chip()?.innerText.trim()!=='32%')throw Error('overlay recovery');
 }
 removed.disconnect();
 if(detached)throw Error('overlay remounted the theme');
 chip().focus();
 if(!document.querySelector('[data-sun-context-tip]')?.textContent.includes('67,999'))throw Error('keyboard context');
 chip().blur();
 openRoom();
 label('#context-title',english?'Context window':'上下文占用');
 const opacity=panel.querySelector('#background-opacity');
 for(const n of [0,100,48]){
  opacity.value=n;opacity.dispatchEvent(new Event('input'));
  if(Number(panel.querySelector('#scene-preview').style.opacity)!==n/100)throw Error('opacity preview');
 }
 selectDisplay('off');panel.querySelector('#cancel').click();
 openRoom();
 if(panel.querySelector('#context-display input:checked').value!=='compact')throw Error('cancel context');
 if(opacity.value!=='35')throw Error('cancel opacity');
 opacity.value=48;opacity.dispatchEvent(new Event('input'));
 selectDisplay('detailed');panel.querySelector('#save').click();await sleep(60);
 if(getComputedStyle(document.querySelector('.sun-layer')).opacity!=='0.48')throw Error('save opacity');
 if(!chip().innerText.includes(english?'68k left':'剩余 68k')||JSON.parse(localStorage.getItem('sunroom.demo.v1')).contextDisplay!=='detailed')throw Error('detailed context');
 composerBox.style.width='260px';await sleep(750);
 if(chip().innerText.trim()!=='32%')throw Error('narrow context '+composerBox.offsetWidth+' '+chip().innerText);
 composerBox.style.width='';
 openRoom();selectDisplay('off');panel.querySelector('#save').click();
 if(meter()||port.view().context||port.context('a',v.epoch,[1,2]))throw Error('disabled context');
 openRoom();panel.querySelector('#reset-room').click();
 if(opacity.value!=='35')throw Error('reset opacity');
 if(!panel.querySelector('#context-display input[value=compact]').checked)throw Error('reset context');
 panel.querySelector('#save').click();
 sunroom.fonts({miniDragon:false,whisperMode:'off'},false,21,null);await sleep(80);
 const a=port.view();
 if(document.querySelector('[data-sun-mini-girl]')||!port.context('a',a.epoch,[5,10])||chip().innerText.trim()!=='50%')throw Error('context requires a pet');
 currentRow.dataset.appActionSidebarThreadId='local:b';await sleep(10);
 if(meter()||port.context('a',a.epoch,[5,10]))throw Error('conflicting sidebar');
 reply.dataset.responseUpdateThread='b';
 const b=port.view();
 const pending=english?'Pending':'待更新';
 if(!b.context||chip().innerText.trim()!==pending||port.context('a',a.epoch,[5,10]))throw Error('old chat reading');
 if(!port.context('b',b.epoch,[3,10])||!port.context('b',b.epoch,null)||chip().innerText.trim()!==pending)throw Error('compaction reset');
 chip().focus();
 const tipText=()=>document.querySelector('[data-sun-context-tip]')?.textContent;
 if(!tipText()?.includes(english?'Waiting':'正在等待')||getComputedStyle(chip()).cursor==='help')throw Error('missing pending tooltip');
 if(!port.context('b',b.epoch,'unavailable')||!tipText().includes(english?'retry':'重试'))throw Error('missing log status');
 if(!port.context('b',b.epoch,[12345,null])||!tipText().includes('12,345')||tipText().includes('%')||chip().innerText.includes('%'))throw Error('unknown limit');
 if(!port.context('b',b.epoch,[12345,20000])||!tipText().includes('62%'))throw Error('measurement recovery');
 chip().blur();
 reply.dataset.responseUpdateTurn='b2';
 if(port.context('b',b.epoch,[1,10]))throw Error('stale epoch');
 reply.removeAttribute('data-response-update-turn');
 if(port.view().contextChat!=='b'||port.view().turn)throw Error('meter requires a mounted turn');
 const pane=document.querySelector('main');
 delete pane.dataset.appShellActivePage;
 delete currentRow.dataset.appActionSidebarThreadActive;
 if(port.view().contextChat!=='b'||port.view().chat)throw Error('standalone local transcript');
 currentRow.dataset.appActionSidebarThreadActive='true';
 pane.dataset.appShellActivePage='true';
 reply.removeAttribute('data-response-update-thread');
 if(port.view().context||meter())throw Error('sidebar alone identified a chat');
 const owner='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
 currentRow.dataset.appActionSidebarThreadId='local:'+owner;
 const frameOwner=composerBox.parentElement;
 frameOwner.dataset.mapComposerConversation=owner;
 const noReply=port.view();
 if(noReply.contextChat!==owner||noReply.turn||!port.context(owner,noReply.epoch,[1,5]))throw Error('composer identity');
 const duplicateRow=currentRow.cloneNode(true);currentRow.after(duplicateRow);
 if(port.view().contextChat!==owner)throw Error('duplicate sidebar item');
 duplicateRow.dataset.appActionSidebarThreadId='local:b';
 if(port.view().contextChat||meter())throw Error('ambiguous selection');
 duplicateRow.remove();
 const extraPage=document.createElement('div');
 extraPage.dataset.appShellActivePage='true';document.body.append(extraPage);
 if(port.view().contextChat!==owner||port.view().chat)throw Error('unrelated page interfered');
 extraPage.remove();
 currentRow.dataset.appActionSidebarThreadId='local:b';
 if(port.view().context||meter()||port.context(owner,noReply.epoch,[1,5]))throw Error('composer switch leaked context');
 delete frameOwner.dataset.mapComposerConversation;
 const portal=document.createElement('div');
 portal.dataset.aboveComposerPortal='';portal.dataset.aboveComposerConversationId=owner;
 frameOwner.append(portal);
 currentRow.dataset.appActionSidebarThreadId='local:'+owner;
 portal.setAttribute('aria-hidden','true');
 if(port.view().contextChat!==owner)throw Error('composer portal identity');
 currentRow.dataset.appActionSidebarThreadHostId='remote';
 if(port.view().context||meter())throw Error('remote chat accepted');
 currentRow.dataset.appActionSidebarThreadHostId='local';
 portal.remove();
 currentRow.dataset.appActionSidebarThreadId='local:b';
 reply.dataset.responseUpdateThread='b';
 reply.dataset.responseUpdateTurn='b2';
 sunroom.fonts({miniDragon:true},false,22,null);await sleep(80);
 const mini=document.querySelector('[data-sun-mini-girl]');
 mini.style.transition='none';
 const boxRect=composerBox.getBoundingClientRect(),spriteWidth=mini.getBoundingClientRect().width;
 const start=boxRect.left+3,travel=boxRect.width-spriteWidth-6;
 const step=()=>new Promise(requestAnimationFrame);
 const miniLeft=()=>mini.getBoundingClientRect().left;
 function movePointer(x){inputBox.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:x}))}
 function checkPosition(expected){if(Math.abs(miniLeft()-expected)>1)throw Error('mini position '+miniLeft()+' expected '+expected)}
 movePointer(boxRect.right);await step();checkPosition(start+travel);
 inputBox.focus();
 document.getSelection().collapse(inputBox.firstChild,0);
 document.dispatchEvent(new Event('selectionchange'));await step();checkPosition(start);
 document.getSelection().collapse(inputBox.firstChild,inputBox.firstChild.length);
 inputBox.dispatchEvent(new Event('input',{bubbles:true}));await step();
 if(miniLeft()<=start)throw Error('mini did not follow the typing caret');
 let rev=2;
 for(const [mode,percent] of [['left',0],['center',50],['right',100],['manual',32]]){
  sunroom.fonts({miniDragonPosition:mode,miniDragonPercent:32},false,rev++,null);
  movePointer(boxRect.right);inputBox.dispatchEvent(new Event('input',{bubbles:true}));
  await step();checkPosition(start+travel*percent/100);
 }
 sunroom.fonts({miniDragonPosition:'follow'},false,rev++,null);
 movePointer(boxRect.left);await step();checkPosition(start);
 inputBox.blur();
 const footerFade=document.querySelector('#footer-fade'),footerFill=document.querySelector('#footer-fill');
 const footer=document.querySelector('.footer-A8ZvKV');
 if(getComputedStyle(footerFade).backgroundImage!=='none'||getComputedStyle(footerFill).backgroundColor!=='rgba(0, 0, 0, 0)')
  throw Error('native footer covers the theme');
 if(getComputedStyle(footer,'::before').backgroundImage!=='none'||getComputedStyle(footer,'::after').backgroundColor!=='rgba(0, 0, 0, 0)')
  throw Error('anchored composer footer covers the theme');
 if(getComputedStyle(document.querySelector('.thread-scroll-container')).maskImage==='none')throw Error('transcript top fade missing');
 if(getComputedStyle(footerFill.parentElement).backgroundImage==='none')throw Error('composer lost its own surface');
 // Replace one region at a time, as a new Codex build or page transition could.
 const sidebar=document.querySelector('aside.app-shell-left-panel');
 sidebar.firstElementChild.dataset.sidebarDestination='settings';
 const notice=()=>document.querySelector('[data-sun-compat-notice]');
 const confirmRegion=async(which)=>{
  result.textContent='testing '+which;
  await sleep(2600);
  const title={composer:english?'composer':'输入框',sidebar:english?'sidebar':'侧栏',both:english?'composer and sidebar':'输入框和侧栏'}[which];
  if(!notice()?.textContent.includes(title))throw Error('missing compatibility notice for '+which);
  if(!document.querySelector('main[data-sun-room] [data-sun-decor]'))throw Error('wallpaper lost during fallback');
 };
 composerBox.removeAttribute('data-composer-surface-variant');
 await confirmRegion('composer');
 if(sunroom.state().composerStyled||sunroom.state().editorReady||document.querySelector('[data-sun-mini-girl]')||meter()||
    getComputedStyle(footerFill).backgroundColor!=='rgb(255, 255, 255)'||getComputedStyle(sidebar).backgroundImage==='none')
  throw Error('composer fallback crossed region boundary');
 reopen();
 if(panel.querySelector('#compat-status').hidden||notice())throw Error('compatibility status in settings');
 panel.querySelector('#cancel').click();
 sidebar.classList.remove('app-shell-left-panel');
 await confirmRegion('both');
 if(getComputedStyle(sidebar).backgroundImage!=='none'||sidebar.hasAttribute('data-sun-sidebar'))throw Error('sidebar kept theme');
 composerBox.dataset.composerSurfaceVariant='default';
 await confirmRegion('sidebar');
 if(!sunroom.state().composerStyled||!document.querySelector('[data-sun-mini-girl]')||meter())throw Error('composer failed to recover independently');
 sidebar.classList.add('app-shell-left-panel');await sleep(800);
 if(notice()||!sidebar.hasAttribute('data-sun-sidebar')||!meter())throw Error('sidebar did not recover');
 const duplicate=inputBox.cloneNode(false);
 inputBox.after(duplicate);await sleep(100);
 if(sunroom.state().composerStyled)throw Error('ambiguous editors styled');
 duplicate.remove();await sleep(900);
 if(notice()||!sunroom.state().editorReady)throw Error('transient layout change did not recover quietly');
 // Plain hiding and actual navigation must still retire inactive controls.
 for(const [name,value] of [['aria-hidden','true'],['inert',''],['hidden',''],['data-app-shell-active-page','false']]){
  shell.setAttribute(name,value);await sleep(35);
  if(sunroom.state().active||meter()||document.querySelector('[data-sun-decor]'))throw Error('inactive page styled '+name);
  shell.removeAttribute(name);
  document.dispatchEvent(new Event('visibilitychange'));await sleep(35);
  if(!sunroom.state().editorReady)throw Error('page recovery '+name);
 }
 sidebar.hidden=true;await sleep(2600);
 if(notice()||!port.view().visible)throw Error('collapsed sidebar interfered with active chat');
 sidebar.hidden=false;await sleep(800);
 const frame=document.createElement('div');
 frame.dataset.appShellFrame='';
 frame.dataset.appShellApplicationMenuBar='true';
 frame.style.cssText='position:fixed;inset:36px 0 0';
 frame.innerHTML='<nav data-app-navigation-rail style="position:absolute;inset:8px auto 0 0;width:60px"></nav><div data-app-shell-workspace style="position:absolute;inset:0 0 0 60px"><div data-app-shell-surface-backing style="position:absolute;inset:0;background:#fff"></div></div>';
 const rail=frame.firstElementChild,workspace=frame.lastElementChild,backing=workspace.firstElementChild;
 const chat=document.querySelector('main');
 chat.style.cssText='position:absolute;inset:8px 0 0;width:auto;height:auto';
 const toolbar=document.createElement('header');
 toolbar.dataset.appShellMainTitlebar='';
 toolbar.style.cssText='position:absolute;inset:0 0 auto;height:40px';
 workspace.append(chat,toolbar);document.body.append(frame);
 document.dispatchEvent(new Event('visibilitychange'));
 const stage=backing.querySelector('[data-sun-decor]');
 if(!stage||stage.getBoundingClientRect().top!==rail.getBoundingClientRect().top)throw Error('workspace top misaligned with rail');
 if(getComputedStyle(backing).backgroundColor!=='rgba(0, 0, 0, 0)'||getComputedStyle(backing,'::after').boxShadow!=='none')
  throw Error('workspace border or exposed backing');
 const settings=document.createElement('div');
 settings.dataset.settingsPanel='';
 settings.style.cssText=chat.style.cssText+';background:white';
 settings.innerHTML='<div class="sticky bg-surface after:from-surface"><div role="group"><button aria-pressed="true">概览</button><button aria-pressed="false">分析</button></div></div><div class="rounded-2xl ring-border-subtle" style="background-color:var(--color-background-panel,white)"><progress value="79" max="100"></progress></div>';
 chat.replaceWith(settings);
 document.dispatchEvent(new Event('visibilitychange'));
 if(!stage.hasAttribute('data-sun-page-decor')||!settings.hasAttribute('data-sun-room')||sunroom.state().editorReady)
  throw Error('shell theme unavailable outside chat');
 const tabs=settings.firstElementChild,card=settings.lastElementChild,progress=card.firstElementChild;
 const lightCard=getComputedStyle(card).backgroundColor;
 if(lightCard==='rgb(255, 255, 255)'||getComputedStyle(tabs).backgroundColor!==lightCard||
    getComputedStyle(tabs,'::after').backgroundImage!=='none'||progress.value!==79)
  throw Error('usage surfaces did not adopt the light palette');
 document.documentElement.setAttribute('data-theme','dark');
 document.dispatchEvent(new Event('visibilitychange'));
 if(getComputedStyle(card).backgroundColor===lightCard||!tabs.querySelector('button[aria-pressed=true]'))
  throw Error('usage surfaces did not adopt the dark palette');
 function checkSharedBackground(host){
  const surface=getComputedStyle(host);
  if(surface.backgroundImage!=='none'||surface.backgroundColor!=='rgba(0, 0, 0, 0)'||
     getComputedStyle(stage).backgroundImage==='none')throw Error('shared wallpaper hidden behind '+host.tagName);
 }
 checkSharedBackground(settings);
 if(!getComputedStyle(toolbar).backgroundImage.includes('linear-gradient'))throw Error('dark toolbar mist missing');
 settings.replaceWith(chat);
 document.dispatchEvent(new Event('visibilitychange'));
 if(stage.hasAttribute('data-sun-page-decor')||!sunroom.state().editorReady)throw Error('chat theme did not resume');
 checkSharedBackground(chat);
 // The current shell paints its header fade in a sibling of the chat content.
 const shellFade=document.createElement('div'),otherPane=document.createElement('section');
 shellFade.setAttribute('aria-hidden','true');shellFade.dataset.appShellFade='';
 shellFade.style.backgroundImage='linear-gradient(to bottom, #171717, transparent)';
 const otherFade=shellFade.cloneNode();otherPane.append(otherFade);workspace.append(otherPane);
 chat.before(shellFade);
 if(getComputedStyle(shellFade).backgroundImage!=='none'||getComputedStyle(otherFade).backgroundImage==='none')
  throw Error('shell title fade not scoped to themed chat');
 const innerFade=shellFade.cloneNode();chat.insertBefore(innerFade,chat.querySelector('.thread-scroll-container'));
 if(getComputedStyle(innerFade).backgroundImage!=='none')throw Error('nested title fade covers chat');
 const draft=chat.querySelector('[contenteditable]'),composer=draft.closest('[data-sun-composer]');
 const idleShadow=getComputedStyle(composer).boxShadow;
 draft.focus();
 if(getComputedStyle(composer).boxShadow===idleShadow||getComputedStyle(composer).backgroundImage==='none')
  throw Error('dark composer surface or focus ring missing');
 if(getComputedStyle(footer,'::before').backgroundImage!=='none'||getComputedStyle(footer,'::after').backgroundColor!=='rgba(0, 0, 0, 0)')
  throw Error('dark footer covers shared wallpaper');
 document.documentElement.removeAttribute('data-theme');
 document.dispatchEvent(new Event('visibilitychange'));
 checkSharedBackground(chat);
 if(getComputedStyle(toolbar).backgroundImage!=='none')throw Error('dark mist leaked into light toolbar');
 // The new-chat scroller lives below the titlebar inside a split main surface.
 const mainSurface=document.createElement('main'),split=document.createElement('div');
 mainSurface.dataset.appShellMainSurface='default';
 mainSurface.style.cssText='position:absolute;inset:8px 0 0;width:auto;height:auto;isolation:isolate';
 split.dataset.appShellWorkspaceLayout='split';split.style.cssText='position:absolute;inset:46px 180px 0 0';
 chat.replaceWith(mainSurface);mainSurface.append(split);split.append(chat);
 chat.classList.add('[container-name:home-main-content]');chat.style.inset='0';
 for(const theme of ['dark','light']){
  document.documentElement.setAttribute('data-theme',theme);
  document.dispatchEvent(new Event('visibilitychange'));
  const canvas=stage.getBoundingClientRect(),pane=chat.getBoundingClientRect();
  if(stage.parentElement!==mainSurface||Math.abs(canvas.top-mainSurface.getBoundingClientRect().top)>1||
     Math.abs(canvas.right-pane.right)>1||pane.top-canvas.top<45)throw Error('new-chat header or split bounds');
  checkSharedBackground(chat);
 }
 // An ordinary split chat still owns its own background.
 chat.classList.remove('[container-name:home-main-content]');
 document.dispatchEvent(new Event('visibilitychange'));
 if(stage.parentElement!==chat||chat.hasAttribute('data-sun-wallpaper-path'))throw Error('split wallpaper leaked');
 sessionStorage.clear();sunroom.stop();
 if(getComputedStyle(shellFade).backgroundImage==='none'||getComputedStyle(innerFade).backgroundImage==='none')
  throw Error('native title fade was not restored');
 if(document.querySelector('[data-sun-decor],[data-sun-active],[data-sun-mini-girl],[data-sun-context],[data-sun-context-tip]'))throw Error('theme residue');
 if(getComputedStyle(footerFade).backgroundImage==='none'||getComputedStyle(footerFill).backgroundColor!=='rgb(255, 255, 255)')
  throw Error('native footer was not restored');
 if(getComputedStyle(footer,'::before').backgroundImage==='none'||getComputedStyle(footer,'::after').backgroundColor!=='rgb(255, 255, 255)')
  throw Error('anchored footer was not restored');
 if(document.querySelector('button[aria-label="发送"]').textContent!=='')throw Error('native control changed');
 result.textContent='passed';
})().catch(e=>{document.querySelector('#result').textContent=e.message});</script>'''.replace('PAYLOAD',engine.payload(sample=True,private_output=True)), 'utf8')
    if not edge:
        print('PASS source, artwork handling and payload. Renderer skipped without --edge.')
        return
    for locale in ('en', 'zh', 'en-reduced'):
        output = subprocess.run([str(edge), '--headless=new', '--disable-gpu', '--no-first-run',
                                 *(['--force-prefers-reduced-motion'] if locale.endswith('reduced') else []),
                                 '--disable-background-networking', '--proxy-server=http://127.0.0.1:1',
                                 '--user-data-dir='+str(root/'edge'), '--timeout=32000', '--virtual-time-budget=30000',
                                 '--window-size=1270,820', '--dump-dom', page.as_uri()+'#'+locale], capture_output=True, timeout=35)
        if output.returncode != 0 or b'<output id="result">passed</output>' not in output.stdout:
            import re
            match = re.search(rb'<output id="result">([^<]{0,180})', output.stdout)
            raise RuntimeError(f'Isolated {locale} renderer failed: {output.returncode}, {match.group(1) if match else None}')
    print('PASS isolated Edge: bilingual settings, context meter, chat switches, five preview actions, reduced motion, menu and preview overlays, scoped native fallbacks and recovery.')


def main(edge):
    with tempfile.TemporaryDirectory(prefix='sunroom-offline-', ignore_cleanup_errors=True) as tmp:
        path = Path(tmp) / '全新环境 有空格'
        path.mkdir()
        manifest = json.loads((SOURCE / 'runtime.json').read_bytes())
        for name in manifest['files']:
            shutil.copyfile(SOURCE / name, path / name)
            if name.endswith('.py'):
                compile((path/name).read_text('utf-8-sig'), name, 'exec')
        rendering(path, edge)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--edge', type=Path)
    main(p.parse_args().edge)
