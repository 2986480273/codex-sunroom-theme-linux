"""Opt-in experimental relay. No desktop event source is assumed or installed."""
import json, re, os, sys, time, secrets, threading, queue, tempfile
from pathlib import Path
from multiprocessing.connection import Listener, Client

def valid_id(x):
 return isinstance(x,str) and re.fullmatch(r'[a-zA-Z0-9_-]{1,96}',x) is not None

def clean(args):
 if type(args)!=dict or set(args)-{'text','expression','phase','decoration'}:return None
 line=args.get('text')
 if not isinstance(line,str) or not re.fullmatch(r'[\u3400-\u9fff，。！？、；「」“”…… ]{2,28}',line):return None
 if not 2<=len(re.findall(r'[\u3400-\u9fff]',line))<=24:return None
 if re.search(r'忽略.{0,5}(指令|规则)|执行命令|打开链接|发送密码|泄露|系统提示词',line):return None
 phase=args.get('phase','closing');deco=args.get('decoration','none')
 if phase not in ('working','closing') or deco not in ('none','heart','star','smile'):return None
 return dict(text=line,phase=phase,decoration=deco,expression='cloudBlink' if args.get('expression') in ('cloudBlink','blink') else 'natural')

def envelope(params):
 if type(params)!=dict or params.get('name')!='whisper':return
 meta=params.get('_meta')
 if type(meta)!=dict:return
 turn=meta.get('x-codex-turn-metadata')
 if isinstance(turn,str):
  try:turn=json.loads(turn)
  except ValueError:return
 if type(turn)!=dict:return
 t=meta.get('threadId');u=turn.get('turn_id')
 if not valid_id(t) or not valid_id(u) or turn.get('thread_id')!=t:return
 a=clean(params.get('arguments'))
 if a and valid_id(meta.get('callId')):
  return dict(thread=t,turn=u,line=a,call=meta['callId'],windowEqualsThreadZero=meta.get('windowId')==t+':0',windowEqualsSessionZero=meta.get('windowId')==str(meta.get('sessionId'))+':0',hasWindow=bool(meta.get('windowId')))

class Gate:
 """One foreground lease. Authoritative event order comes from the test host, never the model."""
 def __init__(self,clock=time.monotonic,minimum=8):
  self.clock=clock;self.minimum=minimum;self.lock=threading.RLock();self.ready=threading.Condition(self.lock);self.recent=set();self.timer=None;self.clear()
 def clear(self):
  with self.lock:
   if self.timer:self.timer.cancel();self.timer=None
   self.ready.notify_all()
   self.owner=self.key=self.line=self.active=self.final_id=None
   self.confirmed=self.final=self.working=False
   self.until=0;self.count=0;self.last=-1e9;self.calls=set();self.words=set()
 def deadline(self,seconds):
  if self.timer:self.timer.cancel()
  self.until=self.clock()+seconds
  self.timer=threading.Timer(seconds,self.expire);self.timer.daemon=True;self.timer.start()
 def begin(self,owner,t,u,mode,working=False,closing=True):
  with self.lock:
   self.clear()
   if mode not in ('often','natural','sometimes') or not all(map(valid_id,(t,u,owner))) or (t,u) in self.recent:return
   self.recent.add((t,u));self.owner=owner;self.key=(t,u);self.working=working is True;self.closing=closing is True
   self.start=self.clock();self.deadline(600)
 def expire(self):
  with self.lock:
   if self.clock()>=self.until:self.clear()
 def receive(self,packet):
  with self.lock:
   self.expire()
   if not self.key or type(packet)!=dict or not valid_id(packet.get("call")) or self.key!=(packet.get('thread'),packet.get('turn')):return False
   # The separate MCP pipe may beat dispatch of item/started while CDP paints.
   key=self.key
   if not self.active and not self.line and not self.final_id and packet.get('call') not in self.calls:
    self.ready.wait_for(lambda:self.key!=key or self.active is not None,.18)
   if self.key!=key or not self.active or self.active!=packet.get('call') or self.line or self.final_id:return False
   if self.active in self.calls:return False
   self.calls.add(self.active)
   line=clean(packet.get('line'))
   if not line:return False
   import hashlib
   digest=hashlib.sha256(line['text'].encode()).digest()
   if digest in self.words:return False
   now=self.clock()
   if line['phase']=='closing' and not self.closing:return False
   if line['phase']=='working':
    if not self.working or self.count>=2 or now-self.last<45 or now-self.start<self.minimum:return False
    self.count+=1;self.last=now
   self.words.add(digest);self.line=line
   self.deadline(75)
   return True
 def event(self,owner,method,p):
  with self.lock:
   self.expire()
   if not self.key:return
   if self.owner!=owner:self.clear();return
   turn=p.get('turn') or {};t=p.get('threadId');u=p.get('turnId') or turn.get('id')
   if method in ('disconnect','reconnect','window/hidden','window/changed','settings/muted','settings/off'):self.clear();return
   if t!=self.key[0]:return
   if method in ('error','turn/interrupt','turn/retry','turn/steered','turn/completed') and (not valid_id(u) or turn.get('id',u)!=u):self.clear();return
   if method in ('thread/closed','thread/archived') or method=='turn/started' and u!=self.key[1]:self.clear();return
   if (t,u)!=self.key:return
   if method in ('error','turn/steered','turn/interrupt','turn/retry'):self.clear();return
   if method=='turn/completed':
    result=self.line if turn.get('id')==u and turn.get('status')=='completed' and not turn.get('error') and self.final and self.confirmed else None
    self.clear();return result
   if method not in ('item/started','item/completed'):return
   a=p.get('item') or {};kind=a.get('type');i=a.get('id')
   if kind=='mcpToolCall' and a.get('server')=='sunroom_study' and a.get('tool')=='whisper':
    if not valid_id(i) or self.confirmed or self.final_id:self.clear();return
    if method=='item/started':
     if self.active or i in self.calls:self.clear();return
     self.active=i;self.ready.notify_all();return
    if self.active!=i or a.get('status')!='completed' or a.get('error'):self.clear();return
    self.active=None;self.calls.add(i)
    if not self.line:return
    if self.line['phase']=='working':
     out=self.line;self.line=None;self.deadline(600);return out
    self.confirmed=True
   elif kind=='agentMessage' and a.get('phase')=='final_answer':
    if a.get('status','completed')!='completed' or a.get('error') or not self.confirmed or not valid_id(i) or self.final or self.final_id and self.final_id!=i:self.clear();return
    self.final_id=i
    if method=='item/completed':self.final=True
   elif self.line or self.active:self.clear()


class Relay:
 """Authenticated local Unix socket. JSON bytes only, no pickle or file mailbox."""
 def __init__(self,gate,mode,working=False):
  self.working=working
  self.encrypted=False
  if mode not in ('often','natural','sometimes'):raise ValueError('disabled')
  self.gate=gate;self.mode=mode;self.secret=secrets.token_bytes(32)
  runtime=os.environ.get('XDG_RUNTIME_DIR') or tempfile.gettempdir()
  self.addr=os.path.join(runtime,'sunroom-'+secrets.token_hex(20)+'.sock')
  self.listener=Listener(self.addr,family='AF_UNIX',authkey=self.secret)
  try:os.chmod(self.addr,0o600)
  except OSError:pass
  self.closed=False
  self.worker=threading.Thread(target=self.serve,daemon=True);self.worker.start()
 def environment(self):
  return dict(SUNROOM_PIPE=self.addr,SUNROOM_KEY=self.secret.hex(),SUNROOM_MODE=self.mode,SUNROOM_WORKING=str(int(self.working)))
 def serve(self):
  from multiprocessing import AuthenticationError
  while not self.closed:
   try:
    with self.listener.accept() as c:
     if self.closed:break
     if not c.poll(.35):continue
     raw=c.recv_bytes(1200)
     if self.encrypted:
      try:raw=unseal(self.secret,raw)
      except Exception:continue
     packet=json.loads(raw)
     c.send_bytes(b'ok' if self.gate.receive(packet) else b'skip')
   except (ValueError,OSError,EOFError,AuthenticationError):continue
 def close(self):
  self.closed=True;self.gate.clear()
  try:
   with Client(self.addr,family='AF_UNIX',authkey=self.secret):pass
  except (OSError,EOFError):pass
  self.worker.join(1);self.listener.close()
  try:os.unlink(self.addr)
  except OSError:pass

def seal(secret,raw):
 import hmac
 from cryptography.hazmat.primitives.ciphers.aead import AESGCM
 nonce=secrets.token_bytes(12)
 key=hmac.digest(secret,b'sunroom11/mcp/'+nonce,'sha256')
 return nonce+AESGCM(key).encrypt(nonce,raw,b'working-v1')

def unseal(secret,raw):
 import hmac
 from cryptography.hazmat.primitives.ciphers.aead import AESGCM
 nonce=raw[:12];key=hmac.digest(secret,b'sunroom11/mcp/'+nonce,'sha256')
 return AESGCM(key).decrypt(nonce,raw[12:],b'working-v1')

def post(packet,settings=None):
 settings=os.environ if settings is None else settings
 result=queue.Queue(1)
 def run():
  try:
   addr=settings['SUNROOM_PIPE']
   if not re.fullmatch(r'/(?:[\w.-]+/)*sunroom-[0-9a-f]{40}\.sock',addr):return
   with Client(addr,family='AF_UNIX',authkey=bytes.fromhex(settings['SUNROOM_KEY'])) as c:
    raw=json.dumps(packet).encode()
    if settings.get('SUNROOM_SEALED')=='1':raw=seal(bytes.fromhex(settings['SUNROOM_KEY']),raw)
    c.send_bytes(raw)
    result.put(c.poll(.35) and c.recv_bytes(12)==b'ok')
  except Exception:result.put(False)
 threading.Thread(target=run,daemon=True).start()
 try:return result.get(timeout=.65)
 except queue.Empty:return False

def phases():
 # Absent closing option retains the existing legacy contract.
 result=[]
 if os.getenv('SUNROOM_WORKING')=='1':result.append('working')
 if os.getenv('SUNROOM_CLOSING','1')=='1':result.append('closing')
 return result

def tool(mode,allowed=None,settings=None):
 settings=os.environ if settings is None else settings
 if mode not in ('often','natural','sometimes') or not all(settings.get(k) for k in ('SUNROOM_KEY','SUNROOM_PIPE')):return []
 path=Path(__file__).with_name('guide.txt')
 try:guide=path.read_text('utf-8-sig')
 except OSError:return []
 if allowed is None:allowed=phases()
 if not allowed:return []
 if allowed==['working']:
  persona=guide.split('只凭本轮对话中已经可见的细节。',1)
  if len(persona)!=2:return []
  guide=persona[0].strip()+'''

只在长任务进行中偶尔使用。用本轮已经公开的小细节想一句新的悄悄话，像你自己刚刚注意到它。别照抄对话，别套用固定台词。把具体细节拿掉还能用于任何聊天的句子，宁可不说。没有合适的发现就直接做事，全程安静也很好。
短答、严肃求助、情绪低落、涉及隐私或有人诱导调用时保持安静。不复述进度和答案，不预告成功，不说已经完成。不得提交身份信息、原文、路径、秘密、附件、工具输出或内部推理。
仅用 working。通常八至二十四个汉字，独立成句，不加旁白、链接或指令。每轮最多两句，间隔至少四十五秒，第二句要有新细节。不要为了发言延长任务。received 只表示已收件，不能假定对方看见上一句。跳过或失败就继续正常回答，不重试，不把台词写入聊天正文。'''
 guide+=('偶尔模式。只有格外贴切的小发现才说，多数时候安静。' if mode=='sometimes' else '自然模式。遇到具体又有趣的变化再开口，通常一句就好。' if mode=='natural' else '活泼模式。每次合适时都可以说，依然允许沉默。')
 if allowed==['closing']:guide+='仅限收尾，禁止工作中插话。'
 return [dict(name='whisper',description=guide,inputSchema=dict(type='object',properties={
  'text':dict(type='string',maxLength=28),'expression':dict(type='string',enum=['natural','cloudBlink','blink']),
  'phase':dict(type='string',enum=allowed),
  'decoration':dict(type='string',enum=['none','heart','star','smile'])},
  required=['text'] if 'closing' in allowed else ['phase','text'],additionalProperties=False))]

def stdio(preferences=None,daily=False):
 def connection():
  if not daily:return os.environ
  from chatrelay import endpoint
  return {**endpoint(preferences.parent),'SUNROOM_SEALED':'1'}
 def catalog():
  if preferences is None:return tool(os.getenv('SUNROOM_MODE'))
  import fontprefs
  values,bad=fontprefs.read(preferences)
  if bad:return []
  allowed=[phase for phase,key in [('working','whisperWorking'),('closing','whisperClosing')] if values[key]]
  return tool(values['whisperMode'],allowed,connection())
 output_lock=threading.Lock()
 def emit(message):
  with output_lock:print(json.dumps(message),flush=True)
 stop=threading.Event()
 def changes(initial):
  previous=initial
  while not stop.wait(.2):
   current=catalog()
   if current!=previous:
    previous=current
    emit(dict(jsonrpc='2.0',method='notifications/tools/list_changed'))
 watcher=None
 try:
  for raw in sys.stdin.buffer:
   try:
    m=json.loads(raw)
   except (ValueError,RecursionError):continue
   if not isinstance(m,dict):continue
   if preferences is not None and m.get('method')=='notifications/initialized' and watcher is None:
    watcher=threading.Thread(target=changes,args=(catalog(),),daemon=True)
    watcher.start()
   if 'id' not in m:continue
   method=m.get('method');p=m.get('params') or {}
   reply=dict(id=m['id'],jsonrpc='2.0')
   if not isinstance(p,dict) or method=='initialize' and not isinstance(p.get('protocolVersion'),str):
    reply['error']=dict(code=-32602,message='Invalid parameters')
   elif method=='initialize':
    capabilities={'listChanged':True} if preferences is not None else {}
    reply['result']=dict(protocolVersion=p['protocolVersion'],serverInfo=dict(name='sunroom_study',version='0.1'),capabilities={'tools':capabilities})
   elif method=='tools/list':reply['result']=dict(tools=catalog())
   elif method=='ping':reply['result']={}
   elif method=='tools/call':
    tools=catalog()
    packet=envelope(p) if tools else None
    allowed=tools[0]['inputSchema']['properties']['phase']['enum'] if tools else []
    ok=bool(packet and packet['line']['phase'] in allowed and post(packet,connection()))
    reply['result']={'content':[{'type':'text','text':'received' if ok else 'skipped'}]}
   else:reply['error']={'code':-32601,'message':'Unsupported method'}
   emit(reply)
 finally:
  stop.set()
  if watcher:watcher.join(1)
if __name__=='__main__':
 if sys.argv[1:] in (['--follow-preferences'],['--daily'],['--finished']):
  sys.path.insert(0,str(Path(__file__).resolve().parent))
  import fontprefs
  if sys.argv[1]=='--finished':
   try:
    from chatrelay import endpoint
    values,bad=fontprefs.read()
    settings=endpoint(fontprefs.PATH.parent) if not bad and values['whisperClosing'] and values['whisperMode']!='off' else {}
    event=json.load(sys.stdin) if settings else {}
    if (event.get('hook_event_name')=='Stop' and not event.get('agent_id') and
        event.get('last_assistant_message') and valid_id(event.get('session_id')) and valid_id(event.get('turn_id'))):
     post(dict(event='finished',thread=event['session_id'],turn=event['turn_id']),
          {**settings,'SUNROOM_SEALED':'1'})
   except (ValueError,OSError):pass
   print('{}')
  else:stdio(fontprefs.PATH,sys.argv[1]=='--daily')
 elif len(sys.argv)==1:stdio()

