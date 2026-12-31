'use strict';
/* الأصحاب: أي حد فاتح اللعبة وكاتب اسمه بيظهر عند الكل لوحده، والدعوة بتوصله على الشاشة.
   الظهور والدعوات بيعدّوا على سيرفرات رسايل MQTT عامة ومجانية. الدعوة نفسها متشفرة لصاحبها بس،
   ورقم كل لاعب محسوب من مفتاحه، فمحدش يقدر يبعت باسم غيره. */
window.SOC=(()=>{
 const T='lamma-mnw/v1/',BR=CFG.mqtt||[['broker.emqx.io',8084,true],['broker.hivemq.com',8884,true]],LIVE=6e5;
 const E=new TextEncoder(),D=new TextDecoder(),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const F=store.get('friends')||{},blocked=new Set(store.get('blocked')||[]),pend=new Set(),sent={},seen=new Set(),lastFrom={};
 let id=null,priv,pub,appKey,cl=[],hide=!!store.get('hidden'),tick=0,off=null;
 const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].slice(0,10).map(x=>x.toString(16).padStart(2,'0')).join('');
 const enc=async(k,o)=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,E.encode(JSON.stringify(o)))),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return b64(r)};
 const dec=async(k,s)=>{const b=un(s);return JSON.parse(D.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))))};
 const shared=async p=>crypto.subtle.deriveKey({name:'ECDH',public:await crypto.subtle.importKey('raw',un(p),{name:'ECDH',namedCurve:'P-256'},false,[])},priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const myName=()=>store.get('name')||'';
 const status=()=>hide||!myName()||(document.hidden&&!APP&&matchMedia('(pointer:coarse)').matches)?'off':S?'room':'on';
 const save=()=>{const l=Object.entries(F).sort((a,b)=>b[1].t-a[1].t).slice(0,150);for(const k in F)if(!l.some(x=>x[0]===k))delete F[k];store.set('friends',F)};
 const pay=s=>enc(appKey,{n:hide?'':myName().slice(0,14),s,t:Date.now(),k:pub});
 function out(topic,body,retained=false,qos=1){for(const c of cl)if(c.up)try{const m=new Paho.Message(body);m.destinationName=T+topic;m.retained=retained;m.qos=qos;c.send(m)}catch{}}
 async function presence(){if(!id||!myName())return;tick=Date.now();out('u/'+id,await pay(status()),true)}
 /* السيرفر العام مش بيحفظ آخر حالة، فاللي يدخل بيسأل «مين هنا؟» والموجودين يردوا، وواحد منهم يبعت دليل الأصحاب */
 let askT=0,ansT=0;const outbox={};
 function ask4(){if(Date.now()-askT<4000)return;askT=Date.now();out('w',id,false,0)}
 function answer(){if(Date.now()-ansT<2500)return;ansT=Date.now();setTimeout(async()=>{if(status()!=='off')await presence();const l=Object.entries(F).filter(([u])=>!blocked.has(u)),n=l.filter(x=>live(x[1])).length;
   if(l.length&&Math.random()<2/(n+1))out('g',await enc(appKey,l.sort((a,b)=>b[1].t-a[1].t).slice(0,30).map(([,f])=>[f.n,f.t,f.k])),false,0)},Math.random()*1200)}
 async function boot(){
  if(!crypto.subtle||!window.Paho)return;
  let k=store.get('id');if(!k){const p=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']);k={j:await crypto.subtle.exportKey('jwk',p.privateKey),p:b64(await crypto.subtle.exportKey('raw',p.publicKey))};store.set('id',k)}
  priv=await crypto.subtle.importKey('jwk',k.j,{name:'ECDH',namedCurve:'P-256'},false,['deriveKey']);pub=k.p;id=await sha(un(pub));
  appKey=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',E.encode('lamma-app-v1')),'AES-GCM',false,['encrypt','decrypt']);
  off=await enc(appKey,{n:myName(),s:'off',t:Date.now(),k:pub});
  for(const[h,port,ssl]of BR){const c=new Paho.Client(h,port,'/mqtt','lm-'+Math.random().toString(36).slice(2,14));c.up=false;cl.push(c);
   c.onConnectionLost=()=>{c.up=false;draw()};c.onMessageArrived=m=>got(m).catch(()=>{});
   c.onConnected=()=>{c.up=true;c.subscribe(T+'u/+',{qos:0});c.subscribe(T+'i/'+id,{qos:1});c.subscribe(T+'w',{qos:0});c.subscribe(T+'g',{qos:0});presence();ask4();draw()};
   const go=()=>{const w=new Paho.Message(off);w.destinationName=T+'u/'+id;w.retained=true;w.qos=1;try{c.connect({useSSL:ssl,keepAliveInterval:30,timeout:12,reconnect:true,willMessage:w,onFailure:()=>setTimeout(go,15000)})}catch{}};go()}
  draw()}
 async function got(m){const p=m.destinationName.slice(T.length),s=m.payloadString;if(!s||s.length>9000)return;
  if(p==='w'){if(s!==id)answer();return}
  if(p==='g'){const l=await dec(appKey,s);if(!Array.isArray(l))return;let ch=false;for(const[n,t,k]of l.slice(0,30)){if(typeof n!=='string'||!n||typeof t!=='number'||t>Date.now()+LIVE||Date.now()-t>30*864e5)continue;const u=await sha(un(k));if(u===id||blocked.has(u)||F[u])continue;F[u]={n:n.slice(0,14),s:'off',t,k};ch=true}if(ch){save();draw()}return}
  if(p.startsWith('u/')){const u=p.slice(2),o=await dec(appKey,s);
   if(u===id){if(o.s==='off'&&status()!=='off'&&Date.now()-tick>3000)presence();return}
   if(blocked.has(u)||typeof o.n!=='string'||typeof o.t!=='number'||o.t>Date.now()+LIVE||await sha(un(o.k))!==u)return;
   const f=F[u];if(f&&f.t>o.t){if(o.s==='off'&&!m.retained){f.s='off';f.t=Date.now();save();draw()}return} // السيرفر بيعلن الخروج لو الجهاز اتقفل فجأة
   if(!o.n){if(f){delete F[u];save();draw()}return}
   if(o.s==='off'&&Date.now()-o.t>30*864e5)return;
   F[u]={n:o.n.slice(0,14),s:['on','room'].includes(o.s)?o.s:'off',t:o.s==='off'&&f?.s!=='off'&&f?Math.max(o.t,Math.min(Date.now(),f.t)):o.t,k:o.k};save();draw();
   const q=outbox[u];if(q&&live(F[u])){delete outbox[u];if(S&&code===q.c&&Date.now()-q.t<18e5&&F[u].s!=='room')post(u,{a:'inv',c:code})}}
  else if(p==='i/'+id){const w=JSON.parse(s),u=await sha(un(w.k));if(blocked.has(u))return;const o=await dec(await shared(w.k),w.c);if(seen.has(o.x))return;seen.add(o.x);
   if(m.retained||Date.now()-o.t>6e4)out('i/'+id,'',true);const age=Date.now()-o.t,n=String(o.n||'').slice(0,14)||'لاعب';
   if(o.a==='no'){delete sent[u];draw();return note(`<bdi>${esc(n)}</bdi>: مش فاضي دلوقتي`)}
   if(o.a!=='inv'||!/^\d{6}$/.test(o.c)||age>864e5)return;if(S&&code===o.c)return;
   if(age<0||age<9e5){if(Date.now()-(lastFrom[u]||0)<4000)return;lastFrom[u]=Date.now();ring(u,n,o.c)}
   else note(`دعوة فاتتك من <bdi>${esc(n)}</bdi>`,[['نلعب دلوقتي','gold',()=>play(u)]],15000)}}
 async function post(u,o){const f=F[u];if(!f)return;out('i/'+u,JSON.stringify({k:pub,c:await enc(await shared(f.k),{...o,n:myName(),t:Date.now(),x:Math.random().toString(36).slice(2)})}),o.a==='inv'&&!live(f))}
 const live=f=>f.s!=='off'&&Date.now()-f.t<LIVE;
 async function invite(u){sent[u]=Date.now();draw();setTimeout(draw,15500);if(F[u]&&!live(F[u])){outbox[u]={c:code,t:Date.now()};$('fdlg').open&&$('fdlg').close();note(`<bdi>${esc(F[u].n)}</bdi> مش أونلاين. الدعوة هتوصل أول ما اللعبة تتفتح عنده وإنت لسه في الغرفة.`,[['ابعت اللينك','gold',()=>$('sharegame').onclick()],['تمام','teal']],14000)}
  await post(u,{a:'inv',c:code});if(APP)APP.askNotify();else if('Notification'in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{})}
 /* نلعب: لو إنت في غرفة بيدعيه ليها، ولو لأ بيعمل غرفة جديدة ويدعيه */
 function play(u){if(S)return invite(u);pend.add(u);start(true).then(()=>{if(!local)pend.clear()})}
 function onEnter(){for(const u of pend)invite(u);pend.clear();presence()}
 /* شريط الدعوة فوق أي شاشة */
 let bT;function note(h,bs=[],ms=6000){const b=$('ban');b.innerHTML=`<p>${h}</p><div class="row"></div>`;for(const[l,c,f]of bs){const x=document.createElement('button');x.className='btn '+c;x.textContent=l;x.onclick=()=>{b.hidden=true;clearInterval(rT);f?.()};b.lastChild.append(x)}b.hidden=false;clearTimeout(bT);bT=setTimeout(()=>{b.hidden=true;clearInterval(rT)},ms)}
 let rT;function ring(u,n,c){note(`<bdi>${esc(n)}</bdi><br>يلا نلعب!`,[['ادخل','red',()=>{const go=()=>{if(S){if(host)store.set('host',null);cleanup();show('home')}$('code').value=c;start(false,c)};S?ask('هتخرج من الغرفة اللي إنت فيها. تمام؟',[['اخرج وادخل عنده','red',go],['خليني','teal']]):go()}],['مش دلوقتي','teal',()=>post(u,{a:'no'})]],45000);
  clearInterval(rT);let k=0;const r=()=>{beep([659,784,988,784],.13);navigator.vibrate?.([120,80,120]);if(++k>7)clearInterval(rT)};r();rT=setInterval(r,2500);
  if(document.hidden&&APP)APP.ring('دعوة لعب من '+n);
  else if(document.hidden&&'Notification'in window&&Notification.permission==='granted')swReg.then(g=>g?.showNotification('لمّة',{body:'دعوة لعب من '+n,icon:'icon-192.png',tag:'inv',dir:'rtl',lang:'ar'})).catch(()=>{})}
 const ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<2?'آخر ظهور من شوية':m<60?'آخر ظهور من '+m+' دقيقة':m<1440?'آخر ظهور من '+Math.round(m/60)+' ساعة':m<2880?'آخر ظهور امبارح':'آخر ظهور من '+Math.round(m/1440)+' يوم'};
 function draw(){const l=Object.entries(F).filter(([u])=>!blocked.has(u)).sort((a,b)=>live(b[1])-live(a[1])||b[1].t-a[1].t),on=l.filter(x=>live(x[1])).length,names=S?S.players.filter(p=>p.online).map(p=>p.name):[];
  const rows=l.slice(0,60).map(([u,f])=>{const v=live(f),w=Date.now()-(sent[u]||0)<15000,inR=S&&f.s==='room'&&names.includes(f.n);return`<li class="${v?'on':''}"><button class="fn" data-u="${u}" data-f="menu"><bdi>${esc(f.n)}</bdi><small>${v?(f.s==='room'?'في دور دلوقتي':'أونلاين دلوقتي'):ago(f.t)}</small></button>${inR?'<em>معاك في الغرفة</em>':`<button class="btn ${v?'red':'teal'}" data-u="${u}" data-f="play" ${w?'disabled':''}>${w?'اتبعتت':S?'ابعت دعوة':'نلعب'}</button>`}</li>`}).join('');
  const up=cl.some(c=>c.up),html=`<h2>أصحابك ${on?`<span>${on} أونلاين</span>`:''}</h2>`+(!myName()?'<p>اكتب اسمك فوق عشان تظهر لأصحابك ويظهرولك.</p>':!rows?`<p>${up?'لسه محدش ظهر. ابعت اللعبة لأصحابك، وأول ما يفتحوها ويكتبوا اسمهم هيظهروا هنا لوحدهم.':'بنوصّلك بأصحابك…'}</p>`:`<ul>${rows}</ul>`);
  for(const e of document.querySelectorAll('.friends'))if(e._h!==html){const y=e.querySelector('ul')?.scrollTop||0;e._h=html;e.innerHTML=html;const n=e.querySelector('ul');if(n)n.scrollTop=y}
  $('hideme').textContent=hide?'إنت مخفي. اظهر لأصحابك':'اخفيني عن الأصحاب'}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;const u=b.dataset.u;audio();
  if(b.dataset.f==='play')play(u);else ask(F[u]?.n+'\nلو حظرته مش هيظهرلك ومش هتوصلك دعواته.',[['احظره','red',()=>{blocked.add(u);store.set('blocked',[...blocked]);delete F[u];save();draw()}],['رجوع','teal']])});
 $('hideme').onclick=()=>{hide=!hide;store.set('hidden',hide||null);presence();draw()};
 $('name').addEventListener('change',()=>{const v=$('name').value.trim();if(v&&v!==myName()){store.set('name',v);presence();ask4();draw()}});
 $('sharegame').onclick=$('sharegame2').onclick=async()=>{const url=location.origin+location.pathname+(S?'#'+code:''),text=S?'تعالى العب معانا على لمّة.\nكود الغرفة: '+code:'نزّل لعبة لمّة واكتب اسمك، وهنظهر لبعض ونلعب سوا بالكاميرا.';if(navigator.share)try{return await navigator.share({title:'لمّة',text,url})}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text+'\n'+url);$('fdlg').open&&$('fdlg').close();ask('اتنسخت. الصقها لأصحابك.')}catch{$('fdlg').open&&$('fdlg').close();ask(text+'\n'+url)}};
 $('fclose').onclick=()=>$('fdlg').close();
 document.addEventListener('visibilitychange',()=>{presence();if(!document.hidden){ask4();draw()}});addEventListener('pagehide',()=>{if(off&&!hide)pay('off').then(p=>out('u/'+id,p,true))});
 let last='';setInterval(()=>{const s=status();if(s!==last||Date.now()-tick>24e4){last=s;presence()}},2000);setInterval(draw,20000);
 boot().catch(()=>{});draw();
 return{onEnter,draw,play,open(){$('fdlgcode').textContent=code;draw();$('fdlg').showModal()},clear(){pend.clear()},_:{F,cl:()=>cl,id:()=>id}};
})();
