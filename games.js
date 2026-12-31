'use strict';
/* الجاسوس، أتوبيس كومبليه، المافيا، لودو
   كل لعبة: start/tick/act/kick بيشتغلوا عند صاحب الغرفة بس، وview/tile/click عند الكل.
   S.g = اللي الكل يشوفه، S._g = السري، وpriv(id) = اللي يوصل للاعب ده بس. */
const nm=i=>`<bdi>${esc(P(i)?.name||'')}</bdi>`, on1=i=>P(i)?.online;
const paint=(st,key,html)=>{key=S.gid+'|'+key;if(st.dataset.k===key&&st.firstChild&&st.querySelector('.gxp'))return false;st.dataset.k=key;st.innerHTML=html;return true};
const top_=(votes,ids)=>{const c={};for(const i of ids)if(votes[i]!==undefined)c[votes[i]]=(c[votes[i]]||0)+1;const m=Math.max(0,...Object.values(c));return{c,win:Object.keys(c).filter(k=>c[k]===m).map(Number)}};
const who=(ids,sel,act)=>`<div class="who">${ids.map(i=>`<button class="chip ${sel===i?'sel':''}" data-a="gx" data-g="${act}" data-v="${i}" aria-pressed="${sel===i}">${i===me?'أنا':nm(i)}</button>`).join('')}</div>`;
const panel=(h,body,bar=true)=>`<div class="panel sh gxp"><h2>${h}</h2>${bar?'<div class="bar"><i id="timer"></i></div>':''}${body}</div>`;
function endGame(head,res){S.phase='results';S.head=head;S.res=res;res.filter(r=>r.top).forEach(r=>{const p=P(r.id);if(p)p.wins++});deadline=0}

const WORDS={
 'أماكن':['مطار','مستشفى','مدرسة','شاطئ','سينما','مطعم','فندق','مسجد','سوق','حديقة حيوان','محطة قطر','صالون حلاقة','مكتبة','ملعب كورة','صيدلية','موقع بناء'],
 'أكل':['كشري','ملوخية','بيتزا','محشي','فول','طعمية','كبسة','شاورما','كنافة','بسبوسة','مكرونة بشاميل','سمك مشوي','آيس كريم','بطيخ','عيش بلدي','رز بلبن'],
 'حيوانات':['أسد','فيل','زرافة','قرد','جمل','تمساح','بطريق','نحلة','قطة','حصان','سلحفاة','دولفين','نعامة','أرنب','ديك','عقرب'],
 'مهن':['دكتور','مهندس','مدرس','طباخ','طيار','نجار','سباك','حلاق','صياد','مساح','ظابط','سواق','مصور','فلاح','رجل إطفاء','محامي'],
 'حاجات في البيت':['تلاجة','غسالة','مكنسة','سرير','مخدة','مراية','ساعة حائط','مروحة','كنبة','ريموت','غلاية','مفتاح','شاحن','ستارة','سجادة','مكواة']};

const GX={
/* ================= الجاسوس ================= */
spy:{name:'الجاسوس',color:'#33353f',min:3,info:'الكل بيشوف الكلمة ما عدا الجاسوس. اسألوا بعض من غير ما تكشفوها، وبعدين صوّتوا.',
 icon:'<svg viewBox="0 0 64 64"><path d="M8 26c8-4 40-4 48 0l-9-3-4-13c-4-3-7 1-11 1s-7-4-11-1l-4 13z" fill="#f6b93b"/><circle cx="21" cy="37" r="9" fill="#fff3dc"/><circle cx="43" cy="37" r="9" fill="#fff3dc"/><path d="M30 36h4M14 50c10 8 26 8 36 0" stroke="#fff3dc" stroke-width="4" fill="none" stroke-linecap="round"/><path d="m18 33 6 8m16-8 6 8" stroke="#33353f" stroke-width="3"/></svg>',
 start(){const ids=shuf(online().map(p=>p.id)),cats=Object.keys(WORDS),cat=cats[rnd(cats.length)],used=S.spyUsed||[];let pool=WORDS[cat].filter(w=>!used.includes(w));if(!pool.length)pool=WORDS[cat];const word=pool[rnd(pool.length)];S.spyUsed=[...used,word].slice(-60);
  S._g={spy:ids[rnd(ids.length)],word,votes:{}};S.g={ids,cat,stage:'role',ask:0,early:[],voted:[]};setLeft(9000)},
 priv(id){return S.g.ids.includes(id)?{spy:S._g.spy===id,word:S._g.spy===id?null:S._g.word,vote:S._g.votes[id]}:null},
 talk(k){const g=S.g;while(k<g.ids.length&&!on1(g.ids[k]))k++;if(k>=g.ids.length)return this.vote();g.ask=k;let j=(k+1)%g.ids.length;while(!on1(g.ids[j])&&j!==k)j=(j+1)%g.ids.length;g.to=g.ids[j];g.stage='talk';setLeft(45000)},
 vote(){S.g.stage='vote';setLeft(35000)},
 count(){const g=S.g,t=top_(S._g.votes,g.ids);g.votes=S._g.votes;g.spy=S._g.spy;if(t.win.length===1&&t.win[0]===g.spy){const o=shuf(WORDS[g.cat].filter(w=>w!==S._g.word)).slice(0,5);g.opts=shuf([...o,S._g.word]);g.stage='guess';setLeft(on1(g.spy)?25000:2500)}else this.end(true,'محدش كشف الجاسوس')},
 end(spyWon,why){const g=S.g,sp=S._g.spy,n=P(sp)?.name||'';S.g.stage='done';endGame(`${why}. الجاسوس: ${n}، والكلمة: ${S._g.word}`,g.ids.filter(P).sort((a,b)=>spyWon?(b===sp)-(a===sp):(a===sp)-(b===sp)).map(i=>({id:i,name:P(i).name,txt:i===sp?'الجاسوس':S._g.votes[i]===sp?'كشف صح':'شك في حد تاني',top:(i===sp)===spyWon,bad:i===sp&&!spyWon})))},
 tick(){const g=S.g;if(g.stage==='role')this.talk(0);else if(g.stage==='talk')this.talk(g.ask+1);else if(g.stage==='vote')this.count();else this.end(false,'الجاسوس معرفش الكلمة')},
 act(id,m){const g=S.g;if(!g.ids.includes(id))return;
  if(g.stage==='talk'){if(m.t==='next'&&(id===g.ids[g.ask]||id===0)){this.talk(g.ask+1);return 1}
   if(m.t==='early'&&!g.early.includes(id)){g.early.push(id);if(g.early.length>g.ids.filter(on1).length/2)this.vote();return 1}}
  if(g.stage==='vote'&&m.t==='vote'&&g.ids.includes(m.v)&&m.v!==id){S._g.votes[id]=m.v;if(!g.voted.includes(id))g.voted.push(id);if(g.ids.filter(on1).every(i=>g.voted.includes(i)))this.count();return 1}
  if(g.stage==='guess'&&m.t==='guess'&&id===g.spy&&g.opts.includes(m.v)){m.v===S._g.word?this.end(true,'الجاسوس عرف الكلمة'):this.end(false,'الجاسوس غلط في الكلمة');return 1}},
 kick(id){const g=S.g;if(!g.ids.includes(id))return;if(id===S._g.spy||g.ids.length<4){act(0,{t:'lobby'});return}const cur=g.ids[g.ask];g.ids=g.ids.filter(i=>i!==id);g.voted=g.voted.filter(i=>i!==id);delete S._g.votes[id];for(const k in S._g.votes)if(S._g.votes[k]===id){delete S._g.votes[k];g.voted=g.voted.filter(i=>i!==+k)}
  if(g.stage==='talk'){if(cur===id)this.talk(g.ask);else{const k=g.ids.indexOf(cur);if(g.to===id)this.talk(k);else g.ask=k}}},
 tile(p){const g=S.g;return{on:g.stage==='talk'&&g.ids[g.ask]===p.id||g.stage==='guess'&&g.spy===p.id,src:g.stage==='talk'&&g.to===p.id||g.stage==='vote'&&mine.p?.vote===p.id,bt:g.stage==='vote'&&g.voted.includes(p.id)?'تم':g.ids.includes(p.id)?'':'بيتفرج'}},
 tap(id){const g=S.g;if(g.stage==='vote'&&mine.p&&id!==me&&g.ids.includes(id)){send({t:'vote',v:id});return true}},
 click(d){if(d.g==='vote')send({t:'vote',v:+d.v});else if(d.g==='guess')send({t:'guess',v:d.v});else send({t:d.g})},
 view(st){const g=S.g,p=mine.p,secret=p?`<div class="secret ${p.spy?'bad':''}"><small>${esc(g.cat)}</small><b>${p.spy?'إنت الجاسوس':esc(p.word)}</b></div>`:'<p class="msg">بتتفرج على الدور ده</p>';let h='',b='';
  if(g.stage==='role'){h=p?.spy?'محدش يعرف إنه إنت':'احفظ الكلمة';b=secret+`<p>${p?.spy?'حاول تعرف الكلمة من أسئلتهم، وجاوب كإنك عارف.':'واحد منكم مش عارفها. متقولهاش بصوت عالي.'}</p>`}
  else if(g.stage==='talk'){const a=g.ids[g.ask];h=a===me?'اسأل '+nm(g.to):g.to===me?'السؤال ليك من '+nm(a):'السؤال من '+nm(a)+' لـ '+nm(g.to);b=secret+`<p>سؤال ${g.ask+1} من ${g.ids.length}. خلي كلامك مش واضح قوي.</p>${a===me||me===0?'<button class="btn teal" data-a="gx" data-g="next">السؤال اللي بعده</button>':''}${p?`<button class="btn gold" data-a="gx" data-g="early" ${g.early.includes(me)?'disabled':''}>نصوّت دلوقتي (${g.early.length} من ${Math.floor(g.ids.filter(on1).length/2)+1})</button>`:''}`}
  else if(g.stage==='vote'){h='مين الجاسوس؟';b=p?who(g.ids.filter(i=>i!==me),p.vote,'vote')+`<p>دوس على الاسم أو على صورة اللاعب. صوّت ${g.voted.length} من ${g.ids.filter(on1).length}</p>`:'<p>بيصوّتوا دلوقتي</p>'}
  else if(g.stage==='guess'){h=g.spy===me?'كشفوك! الكلمة إيه؟':'كشفتوه! الجاسوس '+nm(g.spy);b=g.spy===me?`<div class="opts">${g.opts.map(w=>`<button class="opt" style="background:#33353f" data-a="gx" data-g="guess" data-v="${esc(w)}">${esc(w)}</button>`).join('')}</div>`:'<p>عنده فرصة أخيرة: لو عرف الكلمة يكسب.</p>'}
  if(paint(st,JSON.stringify([g,p,S.players.map(x=>[x.name,x.online])]),panel(h,b))&&g.stage==='talk'&&g.ids[g.ask]===me&&g.early.length===0)beep([660,880])}
},
/* ================= أتوبيس كومبليه ================= */
bus:{name:'أتوبيس كومبليه',color:'#c22a36',min:2,info:'حرف واحد وخمس خانات. أول واحد يخلّص يوقّف الكل. الإجابة اللي محدش كتبها غيرك بـ10، والمتكررة بـ5.',
 opts:()=>[3,5,7].map(n=>['bus',n,n+' حروف',(S.bus||3)===n]),
 icon:'<svg viewBox="0 0 64 64"><rect x="6" y="12" width="52" height="36" rx="7" fill="#f6b93b"/><path d="M11 18h11v12H11zM26 18h11v12H26zM41 18h12v12H41z" fill="#33060f"/><path d="M6 37h52" stroke="#33060f" stroke-width="2.5"/><circle cx="18" cy="50" r="6.5" fill="#33060f"/><circle cx="46" cy="50" r="6.5" fill="#33060f"/><circle cx="18" cy="50" r="2.5" fill="#fff3dc"/><circle cx="46" cy="50" r="2.5" fill="#fff3dc"/></svg>',
 cats:['اسم','حيوان','نبات','جماد','بلد'],
 norm:s=>String(s||'').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').trim().replace(/\s+/g,' '),
 ok(s,l){const a=this.norm(s),L=this.norm(l);return a.length>1&&(a[0]===L||(a.startsWith('ال')&&a.length>3&&a[2]===L))},
 start(){S.g={round:0,total:S.bus||3,used:[],stage:'write'};S._g={};this.next()},
 next(){const g=S.g;if(g.round>=g.total)return finish(p=>p.score,p=>p.score+' نقطة');const L=shuf([...'أبتجحخدرزسشصطعفقكلمنهوي'].filter(x=>!g.used.includes(x)))[0];Object.assign(g,{round:g.round+1,letter:L,stage:'write',by:null,cat:0,rows:null,ready:[]});g.used.push(L);S._g={a:{}};setLeft(90000)},
 priv(id){return{a:S._g?.a?.[id]||null}},
 review(){const g=S.g,k=g.cat,ids=S.players.map(p=>p.id);g.stage='review';g.ready=[];g.rows=ids.map(i=>({id:i,w:S._g.a[i]?.[k]||'',no:[]}));this.score();setLeft(25000)},
 score(){const g=S.g,n=online().length;for(const r of g.rows)r.ok=this.ok(r.w,g.letter)&&!(r.no.length>(n-1)/2);const v=g.rows.filter(r=>r.ok);const f=w=>this.norm(w).replace(/^ال/,'');for(const r of g.rows)r.pt=!r.ok?0:v.length===1&&g.rows.length>2?15:v.some(x=>x!==r&&f(x.w)===f(r.w))?5:10},
 closeCat(){const g=S.g;for(const r of g.rows){const p=P(r.id);if(p)p.score+=r.pt}if(++g.cat<this.cats.length)this.review();else this.next()},
 tick(){const g=S.g;if(g.stage==='write'){g.stage='stop';setLeft(2200)}else if(g.stage==='stop')this.review();else this.closeCat()},
 act(id,m){const g=S.g;
  if(m.t==='dr'&&(g.stage==='write'||g.stage==='stop')&&m.r===g.round&&Array.isArray(m.a)){S._g.a[id]=this.cats.map((_,i)=>String(m.a[i]||'').slice(0,20));
   if(m.done&&g.stage==='write'&&S._g.a[id].every(w=>this.ok(w,g.letter))){g.by=id;g.stage='stop';setLeft(2200);return 1}return 0}
  if(g.stage==='review'){if(m.t==='no'&&m.c===g.cat){const r=g.rows.find(x=>x.id===m.v);if(!r||r.id===id||!r.w)return;r.no=r.no.includes(id)?r.no.filter(x=>x!==id):[...r.no,id];this.score();return 1}
   if(m.t==='ready'&&!g.ready.includes(id)){g.ready.push(id);if(online().every(p=>g.ready.includes(p.id)))this.closeCat();return 1}}},
 kick(id){const g=S.g;if(g.rows){g.rows=g.rows.filter(r=>r.id!==id);g.rows.forEach(r=>r.no=r.no.filter(x=>x!==id))}if(S.players.length<2)act(0,{t:'lobby'})},
 tile(p){const g=S.g;return{sc:p.score,on:g.stage==='stop'&&g.by===p.id,bt:g.stage==='review'&&g.ready.includes(p.id)?'تمام':''}},
 draft:null,dT:0,
 sendDraft(done){clearTimeout(this.dT);send({t:'dr',r:S.g.round,a:this.draft,done:!!done})},
 click(d){if(d.g==='done'){if(this.draft.every(w=>this.ok(w,S.g.letter)))this.sendDraft(true)}else if(d.g==='no')send({t:'no',v:+d.v,c:S.g.cat});else send({t:'ready'})},
 view(st){const g=S.g;
  if(g.stage==='write'||g.stage==='stop'){
   if(paint(st,'w'+g.round,panel(`حرف الـ <span class="ltr">${g.letter}</span>`,`<div class="fields">${this.cats.map((c,i)=>`<label for="bf${i}">${c}</label><input id="bf${i}" maxlength="20" autocomplete="off" autocorrect="off" enterkeyhint="${i<4?'next':'done'}">`).join('')}</div><button class="btn red" data-a="gx" data-g="done" disabled>أتوبيس كومبليه!</button><p class="msg">حرف ${g.round} من ${g.total}</p>`))){
    this.draft=mine.p?.a||this.cats.map(()=>'');beep([523,784]);
    const btn=st.querySelector('.btn'),chk=()=>{btn.disabled=!this.draft.every(w=>this.ok(w,S.g?.letter))||S.g.stage!=='write'};
    st.querySelectorAll('input').forEach((e,i,all)=>{e.value=this.draft[i];const mark=()=>e.classList.toggle('no',!!e.value.trim()&&e.value.trim().length>1&&!this.ok(e.value,g.letter));mark();
     e.oninput=()=>{this.draft[i]=e.value;mark();chk();clearTimeout(this.dT);this.dT=setTimeout(()=>S?.phase==='bus'&&this.sendDraft(),350)};
     e.onkeydown=k=>{if(k.key==='Enter'){k.preventDefault();all[i+1]?all[i+1].focus():btn.disabled?e.blur():btn.click()}}});chk()}
   if(g.stage==='stop'&&!st.querySelector('.stopd')){st.querySelectorAll('input').forEach(e=>e.disabled=true);const b=st.querySelector('.btn');b.disabled=true;b.classList.add('stopd');st.querySelector('.msg').innerHTML=g.by===null?'الوقت خلص!':(g.by===me?'إنت وقّفت الأتوبيس!':'اللي وقّف الأتوبيس: '+nm(g.by));this.sendDraft();beep([880,660,440],.12)}
   return}
  const rows=g.rows.filter(r=>P(r.id));
  paint(st,JSON.stringify([g.round,g.cat,g.rows,g.ready,S.players.map(p=>p.name)]),panel(`${this.cats[g.cat]} بحرف الـ <span class="ltr">${g.letter}</span>`,`<div class="ans">${rows.map(r=>`<div class="${r.ok?'':'x'}"><span class="w">${r.id===me?'أنا':nm(r.id)}</span><b><bdi>${r.w?esc(r.w):'فاضية'}</bdi></b><i>${r.pt}</i>${r.w&&r.id!==me?`<button class="chip ${r.no.includes(me)?'sel':''}" data-a="gx" data-g="no" data-v="${r.id}" aria-label="اعتراض على إجابة ${esc(P(r.id).name)}">غلط${r.no.length?' '+r.no.length:''}</button>`:r.w&&r.no.length?`<em>معترض ${r.no.length}</em>`:'<em></em>'}</div>`).join('')}</div><p>لو الإجابة مش صح دوس «غلط». لو أكتر من النص اعترض تتلغي.</p><button class="btn teal" data-a="gx" data-g="ready" ${g.ready.includes(me)?'disabled':''}>تمام (${g.ready.length} من ${online().length})</button>`))}
},
/* ================= المافيا ================= */
mafia:{name:'المافيا',color:'#7d1020',min:5,info:'المافيا بتختار واحد كل ليلة، والبلد بتصوّت الصبح. الدكتور يحمي، والمحقق يكشف. من 5 لاعبين.',
 icon:'<svg viewBox="0 0 64 64"><path d="M32 4a28 28 0 1 0 24 42A24 24 0 0 1 32 4z" fill="#f6b93b"/><path d="M34 34c5-2 21-2 26 0l-5-2-2-8c-3-2-4 1-6 1s-3-3-6-1l-2 8zM38 38h18l-3 14H41z" fill="#fff3dc"/></svg>',
 R:{m:'المافيا',d:'الدكتور',c:'المحقق',t:'من أهل البلد'},
 start(){const ids=shuf(online().map(p=>p.id)),n=ids.length,k=n<7?1:n<10?2:3,r=shuf([...'m'.repeat(k),'d','c',...'t'.repeat(n-k-2)]);S._g={r:Object.fromEntries(ids.map((i,x)=>[i,r[x]])),pick:{},log:[]};S.g={ids,alive:[...ids],n:k,stage:'role',day:0,acted:[],early:[],out:{},news:null};setLeft(10000)},
 priv(id){const g=S.g,_=S._g,r=_.r[id];if(!r)return null;const mates=r==='m'?g.ids.filter(i=>_.r[i]==='m'):null;return{r,pick:_.pick[id],mates,mp:r==='m'&&g.stage==='night'?mates.filter(i=>i!==id&&_.pick[i]!==undefined).map(i=>[i,_.pick[i]]):null,log:r==='c'?_.log:null}},
 night(){const g=S.g;g.day++;g.stage='night';g.acted=[];S._g.pick={};setLeft(35000)},
 dawn(){const g=S.g,_=S._g,al=g.alive,ms=al.filter(i=>_.r[i]==='m'),t=top_(_.pick,ms),v=t.win.length?t.win[rnd(t.win.length)]:null,doc=al.find(i=>_.r[i]==='d'),det=al.find(i=>_.r[i]==='c');
  if(det!==undefined&&_.pick[det]!==undefined)_.log.push([_.pick[det],_.r[_.pick[det]]==='m']);
  if(v!==null&&!(doc!==undefined&&_.pick[doc]===v)){this.out(v);g.news={k:'out',id:v,r:_.r[v]}}else g.news={k:v===null?'none':'saved'};g.stage='dawn';_.pick={};setLeft(7000)},
 out(i){S.g.alive=S.g.alive.filter(x=>x!==i);S.g.out[i]=S._g.r[i]},
 win(){const g=S.g,m=g.alive.filter(i=>S._g.r[i]==='m').length,o=g.alive.length-m;if(m&&m<o)return false;const maf=m>0;endGame(maf?'المافيا كسبت!':'أهل البلد كسبوا!',g.ids.filter(P).map(i=>({id:i,name:P(i).name,txt:this.R[S._g.r[i]],top:(S._g.r[i]==='m')===maf})).sort((a,b)=>b.top-a.top));return true},
 count(){const g=S.g,t=top_(S._g.pick,g.alive);g.votes=t.c;if(t.win.length===1&&t.win[0]>=0){const v=t.win[0];this.out(v);g.news={k:'out',id:v,r:S._g.r[v]}}else g.news={k:t.win.length>1?'tie':'none'};g.stage='verdict';S._g.pick={};setLeft(7000)},
 tick(){const g=S.g;switch(g.stage){case'role':return this.night();case'night':return this.dawn();case'dawn':if(this.win())return;g.stage='day';g.early=[];return setLeft(120000);case'day':g.stage='vote';g.acted=[];S._g.pick={};return setLeft(40000);case'vote':return this.count();default:if(!this.win())this.night()}},
 act(id,m){const g=S.g;if(!g.alive.includes(id))return;
  if(m.t==='early'&&g.stage==='day'&&!g.early.includes(id)){g.early.push(id);if(g.early.length>g.alive.filter(on1).length/2)this.tick();return 1}
  if(m.t==='vote'&&(g.stage==='night'||g.stage==='vote')){const r=S._g.r[id];if(!(g.alive.includes(m.v)||m.v===-1&&g.stage==='vote'))return;if(m.v===id&&!(g.stage==='night'&&r==='d'))return;if(g.stage==='night'&&r==='m'&&S._g.r[m.v]==='m')return;
   S._g.pick[id]=m.v;if(!g.acted.includes(id))g.acted.push(id);if(g.alive.filter(on1).every(i=>g.acted.includes(i))){const ms=g.alive.filter(i=>S._g.r[i]==='m'&&on1(i)),same=g.stage==='vote'||new Set(ms.map(i=>S._g.pick[i])).size<2;if(same)this.tick();else if(deadline-Date.now()>8000)setLeft(8000)}return 1}},
 kick(id){const g=S.g;if(!g.ids.includes(id))return;g.ids=g.ids.filter(i=>i!==id);g.alive=g.alive.filter(i=>i!==id);g.acted=g.acted.filter(i=>i!==id);delete S._g.pick[id];for(const k in S._g.pick)if(S._g.pick[k]===id){delete S._g.pick[k];g.acted=g.acted.filter(i=>i!==+k)}if(g.news?.id===id)g.news={k:'none'};this.win()},
 tile(p){const g=S.g,q=mine.p,dead=g.ids.includes(p.id)&&!g.alive.includes(p.id);return{dead,src:q?.pick===p.id&&(g.stage==='night'||g.stage==='vote'),bad:dead||q?.mates?.includes(p.id),bt:dead?this.R[g.out[p.id]].replace('من ',''):q?.mates?.includes(p.id)?'مافيا':g.stage==='vote'&&g.acted.includes(p.id)?'تم':g.ids.includes(p.id)?'':'بيتفرج'}},
 targets(){const g=S.g,q=mine.p;if(!q||!g.alive.includes(me))return[];if(g.stage==='vote')return g.alive.filter(i=>i!==me);if(g.stage==='night')return q.r==='m'?g.alive.filter(i=>!q.mates.includes(i)):q.r==='d'?g.alive:g.alive.filter(i=>i!==me);return[]},
 tap(id){if(this.targets().includes(id)){send({t:'vote',v:id});return true}},
 click(d){d.g==='vote'?send({t:'vote',v:+d.v}):send({t:d.g})},
 view(st){const g=S.g,q=mine.p,al=g.alive.includes(me),R=this.R,n=g.news;let h='',b='';
  const tag=q?`<div class="secret ${q.r==='m'?'bad':''}"><small>دورك السري</small><b>${R[q.r]}</b></div>`:'';
  const news=n&&(n.k==='out'?`<p class="big">${nm(n.id)} بره اللعبة</p><p>كان دوره: ${R[n.r]}</p>`:`<p class="big">${n.k==='saved'?'المافيا اختارت، والدكتور لحقه!':n.k==='tie'?'الأصوات اتساوت، محدش هيخرج':'محدش خرج'}</p>`);
  if(g.stage==='role'){h=q?'ده دورك، متقولوش لحد':'بتتفرج على الدور ده';b=tag+`<p>${!q?'':q.r==='m'?(q.mates.length>1?'معاك في المافيا: '+q.mates.filter(i=>i!==me).map(nm).join(' و'):'إنت المافيا لوحدك. اختار واحد كل ليلة.'):q.r==='d'?'كل ليلة اختار واحد تحميه من المافيا.':q.r==='c'?'كل ليلة اختار واحد واعرف هو مافيا ولا لأ.':'راقب الوشوش واكشف المافيا في التصويت.'}</p><p>المافيا ${g.n} من ${g.ids.length}</p>`}
  else if(g.stage==='night'){h='الليلة '+g.day;if(!q||!al)b='<p class="msg">اتفرج في هدوء ومتلمّحش بحاجة</p>';else b=`<p class="big">${q.r==='m'?'هتخرّجوا مين؟':q.r==='d'?'هتحمي مين؟':q.r==='c'?'عايز تكشف مين؟':'شاكك في مين؟'}</p>`+who(this.targets(),q.pick,'vote')+(q.mp?.length?`<p>${q.mp.map(([i,v])=>nm(i)+' على '+nm(v)).join('، ')}</p>`:'')+(q.r==='t'?'<p>اختيارك هنا تمويه بس، عشان محدش يعرف مين بيختار بجد.</p>':'')}
  else if(g.stage==='dawn'||g.stage==='verdict'){h=g.stage==='dawn'?'طلع الصبح':'نتيجة التصويت';b=news}
  else if(g.stage==='day'){h='اتكلموا: مين المافيا؟';b=(n?.k==='out'?news:'')+(al&&q?`<p>إنت ${R[q.r]}</p>`:'')+(al?`<button class="btn gold" data-a="gx" data-g="early" ${g.early.includes(me)?'disabled':''}>نصوّت دلوقتي (${g.early.length} من ${Math.floor(g.alive.filter(on1).length/2)+1})</button>`:'<p class="msg">إنت خرجت. اقفل المايك ومتلمّحش بحاجة</p>')}
  else if(g.stage==='vote'){h='هتخرّجوا مين؟';b=al&&q?who(this.targets(),q.pick,'vote')+`<button class="chip ${q.pick===-1?'sel':''}" data-a="gx" data-g="vote" data-v="-1">محدش</button><p>صوّت ${g.acted.length} من ${g.alive.filter(on1).length}</p>`:'<p class="msg">بيصوّتوا دلوقتي</p>'}
  if(q?.log?.length&&al&&g.stage!=='role')b+=`<p>كشفت: ${q.log.map(([i,m])=>nm(i)+(m?' مافيا':' بريء')).join('، ')}</p>`;
  if(paint(st,JSON.stringify([g,q,S.players.map(x=>[x.name,x.online])]),panel(h,b))&&this.sd!==g.day+g.stage){this.sd=g.day+g.stage;st.closest('#room').classList.toggle('dark',g.stage==='night');beep(g.stage==='night'?[330,262,196]:g.stage==='dawn'?[392,523,659]:[523],.14)}
 }
},
/* ================= لودو ================= */
ludo:{name:'لودو',color:'#0f6b3c',min:2,info:'هات 6 عشان تخرّج بيدق، وكُل اللي في طريقك، وأول واحد يدخّل بيادقه يكسب. 4 بيلعبوا والباقي يتفرج.',
 opts:()=>[[2,'بيدقين (أسرع)'],[4,'4 بيادق']].map(([n,t])=>['pawns',n,t,(S.pawns||4)===n]),
 icon:'<svg viewBox="0 0 64 64"><rect x="4" y="4" width="56" height="56" rx="8" fill="#fff"/><path d="M4 12a8 8 0 0 1 8-8h14v22H4z" fill="#d8232f"/><path d="M38 4h14a8 8 0 0 1 8 8v14H38z" fill="#159447"/><path d="M38 38h22v14a8 8 0 0 1-8 8H38z" fill="#f2b90f"/><path d="M4 38h22v22H12a8 8 0 0 1-8-8z" fill="#1f63c6"/><path d="m26 26 12 12M38 26 26 38" stroke="#33060f" stroke-width="2"/></svg>',
 C:['#d8232f','#159447','#f2b90f','#1f63c6'],SAFE:[0,8,13,21,26,34,39,47],
 TR:[[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],[13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14],[6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6]],
 B:[[0,0],[9,0],[9,9],[0,9]],
 cell(s,pr,k){if(pr<0){const[x,y]=this.B[s];return[x+[1,4,1,4][k],y+[1,1,4,4][k]]}if(pr<51)return this.TR[(s*13+pr)%52];const j=pr-50;return s===0?[j,7]:s===1?[7,j]:s===2?[14-j,7]:[7,14-j]},
 start(){const o=seats(4),st=o.length===2?[0,2]:[0,1,2,3];S.g={seat:Object.fromEntries(o.map((i,k)=>[i,st[k]])),order:o,tok:Object.fromEntries(o.map(i=>[i,Array(S.pawns||4).fill(-1)])),turn:o[0],stage:'roll',six:0,dice:null,mv:null,seq:0};setLeft(15000)},
 moves(id,d){return S.g.tok[id].map((pr,k)=>pr<0?(d===6?k:-1):pr+d<=56?k:-1).filter(k=>k>=0)},
 roll(){const g=S.g,d=1+rnd(6);g.dice=d;g.seq++;g.mv=null;g.six=d===6?g.six+1:0;if(g.six===3){g.stage='moving';g.why='3 ستات ورا بعض، الدور راح';return setLeft(2400)}
  const m=this.moves(g.turn,d),t=g.tok[g.turn];g.why='';if(!m.length){g.stage='moving';g.why='مفيش حركة';return setLeft(1900)}
  if(new Set(m.map(k=>t[k])).size===1)return this.move(m[0],900);g.stage='pick';g.can=m;setLeft(on1(g.turn)?18000:1500)},
 move(k,wait=0){const g=S.g,id=g.turn,s=g.seat[id],from=g.tok[id][k],to=from<0?0:from+g.dice;g.tok[id][k]=to;const cap=[];if(to<51){const c=(s*13+to)%52;if(!this.SAFE.includes(c))for(const o of g.order)if(o!==id)g.tok[o].forEach((pr,j)=>{if(pr>=0&&pr<51&&(g.seat[o]*13+pr)%52===c){cap.push([o,j,pr]);g.tok[o][j]=-1}})}
  g.seq++;g.mv={id,k,from,to,cap,wait};g.again=g.dice===6||cap.length>0||to===56;g.stage='moving';setLeft(wait+(from<0?1:to-from)*170+(cap.length?650:0)+500)},
 next(){const g=S.g;if(g.mv&&g.tok[g.turn]?.every(p=>p===56))return this.end(g.turn);const keep=g.mv&&g.again&&g.order.includes(g.turn)&&on1(g.turn);if(!keep){g.six=0;let i=g.order.indexOf(g.turn);for(let k=1;k<=g.order.length;k++){const x=g.order[(i+k)%g.order.length];if(on1(x)){g.turn=x;break}}}else if(g.dice!==6)g.six=0;g.again=false;g.stage='roll';setLeft(on1(g.turn)?15000:1500)},
 end(w){const g=S.g,v=i=>g.tok[i].reduce((a,p)=>a+Math.max(0,p),0)+(i===w?1e4:0);S.dwin=w;endGame('مبروك '+P(w).name+'!',g.order.filter(P).sort((a,b)=>v(b)-v(a)).map(i=>({id:i,name:P(i).name,txt:'وصل '+g.tok[i].filter(p=>p===56).length+' من '+g.tok[i].length,top:i===w})))},
 tick(){const g=S.g;if(g.stage==='roll')this.roll();else if(g.stage==='pick'){const s=g.seat[g.turn];this.move(g.can.map(k=>[g.tok[g.turn][k],k]).sort((a,b)=>b[0]-a[0])[0][1])}else this.next()},
 act(id,m){const g=S.g;if(g.turn!==id)return;if(m.t==='roll'&&g.stage==='roll'){this.roll();return 1}if(m.t==='mv'&&g.stage==='pick'&&g.can.includes(m.k)){this.move(m.k);return 1}},
 kick(id){const g=S.g;if(!g.order.includes(id))return;const i=g.order.indexOf(id),nx=g.order[(i+1)%g.order.length];g.order=g.order.filter(x=>x!==id);delete g.tok[id];delete g.seat[id];if(g.order.length<2)return act(0,{t:'lobby'});if(g.mv?.id===id)g.mv=null;if(g.mv)g.mv.cap=g.mv.cap.filter(c=>c[0]!==id);if(g.turn===id){g.turn=nx;g.six=0;g.mv=null;g.again=false;g.stage='roll';setLeft(15000)}},
 tile(p){const g=S.g;return{on:g.turn===p.id,sc:g.tok[p.id]?g.tok[p.id].filter(x=>x===56).length+'/'+g.tok[p.id].length:'',bt:g.order.includes(p.id)?'':'بيتفرج'}},
 click(d){d.g==='roll'?send({t:'roll'}):send({t:'mv',k:+d.v})},
 board(){let s='<rect width="15" height="15" fill="#fff"/>';const q=(x,y,c)=>`<rect x="${x}" y="${y}" width="1" height="1" fill="${c}" stroke="#5b4a45" stroke-width=".04"/>`;
  this.TR.forEach(([x,y],i)=>s+=q(x,y,i%13===0?this.C[i/13]:'#fff'));this.C.forEach((c,k)=>{for(let j=1;j<6;j++){const[x,y]=this.cell(k,50+j);s+=q(x,y,c)}});
  for(const i of[8,21,34,47]){const[x,y]=this.TR[i];s+=`<path transform="translate(${x+.5} ${y+.5}) scale(.4)" d="M0-1 .29-.4.95-.31.48.15.59.81 0 .5-.59.81-.48.15-.95-.31-.29-.4z" fill="#b9a99f" stroke="#5b4a45" stroke-width=".08"/>`}
  this.B.forEach(([x,y],k)=>{s+=`<rect x="${x}" y="${y}" width="6" height="6" fill="${this.C[k]}" stroke="#5b4a45" stroke-width=".05"/><rect x="${x+.7}" y="${y+.7}" width="4.6" height="4.6" rx=".7" fill="#fff"/>`;for(let j=0;j<4;j++){const[a,b]=this.cell(k,-1,j);s+=`<circle cx="${a+.5}" cy="${b+.5}" r=".62" fill="${this.C[k]}" opacity=".28"/>`}});
  s+=`<path d="M6 6 7.5 7.5 6 9z" fill="${this.C[0]}"/><path d="M6 6h3L7.5 7.5z" fill="${this.C[1]}"/><path d="M9 6v3L7.5 7.5z" fill="${this.C[2]}"/><path d="M6 9h3L7.5 7.5z" fill="${this.C[3]}"/>`;return`<svg viewBox="0 0 15 15">${s}</svg>`},
 pawn:c=>`<svg viewBox="0 0 30 40"><ellipse cx="15" cy="36" rx="11" ry="3.4" fill="#0006"/><path d="M4 35c0-5 5-6 7-15h8c2 9 7 10 7 15-3 3-19 3-22 0z" fill="${c}" stroke="#2a1210" stroke-width="1.6"/><circle cx="15" cy="12" r="8.6" fill="${c}" stroke="#2a1210" stroke-width="1.6"/><circle cx="12" cy="9" r="2.8" fill="#fff" opacity=".65"/></svg>`,
 disp:null,last:0,
 put(b){const g=S.g,at={};for(const i of g.order)this.disp[i]?.forEach((pr,k)=>{const[x,y]=this.cell(g.seat[i],pr,k);(at[x+','+y]=at[x+','+y]||[]).push([i,k,x,y])});
  for(const a of Object.values(at))a.forEach(([i,k,x,y],n)=>{const e=b.querySelector(`[data-p="${i}-${k}"]`);if(!e)return;const m=a.length,dx=m>1?(n%2?.24:-.24):0,dy=m>2?(n<2?-.2:.2):0;e.style.left=(x+.5+dx)/15*100+'%';e.style.top=(y+.42+dy)/15*100+'%';e.classList.toggle('small',m>1);e.style.zIndex=Math.round(y*10+dy*5)+10})},
 view(st){const g=S.g,my=g.turn===me,key=S.gid+'ludo';let b=st.querySelector('.lb');
  if(!b||st.dataset.k!==key){st.dataset.k=key;st.innerHTML=`<div class="sn gxp"><div class="lb" id="board">${this.board()}</div><div class="ctl"><div class="dice"></div><div class="turn"></div><button class="btn red" data-a="gx" data-g="roll">ارمي الزهر</button></div><div class="bar" style="width:100%;flex:none"><i id="timer"></i></div></div>`;b=st.querySelector('.lb');this.disp=JSON.parse(JSON.stringify(g.tok));this.last=g.seq;st.querySelector('.dice').innerHTML=die(g.dice||6);fit()}
  const want=new Set(g.order.flatMap(i=>[...g.tok[i].map((_,k)=>i+'-'+k),'f'+i]));b.querySelectorAll('[data-p]').forEach(e=>want.has(e.dataset.p)||e.remove());
  for(const i of g.order){const s=g.seat[i],p=P(i);if(!p)continue;let f=b.querySelector(`[data-p="f${i}"]`);if(!f){f=document.createElement('div');f.className='lf';f.dataset.p='f'+i;f.append(document.createElement('span'),vid(true));f.style.left=(this.B[s][0]+3)/15*100+'%';f.style.top=(this.B[s][1]+3)/15*100+'%';f.style.setProperty('--c1',this.C[s]);b.append(f)}
   f.classList.toggle('me',i===me);f.classList.toggle('nocam',!hasPic(p));f.classList.toggle('act',g.turn===i);f.firstChild.textContent=[...p.name][0];setVid(f.lastChild,i);
   g.tok[i].forEach((_,k)=>{let e=b.querySelector(`[data-p="${i}-${k}"]`);if(!e){e=document.createElement('button');e.className='pw';e.dataset.p=i+'-'+k;e.dataset.a='gx';e.dataset.g='mv';e.dataset.v=k;e.innerHTML=this.pawn(this.C[s]);b.append(e)}const can=my&&i===me&&g.stage==='pick'&&g.can.includes(k);e.disabled=!can;e.classList.toggle('can',can);e.setAttribute('aria-label','بيدق '+(k+1))})}
  if(!this.disp)this.disp=JSON.parse(JSON.stringify(g.tok));for(const i in this.disp)if(!g.tok[i])delete this.disp[i];
  st.querySelector('.ctl .btn').hidden=!(my&&g.stage==='roll');st.querySelector('.turn').innerHTML=g.stage==='moving'&&g.why?g.why:my?(g.stage==='pick'?'اختار بيدق':g.stage==='roll'?'دورك!':''):'الدور على '+nm(g.turn);
  this.put(b);if(g.seq!==this.last){const n=g.seq;this.last=n;this.anim(st,b,n)}
  const k='l'+g.seq+g.stage;if(my&&g.stage==='roll'&&beeped!==k){beeped=k;beep([660,880]);navigator.vibrate?.(80)}},
 async anim(st,b,n){const g=S.g,m=g.mv,box=st.querySelector('.dice'),live=()=>S?.phase==='ludo'&&this.last===n&&b.isConnected;
  if(!m||m.wait){box.classList.add('shake');for(let i=0;i<5&&live();i++){box.innerHTML=die(1+rnd(6));beep([180+rnd(120)],.04,'square');await zz(110)}box.classList.remove('shake')}
  box.innerHTML=die(g.dice);if(!m)return;if(m.wait)await zz(250);const D=this.disp[m.id];
  if(D&&live()){for(let p=m.from<0?0:m.from+1;p<=m.to&&live();p++){D[m.k]=p;this.put(b);beep([m.to===56&&p===56?880:440],.05);await zz(170)}
   for(const[o,j]of m.cap)if(live()&&this.disp[o]){this.disp[o][j]=-1;this.put(b);beep([400,320,250,180])}}
  if(live()){this.disp=JSON.parse(JSON.stringify(S.g.tok));this.put(b)}}
}};
