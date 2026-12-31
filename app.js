'use strict';
const VER=21; // رقم النسخة: يتغير من tools/release.sh بس
const APP=window.LammaApp||null, APK=1; // جوه تطبيق أندرويد؟ وآخر رقم للتطبيق نفسه
if(APP&&!navigator.share)navigator.share=async o=>APP.share((o.text||'')+'\n'+(o.url||''));
const NET=4; // يزيد بس لو رسايل اللعبة بين الأجهزة اتغيرت ومبقتش تفهم القديم
const $=i=>document.getElementById(i), CFG=window.LAMMA_CONFIG||{}, PFX='lamma-ar-v1-', MAX=12;
const COLORS=['#c22a36','#0b7774','#b85c00','#2a5caa','#7a3b9a','#3d7a28','#a8326f','#5a4a3a','#00739c','#8a6d00','#4b4bb0','#8c3b1f'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(k){try{return JSON.parse(localStorage.getItem('lamma-'+k))}catch{return null}},set(k,v){try{v==null?localStorage.removeItem('lamma-'+k):localStorage.setItem('lamma-'+k,JSON.stringify(v))}catch{}}};
const rnd=n=>Math.floor(Math.random()*n), shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const ICON={mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',cam:'<rect x="2" y="6" width="13" height="12" rx="2"/><path d="m15 11 6-4v10l-6-4z"/>',leave:'<path d="M14 4H5v16h9M10 12h11M17 8l4 4-4 4"/>',x:'<path d="M3 3l18 18"/>',size:'<path d="M9 3H3v6M15 21h6v-6M3 3l7 7M21 21l-7-7"/>',faces:'<circle cx="9" cy="8" r="4"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M17 5a3.5 3.5 0 0 1 0 7M19 15c2 1 3 3 3 5"/>'};
const svg=(n,off)=>`<svg viewBox="0 0 24 24">${ICON[n]}${off?ICON.x:''}</svg>`;
let key=store.get('key');if(!key){key=[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');store.set('key',key)}

/* ===== الحالة ===== */
let S=null,mine={hand:[]},me=null,code='',host=false,peer=null,hconn=null,local=null,camOn=true,micOn=true,deadline=0,span=1,left=false,lastMsg=0,joinT=0;
const keys={},conns={},seen={},banned=new Set(),calls={},streams={};

/* ===== الصوت ===== */
let ac;const audio=()=>{try{ac=ac||new (window.AudioContext||webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}return ac};
function beep(fs,d=.11,type='triangle'){if(!ac||ac.state!=='running')return;fs.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*d;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)})}

/* ===== الكاميرا والمايك ===== */
const VID={width:{ideal:320},height:{ideal:240},frameRate:{ideal:15,max:20},facingMode:'user'}, AUD={echoCancellation:true,noiseSuppression:true,autoGainControl:true};
let blankCtx;
function blankV(){const c=document.createElement('canvas');c.width=64;c.height=48;blankCtx=c.getContext('2d');blankCtx.fillRect(0,0,64,48);return c.captureStream(2).getVideoTracks()[0]}
function blankA(){return audio().createMediaStreamDestination().stream.getAudioTracks()[0]}
async function getMedia(){
 let v,a;
 try{const s=await navigator.mediaDevices.getUserMedia({video:VID,audio:AUD});v=s.getVideoTracks()[0];a=s.getAudioTracks()[0]}
 catch{try{v=(await navigator.mediaDevices.getUserMedia({video:VID})).getVideoTracks()[0]}catch{}
  try{a=(await navigator.mediaDevices.getUserMedia({audio:AUD})).getAudioTracks()[0]}catch{}}
 camOn=!!v;micOn=!!a;local=new MediaStream([v||blankV(),a||blankA()]);
}
function swap(kind,t){const old=local.getTracks().find(x=>x.kind===kind);if(old){local.removeTrack(old);old.stop()}local.addTrack(t);
 for(const c of Object.values(calls))c.peerConnection?.getSenders().filter(s=>s.track?.kind===kind).forEach(s=>s.replaceTrack(t).catch(()=>{}));render()}
async function toggleCam(){
 if(camOn){camOn=false;swap('video',blankV())}
 else try{const t=(await navigator.mediaDevices.getUserMedia({video:VID})).getVideoTracks()[0];camOn=true;swap('video',t)}catch{ask('مش قادر أفتح الكاميرا. اسمح بالكاميرا من إعدادات المتصفح وجرّب تاني.')}
 send({t:'dev',cam:camOn,mic:micOn})}
let realMic=false;
async function toggleMic(){
 if(!micOn&&!realMic)try{const t=(await navigator.mediaDevices.getUserMedia({audio:AUD})).getAudioTracks()[0];realMic=true;swap('audio',t);micOn=true}catch{return ask('مش قادر أفتح المايك. اسمح بالمايك من إعدادات المتصفح وجرّب تاني.')}
 else{micOn=!micOn;local.getAudioTracks().forEach(t=>t.enabled=micOn)}
 send({t:'dev',cam:camOn,mic:micOn})}

/* ===== مكالمات الفيديو: كل لاعب متوصل بكل لاعب ===== */
const known=id=>S?.players.some(p=>p.peer===id&&p.online);
function dropCall(id,c){if(c&&calls[id]!==c)return;const k=calls[id];delete calls[id];delete streams[id];try{k?.close()}catch{}}
function wire(c){
 const id=c.peer;if(calls[id])dropCall(id);calls[id]=c;c.t0=Date.now();
 c.on('stream',s=>{if(calls[id]!==c)return;streams[id]=s;tune();render()});
 c.on('close',()=>{dropCall(id,c);render()});c.on('error',()=>dropCall(id,c));
}
function onCall(c,tries=0){if(left)return;if(known(c.peer)){wire(c);c.answer(local)}else if(tries<16)setTimeout(()=>onCall(c,tries+1),400);else c.close()}
function syncCalls(){
 if(!S||!peer||peer.disconnected||!peer.open)return;
 for(const id in calls)if(!known(id)||(!streams[id]&&Date.now()-calls[id].t0>20000))dropCall(id);
 for(const p of S.players)if(p.online&&p.peer!==peer.id&&!calls[p.peer]&&peer.id>p.peer){const c=peer.call(p.peer,local);if(c)wire(c)}
}
function tune(){const n=Object.keys(calls).length,br=n<4?300e3:n<8?130e3:75e3,sc=n<4?1:n<8?1.5:2;
 for(const c of Object.values(calls))for(const s of c.peerConnection?.getSenders()||[]){if(!s.track)continue;const p=s.getParameters();if(!p.encodings?.length)continue;
  if(s.track.kind==='video'){p.encodings[0].maxBitrate=br;p.encodings[0].scaleResolutionDownBy=sc}else p.encodings[0].maxBitrate=24e3;s.setParameters(p).catch(()=>{})}}

/* ===== الاتصال ===== */
const TU=window.LAMMA_TURN;if(TU?.username&&TU?.password){const c={username:TU.username.trim(),credential:TU.password.trim()},
 m=(TU.server||'standard.relay.metered.ca').trim().replace(/^turns?:\/*/,'').replace(/[?\/].*$/,'').split(':'),h=m[0],ports=[...new Set([+m[1]||3478,80,443])];
 CFG.iceServers=[{urls:'stun:stun.l.google.com:19302'},...ports.flatMap(p=>[`turn:${h}:${p}`,`turn:${h}:${p}?transport=tcp`]),`turns:${h}:443?transport=tcp`].map(x=>typeof x==='string'?{urls:x,...c}:x)}
function newPeer(id){const o={debug:1,...CFG.peer};if(CFG.iceServers)o.config={iceServers:CFG.iceServers};const p=id?new Peer(id,o):new Peer(o);
 p.on('disconnected',()=>{if(!left&&peer===p)setTimeout(()=>{if(!p.destroyed&&!left)try{p.reconnect()}catch{}},2500)});p.on('call',c=>onCall(c));return p}
function netmsg(t){$('net').textContent=t||'';$('net').hidden=!t}
function fail(t){window.SOC?.clear();cleanup();show('home');$('err').textContent=t;busy(false)}
function busy(b){for(const i of['create','join','resume'])$(i).disabled=b;$('create').textContent=b?'ثواني بنجهّز الغرفة…':'اعمل غرفة جديدة'}
function show(v){$('home').hidden=v!=='home';$('room').hidden=v!=='room'}
let wl;async function wake(){try{wl=await navigator.wakeLock?.request('screen')}catch{}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S){wake();playAll()}});

async function start(asHost,c,old){
 const name=$('name').value.trim();if(!name){$('err').textContent='اكتب اسمك الأول.';$('name').focus();return}
 if(!window.RTCPeerConnection||!navigator.mediaDevices)return $('err').textContent='المتصفح ده مش بيدعم الكاميرا. افتح اللينك من كروم أو سفاري.';
 store.set('name',name);$('err').textContent='';busy(true);audio();left=false;
 await getMedia();realMic=micOn;wake();
 asHost?openHost(c||String(100000+rnd(900000)),old,0):joinRoom(c);
}
function enter(){setTimeout(()=>window.SOC?.onEnter(),300);for(const f of['cards.webp','cardback.webp']){const i=new Image();i.src=f;(enter.im=enter.im||[]).push(i)} // ورق الكوتشينة يحمّل بدري
 show('room');busy(false);$('codeshow').textContent=code;try{history.replaceState(null,'','#'+code)}catch{};render()}

/* --- صاحب الغرفة --- */
function openHost(c,old,tries){
 host=true;code=c;let opened=false;const p=peer=newPeer(PFX+c);
 p.on('open',id=>{if(opened){S.players[0].peer=id;return}opened=true;
  if(old){S=old.S;Object.assign(keys,old.keys);S.players.forEach(x=>{if(x.id!==0)x.online=false});S.players[0].name=$('name').value.trim();me=0;setLeft(6000)}
  else{S={v:0,phase:'lobby',locked:false,players:[mkPlayer(0,$('name').value.trim(),id)],nid:1,game:'trivia',cat:'الكل',count:10};keys[0]=key;me=0}
  S.players[0].peer=id;S.players[0].cam=camOn;S.players[0].mic=micOn;enter();push()});
 p.on('connection',hostConn);
 p.on('error',e=>{if(opened)return;p.destroy();
  if(e.type==='unavailable-id'&&tries<8)return old?setTimeout(()=>openHost(c,old,tries+1),3000):openHost(String(100000+rnd(900000)),null,tries+1);
  fail(e.type==='unavailable-id'?'الغرفة القديمة لسه مشغولة. جرّب بعد دقيقة.':'مفيش اتصال بسيرفر اللعبة. اتأكد من النت وجرّب تاني.')});
}
const mkPlayer=(id,name,pr)=>({id,name:String(name).slice(0,14)||'لاعب',peer:pr,color:COLORS[id%COLORS.length],online:true,cam:true,mic:true,score:0,wins:0});
function hostConn(c){
 let pid=null;const no=r=>{c.send({t:'no',r});setTimeout(()=>c.close(),800)};
 c.on('data',m=>{
  if(!m||typeof m!=='object')return;
  if(m.t==='hello'){
   if(pid!==null||typeof m.key!=='string'||m.key.length>64)return;
   const mn=m.net||1;if(mn<NET){c.send({t:'old'});return no('فيه نسخة أحدث من اللعبة. اقفلها وافتحها تاني.')}if(mn>NET)return no('صاحب الغرفة معاه نسخة قديمة. خليه يقفل اللعبة ويفتحها تاني.');
   if(banned.has(m.key))return no('صاحب الغرفة خرّجك من الغرفة.');
   let p=S.players.find(x=>keys[x.id]===m.key);
   if(p&&p.id===0)return no('الغرفة دي مفتوحة على نفس الجهاز.');
   if(!p){
    if(S.locked)return no('الغرفة مقفولة. اطلب من صاحبها يفتحها.');
    if(S.players.filter(x=>x.online).length>=MAX)return no('الغرفة مليانة (12 لاعب).');
    p=mkPlayer(S.nid++,m.name,c.peer);const used=S.players.map(x=>x.color);p.color=COLORS.find(k=>!used.includes(k))||p.color;keys[p.id]=m.key;S.players.push(p);if(S.sn){S.sn.pos[p.id]=1;S.sn.order.push(p.id)}
   }else{const o=conns[p.id];if(o&&o!==c)try{o.close()}catch{};p.name=String(m.name).slice(0,14)||p.name}
   pid=p.id;p.peer=c.peer;p.online=true;p.cam=!!m.cam;p.mic=!!m.mic;conns[pid]=c;seen[pid]=Date.now();c.send({t:'you',id:pid});push();return}
  if(pid===null||conns[pid]!==c)return;seen[pid]=Date.now();act(pid,m)});
 c.on('close',()=>{if(pid!==null&&conns[pid]===c)gone(pid)});
}
function gone(id){delete conns[id];const p=S?.players.find(x=>x.id===id);if(!p)return;p.online=false;if(S.phase==='lobby'){S.players=S.players.filter(x=>x!==p);delete keys[id]}push()}
function kick(id){const c=conns[id];banned.add(keys[id]);try{c?.send({t:'no',r:'صاحب الغرفة خرّجك من الغرفة.'})}catch{};setTimeout(()=>{try{c?.close()}catch{}},500);delete conns[id];delete keys[id];S.players=S.players.filter(p=>p.id!==id);if(S.sn){S.sn.order=S.sn.order.filter(x=>x!==id);delete S.sn.pos[id];if(S.sn.turn===id)nextTurn()}if(S.sh)shKick(id);if(S.dm)dmKick(id);GX[S.phase]?.kick?.(id);push()}
function push(){S.v++;const l=Math.max(0,deadline-Date.now()),{_c,_bag,_sh,_dm,_g,...pub}=S;const m={t:'state',S:pub,left:l,span};
 const priv=id=>({hand:(_sh||_dm)?.hands[id]||[],got:_sh?.got&&_sh.got.id===+id?_sh.got.card:null,p:GX[S.phase]?.priv?.(+id)??null}); // كل لاعب بيوصله ورقه هو بس
 for(const id in conns)try{conns[id].send({...m,mine:priv(id)})}catch{}
 mine=priv(0);
 store.set('host',{code,S,keys,at:Date.now()});gotState()}
function setLeft(ms){span=ms;deadline=Date.now()+ms}

/* --- لاعب --- */
function joinRoom(c){
 host=false;code=c;let opened=false;const p=peer=newPeer();
 p.on('open',()=>{if(!opened){opened=true;dial()}});
 p.on('error',e=>{
  if(e.type==='peer-unavailable'){if(!S&&String(e.message).includes(PFX))fail('مفيش غرفة مفتوحة بالكود ده. راجع الأرقام.');return}
  if(!S&&['network','server-error','socket-error','socket-closed'].includes(e.type))fail('مفيش اتصال بسيرفر اللعبة. اتأكد من النت وجرّب تاني.')});
}
function dial(){
 if(left||!peer||!peer.open||peer.disconnected)return;const c=peer.connect(PFX+code,{reliable:true,serialization:'json'});if(!c)return;hconn=c;joinT=Date.now();
 c.on('open',()=>c.send({t:'hello',net:NET,key,name:$('name').value.trim(),cam:camOn,mic:micOn}));
 c.on('data',m=>{if(hconn!==c)return;lastMsg=Date.now();
  if(m.t==='old'){store.set('upd',null);setTimeout(checkUpdate,1200)}
  else if(m.t==='you')me=m.id;
  else if(m.t==='rt'){if(S)GX[S.phase]?.rt?.(m)}
  else if(m.t==='no'||m.t==='bye')fail(m.r);
  else if(m.t==='state'){const f=!S;S=m.S;mine=m.mine||{hand:[]};span=m.span;deadline=Date.now()+m.left;netmsg('');if(f)enter();gotState()}});
 c.on('close',()=>{if(hconn===c)hconn=null});
}
function send(m){if(!S)return;host?act(0,m):hconn?.open&&hconn.send(m)}
let lostAt=0;
setInterval(()=>{ // نبض الاتصال
 if(left||!peer)return;const n=Date.now();blankCtx?.fillRect(0,0,64,48);
 if(host){if(!S)return;for(const id in conns){if(n-seen[id]>15000){const c=conns[id];gone(+id);try{c.close()}catch{}}else try{conns[id].send({t:'ping'})}catch{}}store.set('host',{code,S,keys,at:n})}
 else{const ok=hconn?.open&&n-lastMsg<12000;
  if(!S){if(joinT&&n-joinT>20000)fail('مقدرتش أوصل للغرفة. ممكن الشبكة مانعة الاتصال؛ جرّب واي فاي أو نت تاني.')}
  else if(ok){lostAt=0;hconn.send({t:'ping'})}
  else{if(!lostAt)lostAt=n;if(n-lostAt>90000)return fail('الاتصال بصاحب الغرفة اتقطع.');netmsg('الاتصال قطع، بنحاول نرجّعك…');if(!hconn||n-joinT>9000){const o=hconn;hconn=null;try{o?.close()}catch{};dial()}}}
 syncCalls();
},3000);
function cleanup(){left=true;for(const id in calls)dropCall(id);if(host)for(const id in conns)try{conns[id].send({t:'bye',r:'صاحب الغرفة قفل الغرفة.'})}catch{}
 const p=peer;peer=null;setTimeout(()=>p?.destroy(),400);local?.getTracks().forEach(t=>t.stop());local=null;S=null;me=null;hconn=null;joinT=lostAt=0;deadline=0;blankCtx=null;
 for(const o of[keys,conns,seen,streams])for(const k in o)delete o[k];banned.clear();$('tiles').textContent='';$('stage').textContent='';stageKey='';disp={};lastMove=null;wl?.release?.().catch(()=>{});netmsg('');try{history.replaceState(null,'',location.pathname+location.search)}catch{}}

const minP=()=>GX[S.game]?.min||(S.game==='shayeb'||S.game==='domino'?2:1);
/* أول كام لاعب يقعدوا على الترابيزة: الكسبان يكمل ومعاه اللي استنوا أكتر */
function seats(n){let o=shuf(online());if(o.length>n){o.sort((a,b)=>(b.id===S.dwin)-(a.id===S.dwin)||(a.dp||0)-(b.dp||0));o=o.slice(0,n)}S.dq=(S.dq||0)+1;o.forEach(p=>p.dp=S.dq);return shuf(o.map(p=>p.id))}
/* ===== قواعد الألعاب (عند صاحب الغرفة بس) ===== */
const LADDERS={4:25,9:31,20:42,28:56,40:59,51:67,63:81,71:91}, SNAKES={17:7,48:26,54:34,62:18,87:36,93:73,98:79};
const P=id=>S.players.find(p=>p.id===id), online=()=>S.players.filter(p=>p.online);
function act(id,m){
 const p=P(id);if(!p)return;const boss=id===0;
 if(m.t==='dev'){p.cam=!!m.cam;p.mic=!!m.mic;return push()}
 if(m.t==='ans'&&S.phase==='trivia'&&S.tr.stage==='ask'&&m.n===S.tr.n&&S._c.picks[id]===undefined&&Number.isInteger(m.i)&&m.i>=0&&m.i<4){
  S._c.picks[id]=m.i;S._c.left[id]=Math.max(0,deadline-Date.now())/span;S.tr.answered.push(id);if(online().every(x=>S.tr.answered.includes(x.id)))reveal();return push()}
 if(m.t==='roll'&&S.phase==='snakes'&&S.sn.stage==='roll'&&S.sn.turn===id)return roll();
 if(S.phase==='shayeb'){const h=S.sh;
  if(m.t==='shuf'&&h.stage==='draw'&&h.cnt[id]){S._sh.hands[id]=shuf(S._sh.hands[id]);if(h.from===id)h.hover=null;return push()}
  if(h.stage==='draw'&&h.turn===id&&Number.isInteger(m.i)&&m.i>=0&&m.i<h.cnt[h.from]){if(m.t==='hov'){h.hover=m.i;return push()}if(m.t==='draw'){shDraw(m.i);return push()}}}
 if(S.phase==='domino'&&S.dm.stage==='play'&&S.dm.turn===id){if(m.t==='dp'&&dmMoves(id).some(x=>x.t===m.id&&x.s.includes(m.s))){dmPlay(m.id,m.s);return push()}if(m.t==='dd'&&!dmMoves(id).length&&S._dm.bone.length){dmDraw();return push()}}
 if(GX[S.phase]){if(GX[S.phase].act(id,m,p))return push()}
 if(!boss)return;
 if(m.t==='pick'){if(m.game)S.game=m.game;if(m.cat)S.cat=m.cat;if(m.count)S.count=m.count;if(m.dlen!==undefined)S.dlen=m.dlen;for(const k of['bus','pawns','smode','stime','sbots','pmode','pset','plev'])if(m[k])S[k]=m[k];return push()}
 if(m.t==='char'){if(Number.isInteger(m.i)&&m.i>=0&&m.i<6){(S.chars=S.chars||{})[id]=m.i;push()}return}
 if(m.t==='lock'){S.locked=!S.locked;return push()}
 if(m.t==='start'){if(online().length<minP())return;S.players=S.players.filter(x=>x.online);S.players.forEach(x=>x.score=0);for(const k of['tr','sn','sh','dm','_c','_sh','_dm','g','_g','loser','head'])delete S[k];GX[S.game]?(S.phase=S.game,S.gid=(S.gid||0)+1,GX[S.game].start()):({trivia:startTrivia,snakes:startSnakes,shayeb:startShayeb,domino:startDomino})[S.game]();return push()}
 if(m.t==='lobby'){S.phase='lobby';S.players=S.players.filter(x=>x.online);for(const k of['tr','sn','sh','dm','_c','_sh','_dm','g','_g','loser','head'])delete S[k];deadline=0;return push()}
}
function startTrivia(){
 const all=S.cat==='الكل'?Object.values(QUESTIONS).flat():QUESTIONS[S.cat],used=new Set(store.get('used')||[]);
 let pool=shuf(all.filter(q=>!used.has(q[0])));if(pool.length<S.count){all.forEach(q=>used.delete(q[0]));pool=[...pool,...shuf(all.filter(q=>!pool.includes(q)))]}
 S._bag=pool.slice(0,S.count);S._bag.forEach(q=>used.add(q[0]));store.set('used',[...used]);S.phase='trivia';S.tr={n:0,total:S._bag.length};nextQ()}
function nextQ(){const t=S.tr;if(t.n>=t.total)return finish(p=>p.score,p=>p.score+' نقطة');
 const q=S._bag[t.n],o=shuf(q.slice(1));S._c={correct:o.indexOf(q[1]),picks:{},left:{}};S.tr={n:t.n+1,total:t.total,q:q[0],opts:o,stage:'ask',answered:[]};setLeft(15000)}
function reveal(){const t=S.tr;t.stage='reveal';t.correct=S._c.correct;t.picks=S._c.picks;t.gain={};
 for(const id in t.picks)if(t.picks[id]===t.correct){const g=100+Math.round(S._c.left[id]*100);t.gain[id]=g;const p=P(+id);if(p)p.score+=g}setLeft(4500)}
function startSnakes(){const order=shuf(S.players.map(p=>p.id));S.phase='snakes';S.sn={pos:Object.fromEntries(order.map(i=>[i,1])),order,turn:order[0],two:order.length>6,stage:'roll',move:null};setLeft(15000)}
function roll(){const s=S.sn,d=[1+rnd(6)];if(s.two)d.push(1+rnd(6));const from=s.pos[s.turn],land=Math.min(100,from+d.reduce((a,b)=>a+b)),end=LADDERS[land]||SNAKES[land]||land;
 s.pos[s.turn]=end;s.move={seq:(s.move?.seq||0)+1,id:s.turn,from,land,end,dice:d,again:end<100&&(s.two?d[0]===d[1]:d[0]===6)};s.stage='moving';setLeft(900+(land-from)*170+(end!==land?800:0)+500);push()}
function nextTurn(){const s=S.sn;let i=s.order.indexOf(s.turn);for(let k=1;k<=s.order.length;k++){const id=s.order[(i+k+s.order.length)%s.order.length];if(P(id)?.online){s.turn=id;break}}s.stage='roll';setLeft(15000)}
/* الشايب: 3 شياب بيتشالوا، واللي يفضل معاه الشايب الرابع يخسر. الورقة = رقم + نوع، والشايب K */
function startShayeb(){const o=shuf(S.players.map(p=>p.id)),d=[];for(const k of['A','J','Q','10','9','8','7','6','5','4','3','2'].slice(0,o.length<5?12:o.length<9?8:6))for(const u of'hdsc')d.push(k+u);d.push('K'+'hdsc'[rnd(4)]);
 S._sh={hands:Object.fromEntries(o.map(i=>[i,[]])),got:null};shuf(d).forEach((c,i)=>S._sh.hands[o[i%o.length]].push(c));S.phase='shayeb';S.sh={order:o,turn:null,from:null,stage:'deal',safe:[],hover:null,last:null,cnt:{}};shCount();setLeft(6000)}
const rk=c=>c.slice(0,-1), shLive=()=>S.sh.order.filter(i=>S._sh.hands[i].length);
function shCount(){const h=S.sh;h.cnt={};for(const i of h.order){h.cnt[i]=S._sh.hands[i].length;if(!h.cnt[i]&&h.stage!=='deal'&&!h.safe.includes(i))h.safe.push(i)}}
function unpair(a){const out=[];for(const c of a){const i=out.findIndex(x=>rk(x)===rk(c));i<0?out.push(c):out.splice(i,1)}return out}
function shNext(){const h=S.sh;S._sh.got=null;h.hover=null;const live=shLive();if(live.length<2)return shEnd(live[0]);
 const n=h.order.length,after=i=>{let k=h.order.indexOf(i);for(let j=1;j<=n;j++){const x=h.order[(k+j+n)%n];if(live.includes(x))return x}};
 h.turn=after(h.turn);h.from=after(h.turn);h.stage='draw';setLeft(P(h.turn)?.online?20000:1500)}
function shDeal(){const h=S.sh;for(const i of h.order)S._sh.hands[i]=shuf(unpair(S._sh.hands[i]));h.stage='draw';shCount();shNext()}
function shDraw(i){const h=S.sh,H=S._sh.hands,[c]=H[h.from].splice(i,1),j=H[h.turn].findIndex(x=>rk(x)===rk(c));let pair=null;
 if(j>=0)pair=[H[h.turn].splice(j,1)[0],c];else H[h.turn].splice(rnd(H[h.turn].length+1),0,c);
 S._sh.got={id:h.turn,card:c};h.last={seq:(h.last?.seq||0)+1,id:h.turn,from:h.from,pair};h.stage='moving';h.hover=null;shCount();setLeft(pair?2200:1500)}
function shKick(id){const h=S.sh;if(!h||!S._sh||!h.order.includes(id))return;const cs=S._sh.hands[id],was=h.turn===id||h.from===id;const k=h.order.indexOf(id),prev=h.order[(k-1+h.order.length)%h.order.length];
 h.order=h.order.filter(x=>x!==id);h.safe=h.safe.filter(x=>x!==id);delete S._sh.hands[id];const to=shLive();if(to.length)cs.forEach((c,i)=>S._sh.hands[to[i%to.length]].push(c));
 if(h.stage!=='deal')for(const i of h.order)S._sh.hands[i]=unpair(S._sh.hands[i]);shCount();h.hover=null;
 if(S.phase==='shayeb'&&h.stage!=='deal'&&(was||shLive().length<2||!h.cnt[h.turn]||!h.cnt[h.from])){if(h.turn===id)h.turn=prev;else h.turn=h.order[(h.order.indexOf(h.turn)-1+h.order.length)%h.order.length];shNext()}}
function shEnd(id){const h=S.sh;if(id===undefined)return act(0,{t:'lobby'});S.phase='results';S.loser=id;S.king=S._sh.hands[id][0];S.res=[...h.safe.filter(P),id].filter(i=>P(i)).map(i=>({id:i,name:P(i).name,txt:i===id?'الشايب':'في أمان',bad:i===id}));deadline=0}
/* الدومينو: 28 حجر، 7 لكل لاعب، وسحب من الباقي. الحجر = رقمين مكتوبين ورا بعض زي 36 */
const pips=h=>h.reduce((a,t)=>a+ +t[0]+ +t[1],0);
function startDomino(){const o=seats(4);
 S.phase='domino';S.dm={order:o,round:0,target:S.dlen||0,win:null};dmDeal()}
function dmDeal(){const d=S.dm,a=[];for(let i=0;i<7;i++)for(let j=i;j<7;j++)a.push(''+i+j);const b=shuf(a),H={};for(const i of d.order)H[i]=b.splice(0,7);S._dm={hands:H,bone:b};
 Object.assign(d,{round:d.round+1,chain:[],org:0,ends:null,must:null,last:null,end:null});let st=d.win;
 if(!d.order.includes(st)){let best=-1;for(const i of d.order)for(const t of H[i]){const v=(t[0]===t[1]?100:0)+pips([t]);if(v>best){best=v;st=i;d.must=t}}}
 dmTurn(st)}
function dmMoves(id){const d=S.dm,h=S._dm.hands[id]||[];if(!d.chain.length)return(d.must&&h.includes(d.must)?[d.must]:h).map(t=>({t,s:['r']}));
 return h.map(t=>({t,s:[...(t.includes(d.ends[0])?['l']:[]),...(t.includes(d.ends[1])?['r']:[])]})).filter(x=>x.s.length)}
function dmCnt(){const d=S.dm;d.cnt=Object.fromEntries(d.order.map(i=>[i,S._dm.hands[i].length]));d.bone=S._dm.bone.length}
const dmNext=i=>{const o=S.dm.order;return o[(o.indexOf(i)+1)%o.length]};
function dmTurn(id){const d=S.dm;d.turn=id;dmCnt();const can=dmMoves(id).length;
 if(!can&&!d.bone){if(!d.order.some(i=>dmMoves(i).length))return dmEnd(true);d.stage='pass';return setLeft(1800)}
 d.stage='play';setLeft(P(id)?.online?25000:1500)}
function dmPlay(t,side){const d=S.dm,h=S._dm.hands[d.turn];h.splice(h.indexOf(t),1);
 if(!d.chain.length){d.chain=[t];d.ends=[t[0],t[1]]}
 else if(side==='r'){const e=d.ends[1],o=t[0]===e?t:t[1]+t[0];d.chain.push(o);d.ends[1]=o[1]}
 else{const e=d.ends[0],o=t[1]===e?t:t[1]+t[0];d.chain.unshift(o);d.org++;d.ends[0]=o[0]}
 d.last={id:d.turn,side:d.chain.length===1?'o':side,n:(d.last?.n||0)+1};d.must=null;if(!h.length)return dmEnd(false);dmTurn(dmNext(d.turn))}
function dmDraw(){const d=S.dm;S._dm.hands[d.turn].push(S._dm.bone.pop());dmCnt();if(dmMoves(d.turn).length)setLeft(P(d.turn)?.online?25000:1200);else if(!d.bone)dmTurn(d.turn);else setLeft(P(d.turn)?.online?25000:500)}
function dmAuto(){const d=S.dm;if(d.stage==='pass')return dmTurn(dmNext(d.turn));if(d.stage==='end'){if(d.target&&!d.order.some(i=>P(i).score>=d.target))return dmDeal();return dmFinish()}
 const m=dmMoves(d.turn);if(m.length){const b=m.sort((a,b)=>pips([b.t])-pips([a.t]))[0];dmPlay(b.t,b.s[0])}else{dmDraw();if(d.stage==='play'&&!dmMoves(d.turn).length)setLeft(500)}}
function dmEnd(block){const d=S.dm,H=S._dm.hands;dmCnt();const v=d.order.map(i=>[pips(H[i]),i]).sort((a,b)=>a[0]-b[0]),tie=block&&v[0][0]===v[1][0];const w=tie?null:block?v[0][1]:d.turn,g=tie?0:v.reduce((a,x)=>a+(x[1]===w?0:x[0]),0);
 d.win=w;if(w!==null)P(w).score+=g;d.end={win:w,gain:g,block,left:Object.fromEntries(v.map(x=>[x[1],x[0]])),hands:JSON.parse(JSON.stringify(H))};d.stage='end';setLeft(7000)}
function dmFinish(){const d=S.dm,E=d.end,ids=d.order.filter(P);let r;if(d.target)r=ids.sort((a,b)=>P(b).score-P(a).score);else r=ids.sort((a,b)=>(b===E.win)-(a===E.win)||E.left[a]-E.left[b]);
 const w=d.target?r[0]:E.win;if(w!==null&&P(w)){P(w).wins++;S.dwin=w}S.phase='results';S.res=r.map(i=>({id:i,name:P(i).name,txt:d.target?P(i).score+' نقطة':'باقي '+E.left[i],top:i===w}));deadline=0}
function dmKick(id){const d=S.dm;if(!d.order.includes(id))return;const nx=dmNext(id);S._dm.bone.unshift(...(S._dm.hands[id]||[]));delete S._dm.hands[id];d.order=d.order.filter(x=>x!==id);if(d.win===id)d.win=null;if(S.phase!=='domino')return;
 if(d.order.length<2)return act(0,{t:'lobby'});if(d.stage==='end')return;if(!d.chain.length&&d.must&&!d.order.some(i=>S._dm.hands[i].includes(d.must)))d.must=null;dmTurn(d.turn===id?nx:d.turn)}
function finish(val,txt){const r=[...S.players].sort((a,b)=>val(b)-val(a));if(val(r[0])>0)r.filter(p=>val(p)===val(r[0])).forEach(p=>p.wins++);
 S.phase='results';S.res=r.map(p=>({id:p.id,name:p.name,txt:txt(p),top:val(p)===val(r[0])&&val(p)>0}));deadline=0}
setInterval(()=>{ // ساعة اللعبة
 if(S&&host&&deadline&&Date.now()>=deadline){
  if(S.phase==='trivia'){S.tr.stage==='ask'?reveal():nextQ();push()}
  else if(GX[S.phase]){GX[S.phase].tick();push()}
  else if(S.phase==='domino'){dmAuto();push()}
  else if(S.phase==='shayeb'){const h=S.sh;h.stage==='deal'?shDeal():h.stage==='draw'?shDraw(rnd(h.cnt[h.from])):shNext();push()}
  else if(S.phase==='snakes'){const s=S.sn;if(s.stage==='roll'){P(s.turn)?.online?roll():(nextTurn(),push())}
   else{if(s.move.end>=100)finish(p=>s.pos[p.id]||0,p=>s.pos[p.id]>=100?'وصل!':'مربع '+s.pos[p.id]);else if(s.move.again&&P(s.turn)?.online){s.stage='roll';setLeft(15000)}else nextTurn();push()}}}
 const b=$('timer');if(b)b.style.width=Math.max(0,Math.min(100,(deadline-Date.now())/span*100))+'%';
},200);

/* ===== الرسم ===== */
function setVid(v,id){const p=P(id),s=id===me?local:streams[p.peer];if(v.srcObject!==(s||null)){v.srcObject=s||null}if(s&&v.paused)v.play().catch(()=>{})}
function playAll(){document.querySelectorAll('video').forEach(v=>{if(v.srcObject&&v.paused)v.play().catch(()=>{})})}
document.addEventListener('pointerdown',()=>{if(S){audio();playAll()}},{passive:true});
function vid(muted){const v=document.createElement('video');v.autoplay=true;v.playsInline=true;v.setAttribute('playsinline','');v.muted=muted;return v}
const hasPic=p=>p.id===me?camOn:p.cam&&!!streams[p.peer];
function render(){if(!S||me===null||!P(me))return;layout();tiles();stage();
 $('mic').innerHTML=svg('mic',!micOn);$('mic').classList.toggle('off',!micOn);$('mic').setAttribute('aria-pressed',micOn);$('cam').innerHTML=svg('cam',!camOn);$('cam').classList.toggle('off',!camOn);$('cam').setAttribute('aria-pressed',camOn);$('leave').innerHTML=svg('leave')}
function gotState(){render();syncCalls()}
/* اللعبة كبيرة والكاميرات شريط، أو العكس. ألعاب الوشوش بتبدأ بالكاميرات كبيرة */
const faceG=()=>S.phase==='spy'||S.phase==='mafia', bigGame=()=>store.get(faceG()?'viewF':'viewG')??!faceG();
function layout(){const n=S.players.length,play=S.phase!=='lobby'&&S.phase!=='results',on=play&&bigGame(),R=$('room'),b=$('size'),rows=n>6?2:1,dc=n>5?2:1;R.classList.toggle('play',on);R.classList.toggle('many',n>6);R.classList.toggle('shoot',S.phase==='shoot'||S.phase==='padel');R.classList.toggle('padel',S.phase==='padel');
 R.style.setProperty('--pc',Math.ceil(n/rows));let ph=n>6?60:n>4?72:88;if((S.phase==='snakes'||S.phase==='ludo')&&innerWidth<900)ph=Math.max(ph-8,Math.min(n>6?92:132,(innerHeight-innerWidth-176)/rows)); // اللوحة مربعة، فاللي يفضل من الطول يروح للكاميرات
 R.style.setProperty('--ph',Math.round(ph)+'px');R.style.setProperty('--dc',dc);R.style.setProperty('--dr',Math.ceil(n/dc));R.style.setProperty('--rr',Math.ceil(n/(n<=2?1:n<=8?2:3)));
 b.hidden=!play;b.innerHTML=svg(on?'faces':'size');b.setAttribute('aria-label',on?'كبّر الكاميرات':'كبّر اللعبة');b.title=on?'كبّر الكاميرات':'كبّر اللعبة'}
function tiles(){
 const box=$('tiles'),n=S.players.length,c=n<=2?2:n<=3?3:n<=4?4:n<=6?3:n<=8?4:n<=10?5:6,cc=n>8?innerHeight<740?6:4:c;box.style.setProperty('--c',cc);box.style.setProperty('--cd',n<=2?1:n<=8?2:3);const face=(S.phase==='spy'||S.phase==='mafia')&&n>4&&n<7&&innerHeight>780&&innerWidth<900;if(face)box.style.setProperty('--c',2);box.style.setProperty('--ar',face?'3/2':n>4&&n<=6?'4/3':1);
 for(const e of[...box.children])if(!P(+e.dataset.id))e.remove();
 for(const p of S.players){
  let e=box.querySelector(`[data-id="${p.id}"]`);
  if(!e){e=document.createElement('button');e.className='tile';e.dataset.id=p.id;e.innerHTML='<span class="ini"></span><span class="badge"></span><span class="mute">'+svg('mic',1)+'</span><span class="nm"><bdi></bdi><b></b></span>';e.prepend(vid(p.id===me));box.append(e);
   e.onclick=()=>{if(GX[S.phase]?.tap?.(p.id))return;if(host&&p.id!==0)ask('تخرّج '+P(p.id)?.name+' من الغرفة؟ مش هيقدر يرجع لها.',[['خرّجه','red',()=>kick(p.id)],['لأ','teal']])}}
  e.style.setProperty('--c1',p.color);setVid(e.firstChild,p.id);
  e.classList.toggle('me',p.id===me);e.classList.toggle('nocam',!hasPic(p));e.classList.toggle('gone',!p.online);e.classList.toggle('muted',!(p.id===me?micOn:p.mic));
  e.querySelector('.ini').textContent=[...p.name][0];e.querySelector('bdi').textContent=p.id===me?'أنا':p.name;
  const t=S.tr,b=e.querySelector('.badge');let bt='',bad=false,on=false,sc='',src=false,dead=false;
  if(S.phase==='trivia'){sc=p.score;if(t.stage==='ask')bt=t.answered.includes(p.id)?'جاوب':'';else{const g=t.gain[p.id];bt=g?'+'+g:t.picks[p.id]===undefined?'':'غلط';bad=!g}on=t.stage==='reveal'&&!!t.gain[p.id]}
  else if(S.phase==='snakes'){sc=disp[p.id]||S.sn.pos[p.id]||'';on=S.sn.turn===p.id}
  else if(S.phase==='shayeb'){const h=S.sh;sc=h.cnt[p.id]?h.cnt[p.id]:'';on=h.stage!=='deal'&&h.turn===p.id;src=h.stage==='draw'&&h.from===p.id;bt=h.safe.includes(p.id)?'أمان':''}
  else if(S.phase==='domino'){const d=S.dm;sc=d.cnt[p.id]??'';on=d.stage!=='end'&&d.turn===p.id;bt=d.target&&d.order.includes(p.id)?p.score:d.order.includes(p.id)?'':'بيتفرج'}
  else if(GX[S.phase]){const x=GX[S.phase].tile(p);sc=x.sc??'';bt=x.bt||'';bad=!!x.bad;on=!!x.on;src=!!x.src;dead=!!x.dead}
  else if(p.wins)bt='فاز '+p.wins;
  b.textContent=bt;b.classList.toggle('bad',bad);e.querySelector('.nm b').textContent=sc;e.classList.toggle('on',on);e.classList.toggle('src',src);e.classList.toggle('dead',dead);e.classList.toggle('spec',bt==='بيتفرج')}
}
let stageKey='',disp={},lastMove=null,beeped='';
const OLD='<path d="M18 20 20 9l7 6 5-8 5 8 7-6 2 11z" fill="#f6b93b" stroke="#33060f" stroke-width="1.5"/><path d="M18 21h28v13c0 14-7 23-14 23s-14-9-14-23z" fill="#e9e4dc" stroke="#33060f" stroke-width="1.5"/><path d="M21 21h22v11c0 4-5 6-11 6s-11-2-11-6z" fill="#e8b48c"/><path d="M24 25h6M34 25h6" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="27" cy="29" r="1.7"/><circle cx="37" cy="29" r="1.7"/><path d="M22 37c4-5 8-4 10-2 2-2 6-3 10 2-4 2-8 2-10 0-2 2-6 2-10 0z" fill="#fff" stroke="#33060f"/><path d="M29 42q3 2 6 0" fill="none" stroke="#c22a36" stroke-width="2"/>';
const GI={domino:'<svg viewBox="0 0 64 64"><g transform="rotate(14 32 32)"><rect x="18" y="4" width="28" height="56" rx="5" fill="#fffaf0" stroke="#33060f" stroke-width="2"/><path d="M22 32h20" stroke="#33060f" stroke-width="2"/><g fill="#111"><circle cx="25" cy="11" r="3"/><circle cx="32" cy="18" r="3"/><circle cx="39" cy="25" r="3"/><circle cx="25" cy="39" r="3"/><circle cx="39" cy="39" r="3"/><circle cx="25" cy="53" r="3"/><circle cx="39" cy="53" r="3"/></g></g></svg>',shayeb:'<svg viewBox="0 0 64 64"><rect x="9" y="2" width="46" height="60" rx="7" fill="#fff"/>'+OLD+'</svg>',trivia:'<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#f6b93b"/><path d="M23 25a9 9 0 1 1 13 8c-3 2-4 3-4 7" fill="none" stroke="#33060f" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="49" r="4" fill="#33060f"/></svg>',snakes:'<svg viewBox="0 0 64 64"><rect x="4" y="4" width="56" height="56" rx="8" fill="#fff3dc"/><path d="M14 54 26 10M26 56 38 12M17 44l12 3M20 33l12 3M23 22l12 3" stroke="#b85c00" stroke-width="4" stroke-linecap="round"/><path d="M52 12c-12 6 6 14-4 22s4 12-4 20" fill="none" stroke="#3d7a28" stroke-width="7" stroke-linecap="round"/><circle cx="52" cy="12" r="5" fill="#3d7a28"/></svg>'};
function stage(){
 const st=$('stage'),hostN=esc(P(0)?.name||'');
 if(S.phase==='lobby'){stageKey='lobby';lastMove=null;disp={};
  const dis=host?'':'disabled';
  st.innerHTML=`<div class="panel"><h2>${host?'هنلعب إيه؟':'مستنيين '+`<bdi>${hostN}</bdi>`+' يبدأ'}</h2>
  <div class="games">${[['trivia','مسابقة المعلومات','#b85c00'],['snakes','السلم والتعبان','#0b7774'],['shayeb','الشايب','#7a3b9a'],['domino','الدومينو','#2a5caa'],...Object.entries(GX).map(([k,g])=>[k,g.name,g.color])].map(([k,t,c])=>`<button class="game ${S.game===k?'sel':''}" style="background:${c}" data-a="game" data-v="${k}" ${dis}>${GI[k]||GX[k].icon}<span>${t}</span></button>`).join('')}</div>
  ${host&&S.game==='trivia'?`<div class="chips">${['الكل',...Object.keys(QUESTIONS)].map(c=>`<button class="chip ${S.cat===c?'sel':''}" data-a="cat" data-v="${c}">${c}</button>`).join('')}</div><div class="chips">${[10,15,20].map(c=>`<button class="chip ${S.count===c?'sel':''}" data-a="count" data-v="${c}">${c===10?"10 أسئلة":c+" سؤال"}</button>`).join('')}</div>`:''}
  ${host&&S.game==='snakes'?`<p>${S.players.length>6?'بزهرين عشان العدد كبير، والدبل يلعب تاني.':'بزهر واحد، واللي يجيب 6 يلعب تاني.'} أول واحد يوصل 100 يكسب.</p>`:''}
  ${host&&S.game==='domino'?`<div class="chips">${[[0,'دور واحد'],[101,'لحد 101 نقطة']].map(([v,t])=>`<button class="chip ${(S.dlen||0)===v?'sel':''}" data-a="dlen" data-v="${v}">${t}</button>`).join('')}</div>${S.players.length>4?'<p>4 بيلعبوا والباقي بيتفرج، والكسبان يكمل مع اللي عليهم الدور.</p>':'<p>7 أحجار لكل لاعب، واللي مش معاه يسحب من الباقي.</p>'}`:''}
  ${host&&S.game==='shayeb'?'<p>ارمي الأجواز واسحب ورقة من اللي جنبك. اللي يفضل معاه الشايب في الآخر يخسر.</p>':''}
  ${host&&GX[S.game]?`${GX[S.game].opts?`<div class="chips">${GX[S.game].opts().map(([k,v,t,on])=>`<button class="chip ${on?'sel':''}" data-a="opt" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`:''}<p>${GX[S.game].info}</p>`:''}
  ${GX[S.game]?.picker?.()||''}
  ${host?`<button class="btn red" data-a="start">ابدأ اللعب</button><div class="row"><button class="btn teal" style="flex:1" data-a="invite">ادعي أصحابك</button><button class="btn gold" data-a="lock">${S.locked?'افتح الغرفة':'اقفل الغرفة'}</button></div>`:''}
  <p>${S.players.length===1?'لسه مفيش حد غيرك. ابعت الكود لأصحابك.':'في الغرفة '+S.players.length+' من '+MAX+(S.locked?' والغرفة مقفولة على اللي فيها':'')}</p></div>`}
 else if(S.phase==='trivia'){const t=S.tr,mine=t.stage==='reveal'?t.picks[me]:pickLocal===t.n?pickI:undefined,done=t.answered.includes(me)||mine!==undefined;
  const k='t'+t.n+t.stage;if(stageKey.split('|')[0]!==k&&t.stage==='reveal')beep(t.gain[me]?[523,659,784]:[220,165]);
  const msg=t.stage==='reveal'?(t.gain[me]?'صح! كسبت '+t.gain[me]+' نقطة':mine===undefined?'الوقت خلص عليك':'غلط، حظ أحسن المرة الجاية'):done?'اتسجلت، مستنيين الباقي…':'';
  const k2=k+done+mine+msg;if(stageKey.split('|')[1]!==k2){st.innerHTML=`<div class="panel"><div class="meta"><span>السؤال ${t.n} من ${t.total}</span><span>جاوب ${t.answered.length} من ${online().length}</span></div><div class="bar"><i id="timer"></i></div><div class="q">${esc(t.q)}</div><div class="opts">${t.opts.map((o,i)=>`<button class="opt ${t.stage==='reveal'?(i===t.correct?'ok':'dim'):done&&i!==mine?'dim':''} ${i===mine?'mine':''}" style="background:${['#c22a36','#0b7774','#2a5caa','#a35200'][i]}" data-a="ans" data-v="${i}" ${done||t.stage==='reveal'?'disabled':''}><bdi>${esc(o)}</bdi></button>`).join('')}</div><div class="msg" aria-live="polite">${msg}</div></div>`}
  else st.querySelector('.meta span:last-child').textContent=`جاوب ${t.answered.length} من ${online().length}`;
  stageKey=k+'|'+k2}
 else if(S.phase==='snakes')snakes(st);
 else if(S.phase==='shayeb')shayeb(st);
 else if(S.phase==='domino')domino(st);
 else if(GX[S.phase]){stageKey='gx';GX[S.phase].view(st)}
 else if(S.phase==='results'){if(stageKey!=='res'){beep([523,659,784,1047],.16)}stageKey='res';const w=S.res.filter(r=>r.top);
  st.innerHTML=`<div class="panel"><h2>${S.head?esc(S.head):S.loser!=null?(S.loser===me?'الشايب طلع معاك إنت!':'الشايب طلع مع '+`<bdi>${esc(P(S.loser)?.name||'')}</bdi>!`):w.length?'مبروك '+w.map(r=>`<bdi>${esc(r.name)}</bdi>`).join(' و')+'!':'محدش كسب المرة دي'}</h2><div class="pod">${S.res.map((r,i)=>`<div class="${r.bad?'los':''}"><span>${i+1}</span><bdi>${esc(r.name)}</bdi><span>${esc(r.txt)}</span></div>`).join('')}</div>${S.loser!=null?`<div class="old">${card(S.king)}</div>`:''}${host?'<button class="btn red" data-a="start">العبوا تاني</button><button class="btn teal" data-a="lobby">اختار لعبة تانية</button>':`<p>مستنيين <bdi>${hostN}</bdi> يبدأ دور جديد</p>`}</div>`}
}
let pickLocal=0,pickI;
$('stage').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,v=b.dataset.v;
 if(a==='ans'){pickLocal=S.tr.n;pickI=+v;send({t:'ans',n:S.tr.n,i:+v});if(!host)render()}
 else if(a==='roll')send({t:'roll'});else if(a==='card'){S.sh.hover===+v?send({t:'draw',i:+v}):send({t:'hov',i:+v})}else if(a==='dtile'){if(!e.detail)tapStone(v)}else if(a==='dd'){if(!e.detail)send({t:'dd'})}else if(a==='dside')dropOn(v);
 else if(a==='take')send({t:'draw',i:S.sh.hover});
 else if(a==='gx')GX[S.phase]?.click?.(b.dataset,b);else if(a==='char')send({t:'char',i:+v});else if(a==='opt')send({t:'pick',[b.dataset.k]:+v});
 else if(a==='start'&&online().length<minP())ask('اللعبة دي محتاجة '+(minP()===2?'لاعبين':minP()+' لاعبين')+' على الأقل.');else if(a==='invite')invite();else if(a==='game')send({t:'pick',game:v});else if(a==='cat')send({t:'pick',cat:v});else if(a==='dlen')send({t:'pick',dlen:+v});else if(a==='count')send({t:'pick',count:+v});
 else send({t:a})});
/* ترابيزة الشايب */
const RK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],NAME={A:'آس',J:'ولد',Q:'بنت',K:'الشايب'};
const card=(c,x='')=>`<span class="pc ${x}" role="img" aria-label="${NAME[rk(c)]||rk(c)}" style="background-position:${RK.indexOf(rk(c))/12*100}% ${'hdsc'.indexOf(c.slice(-1))/3*100}%"></span>`;
// مروحة: كل ورقة في خانة بتضيق لوحدها لما العدد يزيد، والورق فوق بعضه
function fan(cards,per,cls=''){const rows=[],n=Math.ceil(cards.length/per)||1,q=Math.ceil(cards.length/n);for(let i=0;i<cards.length;i+=q)rows.push(cards.slice(i,i+q));
 return`<div class="fan ${cls}">${rows.map(a=>`<div class="fr">${a.map((c,i)=>{const d=i-(a.length-1)/2,k=Math.min(4,26/a.length);return`<span class="sl" style="--r:${(d*k).toFixed(2)}deg;--y:${(d*d*k*.32).toFixed(1)}px">${c}</span>`}).join('')}</div>`).join('')}</div>`}
let shKey='',shSeq=0;
function shayeb(st){const h=S.sh,my=h.turn===me,isSrc=h.from===me,nm=i=>`<bdi>${esc(P(i)?.name||'')}</bdi>`,inG=h.order.includes(me),safe=h.safe.includes(me),hand=mine.hand;
 const key=JSON.stringify([h,hand,mine.got,S.players.map(p=>p.name)]);if(shKey===key&&st.querySelector('.sh'))return;shKey=key;stageKey='sh';
 let top='',mid='';
 if(h.stage==='deal'){top='الورق اتوزع';mid='<p class="msg">الأجواز المتعلّمة هتترمي لوحدها دلوقتي</p>'}
 else if(h.stage==='draw'){top=my?'دورك! اسحب ورقة من '+nm(h.from):isSrc?'الدور على '+nm(h.turn)+'، والسحب منك':'الدور على '+nm(h.turn)+'، والسحب من '+nm(h.from);
  if(!isSrc)mid=fan(Array.from({length:h.cnt[h.from]},(_,i)=>`<button class="pc bk ${h.hover===i?'up':''}" data-a="card" data-v="${i}" aria-label="ورقة ${i+1}" ${my?'':'disabled'}></button>`),innerWidth<900?7:13)+(my?`<button class="btn gold" data-a="take" ${h.hover===null?'disabled':''}>${h.hover===null?'اختار ورقة':'اسحب الورقة دي'}</button>`:'');
  else mid='<p class="msg">امسك وشك! الورقة المرفوعة هي اللي عينه عليها</p>'}
 else{const l=h.last,y=l.id===me;top=y?'سحبت من '+nm(l.from):'ورقة '+(l.from===me?'منك':'من '+nm(l.from))+' راحت لـ '+nm(l.id);
  mid=l.pair?`${fan(l.pair.map(c=>card(c)),7,'pair')}<p class="msg">${y?'عملت جوز!':'جوز واترمى'}</p>`:y&&mine.got?`${fan([card(mine.got)],7)}<p class="msg">${mine.got[0]==='K'?'الشايب معاك! متبيّنش':'مفيش جوز'}</p>`:fan(['<span class="pc bk"></span>'],7)+'<p class="msg">مفيش جوز</p>'}
 const cn={};hand.forEach(c=>cn[rk(c)]=(cn[rk(c)]||0)+1);const left={...cn};for(const k in left)left[k]-=left[k]%2;
 const me_=!inG?'<p class="msg">بتتفرج على الدور ده، وهتدخل في اللي بعده</p>':safe?'<p class="msg">نجيت من الشايب! اتفرج على الباقي</p>':`<div class="mh"><b>ورقك</b>${h.stage==='draw'&&hand.length>1&&!my?'<button class="chip" data-a="shuf">لخبط ورقي</button>':''}</div>${fan((h.stage==='deal'?[...hand].sort((a,b)=>rk(a).localeCompare(rk(b))):hand).map((c,i)=>card(c,h.stage==='deal'?(left[rk(c)]-->0?'pr':''):isSrc&&h.stage==='draw'&&h.hover===i?'up':'')),13,'hand')}`;
 st.innerHTML=`<div class="panel sh"><h2>${top}</h2><div class="bar"><i id="timer"></i></div><div class="mid">${mid}</div>${me_}</div>`;
 const bk=h.stage==='draw'&&my?'s'+(h.last?.seq||0):'';if(bk&&beeped!==bk){beep([660,880]);beeped=bk;navigator.vibrate?.(80)}
 if(h.stage==='moving'&&shSeq!==h.last.seq){shSeq=h.last.seq;beep(h.last.pair?[523,784]:mine.got?.[0]==='K'?[300,240,180]:[330],.09)}
}
/* ترابيزة الدومينو */
let dsel=null,dmSnd='',dmKey='';
const DP={0:[],1:[4],2:[2,6],3:[2,4,6],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,3,6,2,5,8]};
const face=(n,cy)=>DP[n].map(i=>`<circle cx="${((i%3-1)*.265).toFixed(3)}" cy="${(cy+(Math.floor(i/3)-1)*.265).toFixed(3)}" r=".098" fill="#141014"/>`).join('');
const stone=(a,b,cls='')=>`<g class="${cls}"><rect x="-.47" y="-.95" width=".94" height="1.94" rx=".13" fill="#8f7f63"/><rect x="-.47" y="-.97" width=".94" height="1.9" rx=".13" fill="#fffaf0" class="fc"/><path d="M-.36 -.02H.36" stroke="#5e5240" stroke-width=".035"/>${face(a,-.5)}${face(b,.46)}<circle cy="-.02" r=".075" fill="#d9a441" stroke="#8a6420" stroke-width=".02"/></g>`;
/* السلسلة بتبدأ من النص، وكل طرف بيلف لما يوصل للحرف */
function chainLay(ch,org,L){const out=[];if(!ch.length)return out;const f=ch[org],db=f[0]===f[1];out[org]={x:0,y:0,r:db?0:-90,a:f[0],b:f[1]};
 for(const[side,s]of[['r',1],['l',-1]]){let x=(db?.5:1)*s,y=0,dx=s,turned=false;
  for(let i=org+s;i>=0&&i<ch.length;i+=s){const t=ch[i],a=side==='r'?t[0]:t[1],b=side==='r'?t[1]:t[0],dbl=a===b&&!turned,len=dbl?1:2;
   if(!turned&&x*dx+len>L){out[i]={x:x+dx*.5,y:y+s*.5,r:s>0?0:180,a,b};x+=dx;y+=2*s;dx=-dx;turned=true;continue}
   out[i]=dbl?{x:x+dx*.5,y,r:0,a,b}:{x:x+dx,y,r:dx>0?-90:90,a,b};x+=dx*len;turned=false}}
 return out}
function myMoves(){const d=S.dm;if(d.turn!==me||d.stage!=='play')return[];const h=mine.hand;if(!d.chain.length)return(d.must&&h.includes(d.must)?[d.must]:h).map(t=>({t,s:['r']}));
 return h.map(t=>({t,s:[...(t.includes(d.ends[0])?['l']:[]),...(t.includes(d.ends[1])?['r']:[])]})).filter(x=>x.s.length)}
const BACK='<svg viewBox="-.5 -1 1 2"><rect x="-.47" y="-.95" width=".94" height="1.94" rx=".13" fill="#8f7f63"/><rect x="-.47" y="-.97" width=".94" height="1.9" rx=".13" fill="#f3e9d2"/><path d="M0 -.5 .25 -.02 0 .46 -.25 -.02z" fill="none" stroke="#b79a62" stroke-width=".06"/></svg>';
const LIM=()=>innerWidth>=900?9:bigGame()&&innerHeight>740?4.4:5.6;
/* مكان الحجر لو نزل على الطرف ده */
function nextSpot(t,side){const d=S.dm,c=d.chain;if(!c.length)return chainLay([t],0,LIM())[0];
 if(side==='r'){const e=d.ends[1];return chainLay([...c,t[0]===e?t:t[1]+t[0]],d.org,LIM()).at(-1)}
 const e=d.ends[0];return chainLay([t[1]===e?t:t[1]+t[0],...c],d.org+1,LIM())[0]}
/* الأماكن المنوّرة على الترابيزة للحجر المختار */
function ghosts(t){dsel=t;const g=$('gh'),m=t&&myMoves().find(x=>x.t===t);document.querySelectorAll('.ds').forEach(b=>b.classList.toggle('sel',b.dataset.v===t));if(!g)return;
 g.innerHTML=m?m.s.map(k=>{const p=nextSpot(t,k);return`<g class="gs" data-a="dside" data-v="${k}" transform="translate(${p.x} ${p.y}) rotate(${p.r})"><rect x="-.9" y="-1.3" width="1.8" height="2.6" fill="transparent"/>${stone(p.a,p.b)}<rect class="gl" x="-.47" y="-.97" width=".94" height="1.94" rx=".13"/></g>`}).join(''):''}
function dropOn(k){const t=dsel;if(!t||!myMoves().some(x=>x.t===t&&x.s.includes(k)))return;ghosts(null);send({t:'dp',id:t,s:k})}
function tapStone(t){const m=myMoves().find(x=>x.t===t);if(!m)return;if(dsel===t)return ghosts(null);ghosts(t);if(m.s.length===1)dropOn(m.s[0])}
/* الجرّ بالصباع أو الماوس */
let drag=null;
function endDrag(){if(!drag)return;drag.el?.remove();drag=null;document.querySelectorAll('.ds.lift').forEach(b=>b.classList.remove('lift'))}
const near=(x,y)=>{const b=document.querySelector('.dm .mid')?.getBoundingClientRect();if(!b||x<b.left-30||x>b.right+30||y<b.top-50||y>b.bottom+10)return null;
 let best=null,bd=1e9;document.querySelectorAll('.gs').forEach(g=>{const q=g.getBoundingClientRect(),D=Math.hypot(q.left+q.width/2-x,q.top+q.height/2-y);if(D<bd){bd=D;best=g}});return best};
$('stage').addEventListener('pointerdown',e=>{const b=e.target.closest('.ds.ok,.bone.need button');if(!b||drag||e.button)return;drag={id:e.pointerId,b,t:b.dataset.v,x:e.clientX,y:e.clientY,on:false,up:e.pointerType==='touch'?46:0,pre:dsel};try{b.setPointerCapture(e.pointerId)}catch{}});
$('stage').addEventListener('pointermove',e=>{const g=drag;if(!g||e.pointerId!==g.id)return;
 if(!g.on){if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<7)return;g.on=true;const w=g.b.getBoundingClientRect().width;g.el=document.createElement('div');g.el.className='fly';g.el.style.width=Math.max(38,w)+'px';g.el.innerHTML=g.b.querySelector('svg').outerHTML;document.body.append(g.el);if(g.t){ghosts(g.t);g.b.classList.add('lift')}}
 const y=e.clientY-g.up;g.el.style.left=e.clientX+'px';g.el.style.top=y+'px';if(g.t){const n=near(e.clientX,y);document.querySelectorAll('.gs').forEach(q=>q.classList.toggle('hot',q===n))}});
$('stage').addEventListener('pointerup',e=>{const g=drag;if(!g||e.pointerId!==g.id)return;const n=g.on&&g.t?near(e.clientX,e.clientY-g.up):null;endDrag();
 if(!g.t)return send({t:'dd'});if(!g.on)return tapStone(g.t);n?dropOn(n.dataset.v):ghosts(null)});
$('stage').addEventListener('pointercancel',()=>{if(drag){endDrag();ghosts(null)}});
function domino(st){const d=S.dm,my=d.turn===me,nm=i=>`<bdi>${esc(P(i)?.name||'')}</bdi>`,mv=myMoves(),inG=d.order.includes(me);
 const wide=innerWidth>=900,key=JSON.stringify([d,mine.hand,wide,LIM(),S.players.map(p=>[p.name,p.score])]);if(dmKey===key&&st.querySelector('.dm'))return;dmKey=key;stageKey='dm';dsel=null;endDrag();
 const lay=chainLay(d.chain,d.org,LIM()),lastI=d.last?d.last.side==='o'?0:d.last.side==='l'?0:d.chain.length-1:-1;
 let x0=-4,x1=4,y0=-2,y1=2;[...lay,...['00','01'].flatMap(t=>['l','r'].map(k=>nextSpot(t,k)))].forEach(t=>{x0=Math.min(x0,t.x-1.15);x1=Math.max(x1,t.x+1.15);y0=Math.min(y0,t.y-1.15);y1=Math.max(y1,t.y+1.15)});
 const board=`<svg class="db" viewBox="${x0} ${y0} ${x1-x0} ${y1-y0}">${lay.map((t,i)=>`<g transform="translate(${t.x} ${t.y}) rotate(${t.r})">${stone(t.a,t.b,i===lastI?'lastst':'')}</g>`).join('')}<g id="gh"></g></svg>`;
 const need=my&&d.stage==='play'&&!mv.length&&d.bone>0,bone=d.bone&&d.stage!=='end'?`<div class="bone ${need?'need':''}">${Array.from({length:d.bone},()=>`<span><button data-a="dd" aria-label="اسحب حجر" ${need?'':'disabled'}>${BACK}</button></span>`).join('')}</div>`:'';
 let top='',act_='';
 if(d.stage==='end'){const E=d.end;top=E.win===null?'قفلت وتعادل':E.win===me?'كسبت الدور!':'الدور لـ '+nm(E.win);
  act_=`<p class="msg">${E.block?'اللعب قفل، والأقل عدد هو اللي كسب. ':''}${E.gain?'+'+E.gain+' نقطة':''}</p><div class="rev">${d.order.filter(i=>E.hands[i]?.length).map(i=>`<div>${nm(i)}<span>${E.hands[i].map(t=>`<svg viewBox="-.5 -1 1 2">${stone(t[0],t[1])}</svg>`).join('')}</span></div>`).join('')}</div>`}
 else if(d.stage==='pass')top=my?'مش معاك حاجة تنزل، الدور عدّاك':'الدور عدّى '+nm(d.turn);
 else if(my){top=!mv.length?'مش معاك، خد حجر من المقلوب':d.must?'دورك! ابدأ بالحجر المرفوع':'دورك! جرّ حجر للترابيزة'}
 else top='الدور على '+nm(d.turn);
 const hand=d.stage==='end'?'':!inG?'<p class="msg">بتتفرج على الدور ده</p>':`<div class="mh"><b>أحجارك</b><span>المقلوب: ${d.bone}</span></div><div class="dh">${mine.hand.map(t=>{const ok=mv.some(m=>m.t===t);return`<button class="ds ${ok?'ok':my&&d.stage==='play'?'dim':''} ${dsel===t?'sel':''}" data-a="dtile" data-v="${t}" ${ok?'':'disabled'} aria-label="حجر ${t[0]} و ${t[1]}"><svg viewBox="-.5 -1 1 2">${stone(t[0],t[1])}</svg></button>`}).join('')}</div>`;
 st.innerHTML=`<div class="panel sh dm"><h2>${top}</h2><div class="bar"><i id="timer"></i></div><div class="mid">${board}${bone}</div>${act_}${hand}</div>`;
 const k=d.round+'-'+(d.last?.n||0)+d.stage;if(dmSnd!==k){dmSnd=k;if(d.stage==='end')beep(d.end.win===me?[523,659,784]:[330,262],.13);else if(d.last)beep([190,120],.035,'square');if(my&&d.stage==='play'){setTimeout(()=>beep([660,880]),160);navigator.vibrate?.(80)}}
}
/* لوحة السلم والتعبان */
const xy=n=>{const r=Math.floor((n-1)/10);let c=(n-1)%10;if(r%2)c=9-c;return[c*10+5,95-r*10]};
function boardSvg(){
 const F=['#fff3dc','#f5cf8e','#f2b8a0','#bfe0d3'];let s='';
 for(let n=1;n<=100;n++){const[x,y]=xy(n);s+=`<rect x="${x-5}" y="${y-5}" width="10" height="10" fill="${n===100?'#f6b93b':F[(n*3+Math.floor((n-1)/10))%4]}" stroke="#6d1326" stroke-width=".25"/><text x="${x-4.4}" y="${y-2}" font-size="2.7" font-weight="700" fill="#33060f">${n}</text>`}
 for(const a in LADDERS){const[x,y]=xy(+a),[X,Y]=xy(LADDERS[a]),L=Math.hypot(X-x,Y-y),u=(X-x)/L,v=(Y-y)/L,p=-v*1.7,q=u*1.7;let r='';for(let d=2.4;d<L-1;d+=3.4)r+=`M${x+u*d+p} ${y+v*d+q}L${x+u*d-p} ${y+v*d-q}`;
  const rails=`M${x+p} ${y+q}L${X+p} ${Y+q}M${x-p} ${y-q}L${X-p} ${Y-q}`;s+=`<g stroke-linecap="round" fill="none"><path d="${rails+r}" stroke="#4a2200" stroke-width="1.7"/><path d="${rails+r}" stroke="#e08a1e" stroke-width=".9"/></g>`}
 const SC=['#3d7a28','#7a3b9a','#0b7774','#c22a36'];Object.keys(SNAKES).forEach((h,i)=>{const[x,y]=xy(+h),[X,Y]=xy(SNAKES[h]),L=Math.hypot(X-x,Y-y),u=(X-x)/L,v=(Y-y)/L,k=Math.max(2,Math.round(L/11));let d=`M${x} ${y}`;for(let j=0;j<k;j++){const m=(j+.5)/k*L,e=(j+1)/k*L,w=(j%2?-1:1)*Math.min(6,L/5);d+=`Q${x+u*m-v*w} ${y+v*m+u*w} ${x+u*e} ${y+v*e}`}
  const c=SC[i%4],a=Math.atan2(v,u)*180/Math.PI;s+=`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#1d0308" stroke-width="3"/><path d="${d}" stroke="${c}" stroke-width="2.2"/><path d="${d}" stroke="#fff3dc" stroke-width=".7" stroke-dasharray=".1 2.2"/></g><g transform="translate(${x} ${y}) rotate(${a})"><path d="M-2.6 0h-2M-4.6 0l-1-.8M-4.6 0l-1 .8" stroke="#c22a36" stroke-width=".5" fill="none"/><ellipse rx="3" ry="2.2" fill="${c}" stroke="#1d0308" stroke-width=".4"/><circle cx="-.7" cy="-1" r=".75" fill="#fff"/><circle cx="-.7" cy="1" r=".75" fill="#fff"/><circle cx="-.9" cy="-1" r=".35"/><circle cx="-.9" cy="1" r=".35"/></g>`});
 return`<svg viewBox="0 0 100 100">${s}</svg>`}
const PIP={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const die=n=>`<svg class="die" viewBox="0 0 52 52">${PIP[n].map(i=>`<circle cx="${13+i%3*13}" cy="${13+Math.floor(i/3)*13}" r="5"/>`).join('')}</svg>`;
function place(e,id){const n=disp[id]||1,[x,y]=xy(n),same=S.players.filter(p=>(disp[p.id]||1)===n),i=same.findIndex(p=>p.id===id),m=same.length;let dx=0,dy=0;if(m>1){const a=i/m*2*Math.PI,r=m>5?3.6:2.4;dx=Math.cos(a)*r;dy=Math.sin(a)*r}
 e.style.left=Math.max(4.8,Math.min(95.2,x+dx))+'%';e.style.top=Math.max(4.8,Math.min(95.2,y+dy))+'%'}
function snakes(st){const s=S.sn;
 if(!st.querySelector('#board')){stageKey='sn';disp={...s.pos};lastMove=null;st.innerHTML='<div class="sn"><div id="board">'+boardSvg()+'</div><div class="ctl"><div class="dice"></div><div class="turn"></div><button class="btn red" data-a="roll">ارمي الزهر</button></div><div class="bar" style="width:100%;flex:none"><i id="timer"></i></div></div>';
  if(s.move&&s.stage==='moving')disp[s.move.id]=s.move.from;else lastMove=s.move?.seq;fit()}
 const b=$('board');for(const e of[...b.querySelectorAll('.tok')])if(!P(+e.dataset.id))e.remove();
 for(const p of S.players){if(!(p.id in disp))disp[p.id]=s.pos[p.id]||1;let e=b.querySelector(`.tok[data-id="${p.id}"]`);if(!e){e=document.createElement('div');e.className='tok';e.dataset.id=p.id;e.append(document.createElement('span'),vid(true));b.append(e)}
  e.style.setProperty('--c1',p.color);e.classList.toggle('me',p.id===me);e.classList.toggle('nocam',!hasPic(p));e.classList.toggle('act',s.turn===p.id);e.firstChild.textContent=[...p.name][0];setVid(e.lastChild,p.id);place(e,p.id)}
 const mine=s.turn===me,go=mine&&s.stage==='roll',btn=st.querySelector('.ctl .btn');btn.hidden=!go;
 st.querySelector('.turn').innerHTML=go?'دورك!':s.stage==='roll'?`دور <bdi>${esc(P(s.turn)?.name||'')}</bdi>`:s.move?.again?'رمية تانية!':'';
 if(!st.querySelector('.die'))st.querySelector('.dice').innerHTML=(s.move?.dice||(s.two?[6,6]:[6])).map(die).join('');
 const bk=go?'r'+(s.move?.seq||0):'';if(bk&&beeped!==bk){beep([660,880]);beeped=bk;navigator.vibrate?.(80)}
 if(s.move&&s.move.seq!==lastMove){lastMove=s.move.seq;animate(s.move,st)}
}
const zz=t=>new Promise(r=>setTimeout(r,t));
async function animate(m,st){
 const live=()=>S?.phase==='snakes'&&lastMove===m.seq,box=st.querySelector('.dice'),upd=()=>{if(S?.phase!=='snakes')return;document.querySelectorAll('.tok').forEach(e=>place(e,+e.dataset.id));tiles()};
 box.classList.add('shake');for(let i=0;i<6;i++){if(!live())break;box.innerHTML=m.dice.map(()=>die(1+rnd(6))).join('');beep([180+rnd(120)],.04,'square');await zz(110)}
 box.classList.remove('shake');box.innerHTML=m.dice.map(die).join('');await zz(200);
 for(let n=m.from+1;n<=m.land&&live();n++){disp[m.id]=n;upd();beep([440],.05);await zz(170)}
 if(live()&&m.end!==m.land){const e=document.querySelector(`.tok[data-id="${m.id}"]`);e?.classList.add('slide');disp[m.id]=m.end;upd();beep(m.end>m.land?[523,659,784,988]:[400,320,250,180]);await zz(650);e?.classList.remove('slide')}
 if(S?.phase==='snakes'){disp[m.id]=S.sn.move.seq===m.seq?S.sn.pos[m.id]:m.end;upd()}
}
function fit(){const b=$('board');if(b)b.style.setProperty('--bs',Math.max(200,$('stage').clientHeight-94)+'px')}
new ResizeObserver(fit).observe($('stage'));
addEventListener('resize',()=>{if(S&&me!==null)layout()});

/* ===== أزرار عامة ===== */
function ask(t,bs=[['تمام','teal']]){$('dlgt').textContent=t;$('dlgb').textContent='';for(const[l,c,f]of bs){const b=document.createElement('button');b.className='btn '+c;b.textContent=l;b.onclick=()=>{$('dlg').close();f?.()};$('dlgb').append(b)}if(!$('dlg').open)$('dlg').showModal()}
function invite(){window.SOC.open()}
$('codebtn').onclick=invite;$('mic').onclick=toggleMic;$('size').onclick=()=>{store.set(faceG()?'viewF':'viewG',!bigGame());render()};$('cam').onclick=toggleCam;
$('leave').onclick=()=>(document.pointerLockElement&&document.exitPointerLock(),0)||ask(host?'لو خرجت الغرفة هتتقفل على الكل. تخرج؟':'تخرج من الغرفة؟',[['اخرج','red',()=>{if(host)store.set('host',null);cleanup();show('home');boot()}],['خليني','teal']]);
$('create').onclick=()=>start(true);
const digits=s=>s.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/\D/g,'');
$('code').oninput=e=>e.target.value=digits(e.target.value).slice(0,6);
$('join').onclick=()=>{const c=digits($('code').value);if(c.length!==6)return $('err').textContent='كود الغرفة 6 أرقام.';start(false,c)};
$('code').onkeydown=e=>{if(e.key==='Enter')$('join').click()};
let bip;addEventListener('beforeinstallprompt',e=>{e.preventDefault();bip=e});
const standalone=matchMedia('(display-mode:standalone)').matches||navigator.standalone, droid=/Android/.test(navigator.userAgent), getApk=()=>{location.href=location.origin+location.pathname.replace(/[^/]*$/,'')+'lamma.apk'};
let oldApp=false;try{oldApp=!!APP&&APP.version()<APK}catch{}
$('install').hidden=APP?!oldApp:!!standalone;$('install').textContent=oldApp?'فيه نسخة أحدث من التطبيق. نزّلها':droid?'نزّل تطبيق أندرويد (APK)':'ثبّت التطبيق على جهازك';
$('install').onclick=()=>{if(droid)return ask('بعد التنزيل افتح الملف ودوس «تثبيت». لو الموبايل سألك، اسمح بالتثبيت من المتصفح.',[['نزّل','red',getApk],['رجوع','teal']]);
 if(bip){bip.prompt();bip=null;return}
 const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 ask(ios?'على الآيفون: افتح الصفحة من سفاري، دوس على زرار المشاركة، واختار «إضافة إلى الشاشة الرئيسية».':'من قايمة المتصفح (التلات نقط) اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».')};
/* التطبيق بينادي دول: زرار الرجوع، وفتح لينك غرفة */
window.lammaBack=()=>{const d=document.querySelector('dialog[open]');if(d){d.close();return true}if(S){$('leave').click();return true}return false};
window.lammaCode=c=>{if(!S&&/^\d{6}$/.test(c))$('code').value=c};
function boot(){busy(false);$('name').value=$('name').value||store.get('name')||'';const h=/^#(\d{6})$/.exec(location.hash);if(h)$('code').value=h[1];
 const o=store.get('host'),r=$('resume');r.hidden=!(o&&Date.now()-o.at<6e5);if(!r.hidden){r.textContent='ارجع لغرفتك '+o.code;r.onclick=()=>start(true,o.code,o)}}
addEventListener('hashchange',()=>{if(!S)boot()});
(()=>{let s='';const L=[[96,16,'#33060f'],[90,16,'#0f8a86'],[74,16,'#fff3dc'],[62,8,'#d8343f']];for(const[r,k,c]of L)for(let i=0;i<k;i++)s+=`<path transform="rotate(${i*360/k})" fill="${c}" d="M0 0Q${r*2.2/k} ${-r*.7} 0 ${-r}Q${-r*2.2/k} ${-r*.7} 0 0"/>`;
 for(let i=0;i<16;i++){const a=(i+.5)*Math.PI/8;s+=`<circle cx="${84*Math.cos(a)}" cy="${84*Math.sin(a)}" r="5" fill="#f6b93b"/>`}$('rosette').innerHTML=s+'<circle r="52" fill="#33060f"/><circle r="49" fill="#f6b93b"/>'})();
boot();

/* ===== التحديث التلقائي =====
   بيسأل عن رقم آخر نسخة: عند الفتح، ولما ترجع للعبة، وكل 5 دقايق. لو فيه جديد بينزل لوحده،
   ولو إنت جوه غرفة بيستنى لحد ما تخرج منها. */
let newVer=0;
const swReg='serviceWorker'in navigator&&isSecureContext?navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>null):Promise.resolve(null);
async function checkUpdate(){try{const j=await(await fetch('version.json?t='+Date.now(),{cache:'no-store'})).json();if(j.v>VER){newVer=j.v;applyUpdate()}}catch{}}
async function applyUpdate(){
 if(!newVer||peer||!$('ban').hidden||$('create').disabled||/^(name|code)$/.test(document.activeElement?.id))return;
 const t=store.get('upd');if(t&&t.v===newVer&&Date.now()-t.at<60000)return; // لو السيرفر لسه بيوزّع النسخة، نستنى دقيقة ونجرّب تاني
 store.set('upd',{v:newVer,at:Date.now()});if($('name').value.trim())store.set('name',$('name').value.trim());
 if(/^\d{6}$/.test($('code').value))try{history.replaceState(null,'','#'+$('code').value)}catch{}
 try{await(await swReg)?.update()}catch{}location.reload()}
setInterval(()=>newVer?applyUpdate():0,4000);setInterval(checkUpdate,300000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});addEventListener('online',checkUpdate);
{const l=store.get('ver');if(l&&l<VER){$('upd').hidden=false;setTimeout(()=>$('upd').hidden=true,6000)}store.set('ver',VER)}
checkUpdate();
