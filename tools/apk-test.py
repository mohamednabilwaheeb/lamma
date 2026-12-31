# تجربة التطبيق على موبايل أندرويد وهمي: تثبيت، فتح، عمل غرفة، صلاحية الكاميرا، زرار الرجوع
import subprocess as sp,time,re,os,html
O='/tmp/o';os.makedirs(O,exist_ok=True)
def adb(*a,t=60):
    try:return sp.run(['adb',*a],capture_output=True,timeout=t).stdout
    except Exception as e:return str(e).encode()
def shot(n):open(f'{O}/{n}.png','wb').write(adb('exec-out','screencap','-p'))
def nodes():
    adb('shell','uiautomator','dump','/sdcard/u.xml');x=adb('shell','cat','/sdcard/u.xml').decode('utf8','ignore')
    r=[]
    for m in re.findall(r'<node [^>]*>',x):
        g=lambda k:html.unescape((re.search(k+r'="([^"]*)"',m) or [0,''])[1]);b=list(map(int,re.findall(r'\d+',g('bounds'))));r.append((g('text') or g('content-desc'),g('class'),b,g('resource-id')))
    return r
def tap(p,wait=2,tries=6):
    for _ in range(tries):
        for t,c,b,i in nodes():
            if len(b)==4 and (re.search(p,t) or re.search(p,i)):
                adb('shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2));time.sleep(wait);print('tap',p,'->',t,flush=True);return True
        time.sleep(3)
    print('NOT FOUND',p,[n[0] for n in nodes() if n[0]][:25],flush=True);return False
adb('shell','settings','put','global','hide_error_dialogs','1');adb('shell','settings','put','secure','show_ime_with_hard_keyboard','0')
print(adb('install','-r','lamma.apk',t=120).decode());adb('logcat','-c')
adb('shell','am','start','-n','com.mohamednabil.lamma/.MainActivity');time.sleep(25)
for _ in range(4):
    if any(n[0]=='Wait' for n in nodes()):tap('^Wait$',2,1)
    adb('shell','am','start','-n','com.mohamednabil.lamma/.MainActivity');time.sleep(8)
    if any('أصحابك' in n[0] or 'لمّة' in n[0] for n in nodes()):break
shot('1-open')
print([n[0] for n in nodes() if n[0]][:20],flush=True)
tap('اخفيني');tap('^name$|اسمك في اللعبة',1);adb('shell','input','text','test');adb('shell','input','keyevent','66');time.sleep(1);shot('2-name')
adb('shell','input','keyevent','111');time.sleep(1)
tap('اعمل غرفة',4);shot('3-perm')
for _ in range(2):tap('While using|Only this time|Allow$|ALLOW',3,3)
time.sleep(8);shot('4-room');tap('^بادل',12);print('start btn',[n for n in nodes() if 'ابدأ اللعب' in n[0]],flush=True);adb('shell','input','tap','540','2221');time.sleep(28);shot('5-game');adb('shell','input','swipe','270','1900','270','1700','2500');shot('5b-move');adb('shell','input','swipe','920','2000','900','2000','900');shot('5c-fire')
adb('shell','input','keyevent','4');time.sleep(2);shot('6-back')
adb('shell','input','keyevent','4');time.sleep(1)
adb('shell','input','keyevent','3');time.sleep(2);adb('shell','am','start','-n','com.mohamednabil.lamma/.MainActivity');time.sleep(3);shot('7-return')
l=adb('logcat','-d').decode('utf8','ignore').splitlines()
open(f'{O}/log.txt','w').write('\n'.join(x for x in l if re.search(r'chromium|lamma|AndroidRuntime|FATAL',x))[-20000:])
print('fatal:',[l[i+k][:160] for i,x in enumerate(l) if 'FATAL EXCEPTION' in x for k in range(0,4) if i+k<len(l)])
print('our crash:',any('Process: com.mohamednabil.lamma' in x for x in l),'pid:',adb('shell','pidof','com.mohamednabil.lamma').decode())
