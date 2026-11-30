from playwright.sync_api import sync_playwright
from pathlib import Path
import json,base64,re,os,shutil
# Browser layout and state-machine integration tests. Navigation and storage are
# simulated to support environments that cannot open local URLs.
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script src="./shared/suite.js"></script>','')
html=re.sub(r'<link (?!rel="stylesheet")[^>]+>','',html)
html=html.replace('./metronome/icon-192.png','data:image/png;base64,'+base64.b64encode((root/'metronome/icon-192.png').read_bytes()).decode())
html=html.replace('</head>','<style>'+ (root/'shared/suite.css').read_text()+'</style></head>')
files={str(f.relative_to(root)):f.read_text() for f in root.rglob('*') if f.suffix in ['.js','.css']}
bootstrap='''(data)=>{
 const disk=new Map(Object.entries(data.saved));
 Object.defineProperty(window,'localStorage',{value:{get length(){return disk.size},key:i=>[...disk.keys()][i]??null,getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,String(v)),removeItem:k=>disk.delete(k)}});
 window.dumpStorage=()=>Object.fromEntries(disk);
 const append=document.head.append.bind(document.head), insert=document.head.insertBefore.bind(document.head);
 document.head.append=(...nodes)=>{for(const n of nodes){if(n.tagName==='SCRIPT'&&n.getAttribute('src')){const name=n.getAttribute('src').replace(/^\\.\\//,'');const script=document.createElement('script');script.textContent=data.files[name];append(script);queueMicrotask(()=>n.onload?.());}else append(n);}};
 document.head.insertBefore=(n,before)=>{if(n.tagName==='LINK'&&n.getAttribute('href')?.endsWith('.css')){const name=n.getAttribute('href').replace(/^\\.\\//,'');const style=document.createElement('style');style.textContent=data.files[name];const suiteStyle=document.querySelector('head style');insert(style,suiteStyle);queueMicrotask(()=>n.onload?.());return n;}return insert(n,before);};
}'''
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or shutil.which('chromium-browser'),headless=True,args=['--no-sandbox'])
 ctx=browser.new_context(viewport={'width':1440,'height':900},locale='en-US')
 errors=[]
 def open_page(saved,app='notes'):
  page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
  saved={**saved,'musik-suite-app-v1':json.dumps(app)}
  page.evaluate(bootstrap,{'saved':saved,'files':files});page.add_script_tag(content=files['shared/suite.js']);page.wait_for_selector(f'body[data-ready={app}]',timeout=10000);page.evaluate('TrainingTracker.ready');return page
 page=open_page({'note-studio-settings-v1':json.dumps({'soundEnabled':False}),'musik-suite-language-v1':json.dumps('en')})
 assert page.locator('#note-start').is_visible() and not page.locator('#score').is_visible()
 assert page.locator('#note-answer-limit').input_value()=='1.3'
 def total():return page.evaluate('TrainingTracker.summary().totalMs')
 def history():return page.evaluate('JSON.parse(localStorage.getItem("note-studio-history-v1")||"[]")')
 t0=total();page.wait_for_timeout(1200);assert total()==t0,('idle',total(),t0)
 page.locator('#note-answer-limit').fill('0.4');page.locator('#note-start').click();assert page.locator('#score').is_visible();assert page.locator('#note-answer-timer').is_visible()
 page.wait_for_selector('#note-timeout',timeout=2500);assert page.locator('#wrong').evaluate('(e)=>e.classList.contains("selected")');assert history()[-1]['result']=='timeout';assert history()[-1]['correct'] is False
 t1=total();assert 390<=t1-t0<=415,('timeout',t1,t0)
 page.wait_for_timeout(1100);assert total()==t1,('after timeout',total(),t1)
 assert len(history())==1
 page.locator('#note-stop').click();assert page.locator('#note-start').is_visible();assert not page.locator('#score').is_visible()
 page.locator('#note-answer-limit').fill('0');page.locator('#note-start').click();assert not page.locator('#note-answer-timer').is_visible();page.wait_for_timeout(1150)
 page.locator('#reveal').click();t2=total();assert 1050<=t2-t1<=1600,('unlimited reveal',t2,t1)
 page.locator('#correct').click();assert history()[-1]['correct'] is True
 page.wait_for_timeout(1150);assert total()==t2,('review wait',total(),t2)
 page.locator('#next').click();page.wait_for_timeout(350);page.locator('#note-stop').click();t3=total();assert 300<=t3-t2<=700,('stop',t3,t2)
 page.wait_for_timeout(1100);assert total()==t3
 page.locator('#note-answer-limit').fill('5');page.locator('#note-start').click();page.wait_for_timeout(250)
 page.evaluate('window.dispatchEvent(new Event("blur"))');assert page.locator('#note-start').is_visible();t4=total();page.wait_for_timeout(600);assert total()==t4
 assert len(history())==2
 saved=page.evaluate('dumpStorage()');page.close();page=open_page(saved)
 assert page.locator('#note-start').is_visible();assert page.locator('#note-answer-limit').input_value()=='5';assert len(history())==2;assert total()==t4
 for width,height in [(1440,900),(1280,720),(360,800)]:
  page.set_viewport_size({'width':width,'height':height})
  for locale in ['en','de','nl','zh-CN','zh-TW','ja','fr','it','el']:
   page.locator('#musik-language').select_option(locale);page.wait_for_timeout(40)
   assert page.locator('#note-start').inner_text() not in ['startPractice','']
   assert page.locator('#note-answer-limit').get_attribute('aria-label') not in ['answerTime','']
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),(width,locale,page.evaluate('document.documentElement.scrollWidth'))
   page.locator('#note-start').click();assert page.locator('#note-stop').is_visible();assert page.locator('#note-answer-timer').is_visible()
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),('active',width,locale,page.evaluate('document.documentElement.scrollWidth'))
   assert page.locator('#reveal').evaluate('(el)=>el.getBoundingClientRect().bottom<=innerHeight+1'),('reveal below viewport',width,locale)
   page.locator('#note-stop').click()
 page.locator('#musik-language').select_option('en')
 # pagehide interrupts, then initialize another suite view with the same simulated storage.
 page.locator('#note-start').click();page.wait_for_timeout(400);page.evaluate('window.dispatchEvent(new Event("pagehide"))');assert page.locator('#note-start').is_visible();saved=page.evaluate('dumpStorage()');t5=total();page.close();page=open_page(saved,'ear');page.wait_for_timeout(1200);assert total()==t5
 saved=page.evaluate('dumpStorage()');page.close();page=open_page(saved);assert page.locator('#note-start').is_visible();assert len(history())==2
 assert not errors,errors
 print('Browser harness checks passed (27 language/viewport combinations). Timing deltas (ms):',t1-t0,t2-t1,t3-t2,t4-t3)
 browser.close()
