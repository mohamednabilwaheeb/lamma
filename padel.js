'use strict';
/* بادل: ملعب 10×20 بحوائط زجاج وشبك. نفس الفيزيا بتشتغل عند كل الأجهزة بين كل ضربة والتانية،
   واللي بيضرب بيحسب ضربته على جهازه، وصاحب الغرفة هو الحكم. */
const PB=(()=>{
 const G=9.81,R=.034,DT=1/240,W=5,L=10,SVC=6.95,net=x=>.88+.04*Math.abs(x)/5;
 const mk=(x,y,z,vx,vy,vz,sp=0)=>({x,y,z,vx,vy,vz,sp});
 /* خطوة واحدة: بترجع نوع اللي حصل. g أرض، w زجاج، f شبك، n شبكة، c حرف الشبكة، o بره */
 const step=b=>{const v=Math.hypot(b.vx,b.vy,b.vz),k=.0165*v*DT,oz=b.z;b.vx-=b.vx*k;b.vz-=b.vz*k;b.vy-=b.vy*k+(G+b.sp*2.6)*DT;b.x+=b.vx*DT;b.y+=b.vy*DT;b.z+=b.vz*DT;let e='';
  if(oz*b.z<=0&&oz!==b.z&&!b.out){const h=net(b.x);if(Math.abs(b.x)<W&&b.y<h+R){if(b.y>h-.015){b.vz*=.55;b.vy=Math.abs(b.vy)*.25+.9;e='c'}else{b.z=oz>0?.05:-.05;b.vz*=-.1;b.vx*=.25;b.vy=Math.min(b.vy,0)*.4;e='n'}}}
  if(!b.out){const az=Math.abs(b.z);if(az>L-R){const s=Math.sign(b.z);if(b.y<4){const gl=b.y<3;b.z=s*(L-R);b.vz*=gl?-.66:-.34;b.vx*=gl?.9:.6;b.vy*=gl?.93:.6;if(!gl)b.sp=0;e+=gl?'w':'f'}else b.out=1}
   if(Math.abs(b.x)>W-R){const s=Math.sign(b.x),top=az>8?4:3,glH=az>8?3:az>6?2:0;if(b.y<top){const gl=b.y<glH;b.x=s*(W-R);b.vx*=gl?-.66:-.34;b.vz*=gl?.9:.6;b.vy*=gl?.93:.6;if(!gl)b.sp=0;e+=gl?'w':'f'}else b.out=1}if(b.out)e+='o'}
  if(b.y<R&&b.vy<0){b.y=R;b.vy*=-.745;const f=.8+.07*b.sp;b.vx*=f;b.vz*=f;b.sp*=.4;if(b.vy<.35)b.vy=0;e+='g'}return e};
 const copy=b=>({...b});
 /* سرعة الكورة عشان تنزل في مكان معيّن: بنجرّب الطيران ونصحّح */
 const solve=(p,t,T,sp=0,clr=.16)=>{let b;for(let tr=0;tr<9;tr++){let vx=(t.x-p.x)/T,vz=(t.z-p.z)/T,vy=(R-p.y+.5*(G+sp*2.6)*T*T)/T,h=9;for(let i=0;i<5;i++){b=mk(p.x,p.y,p.z,vx,vy,vz,sp);h=9;let n=0,z0=b.z;while(n++<1400){const y0=b.y;const v=Math.hypot(b.vx,b.vy,b.vz),k=.0165*v*DT;b.vx-=b.vx*k;b.vz-=b.vz*k;b.vy-=b.vy*k+(G+b.sp*2.6)*DT;b.x+=b.vx*DT;b.y+=b.vy*DT;const o=b.z;b.z+=b.vz*DT;if(o*b.z<=0&&o!==b.z)h=b.y-net(b.x);if(b.y<R&&b.vy<0)break}const tt=n*DT;vx+=(t.x-b.x)/tt;vz+=(t.z-b.z)/tt;if(Math.abs(t.x-b.x)+Math.abs(t.z-b.z)<.05)break}
   if(h>clr)return mk(p.x,p.y,p.z,vx,vy,vz,sp);T*=1.09;b=mk(p.x,p.y,p.z,vx,vy,vz,sp)}return b};
 /* ضربة: النوع والاتجاه وجودة التوقيت. side = اتجاه ناحية اللي بيضرب (+1 أو -1 في z) */
 const shot=(p,kind,aim,q,side,rnd=Math.random)=>{const er=(1-q),n=()=>(rnd()+rnd()+rnd()-1.5)/1.5;let tx=aim*3.9,d,T,sp=0,clr=.16;if(kind==='smash'&&p.y<1.75)kind='drive';
  if(kind==='smash'){d=5.2+Math.max(0,Math.abs(p.z)-3)*.35;T=Math.hypot(tx-p.x,d+Math.abs(p.z))/25;sp=.5;clr=.1}else if(kind==='lob'){d=8.35;T=1.62}else if(kind==='soft'){d=2.7;T=Math.max(.75,Math.hypot(tx-p.x,d+Math.abs(p.z))/9.5);sp=-.4;clr=.09;tx=aim*4.2}else{d=7.6;T=Math.hypot(tx-p.x,d+Math.abs(p.z))/(15.5+q*3);sp=.7}
  /* الغلط: كل ما التوقيت يسوء يزيد احتمال الشبكة أو بره */
  tx+=n()*er*2.6;d+=n()*er*(kind==='soft'?1.6:2.6);const r=rnd(),pe=er*er*(kind==='lob'?.42:kind==='smash'?.7:.6),bad=r<pe*.45?1:r<pe?2:0;if(bad===2){if(rnd()<.35)tx=Math.sign(tx||1)*(5.5+rnd());else d=Math.max(d,8)+2.3+rnd()*1.6}else tx=Math.max(-4.75,Math.min(4.75,tx)),d=Math.min(9.7,d);
  const b=solve(p,{x:tx,z:-side*Math.max(1.2,d)},T*(1+er*.12),sp,clr);if(bad===1&&kind!=='lob'){const t=Math.abs(p.z/b.vz),h=p.y+b.vy*t-.5*G*t*t;b.vy-=Math.max(.2,h-net(0)+.12+rnd()*.35)/t}return{...b,kind}};
 const serve=(p,aim,box,side,q)=>{const n=()=>(Math.random()+Math.random()-1),tx=box*(2.5+aim*box*1.7)+n()*(1-q)*1.6,d=5.6+n()*(1-q)*2.4;return{...solve(p,{x:tx,z:-side*d},Math.hypot(tx-p.x,d+Math.abs(p.z))/14.5,-.2,.12),kind:'serve'}};
 /* أحسن نقطة أقابل فيها الكورة: أول مكان ألحقه وارتفاعه مناسب */
 const plan=(b0,bn,pos,side,spd,must)=>{const b=copy(b0);let n=bn,best=null;for(let i=1;i<1300;i++){const e=step(b);if(e.includes('g')){n++;if(n>1)break}if(e.includes('o')||e.includes('n'))break;if(i%8||Math.sign(b.z)!==side||(must&&n<1))continue;if(b.y<.32||b.y>2.35)continue;const t=i*DT,az=Math.abs(b.z);if(n===0&&az>4.6&&b.y<1.7)continue;const dx=Math.max(0,Math.abs(b.x-pos.x)-.75),dz=b.z-pos.z,need=Math.max(0,Math.hypot(dx,dz)-.25)/spd;const late=Math.max(0,need-t);if(late>.5)continue;const sc=late*14+Math.abs(b.y-1.05)*.9+t*.35+(n===0?.25:0)+(az>9.55?.7:0);if(!best||sc<best.sc)best={sc,t,x:b.x,y:b.y,z:b.z,late}}return best};
 return{G,R,DT,W,L,SVC,net,mk,step,copy,solve,shot,serve,plan}})();

GX.padel={name:'بادل',color:'#0c6f86',min:1,info:'الكورة تنزل مرة في ملعب الخصم وبعدها ترد من الحيطة وتتلعب. دوس الضربة قبل ما الكورة توصلك بشوية. الناقص بيكمّله بوت.',
 opts:()=>[['pmode',1,'واحد ضد واحد',S.pmode===1],['pmode',2,'اتنين ضد اتنين',(S.pmode||2)===2],['pset',3,'ماتش سريع (3 أشواط)',(S.pset||3)===3],['pset',6,'مجموعة كاملة (6)',S.pset===6],['plev',1,'بوتات سهلة',S.plev===1],['plev',2,'بوتات قوية',(S.plev||2)===2]],
 icon:'<svg viewBox="0 0 64 64"><path d="M37 5c12 0 19 9 17 20-2 10-11 16-19 15l-5 8-6-4 5-8c-7-5-8-14-4-21 3-6 7-10 12-10z" fill="#f6b93b" stroke="#fff3dc" stroke-width="2"/><g fill="#0c6f86"><circle cx="34" cy="15" r="2"/><circle cx="41" cy="14" r="2"/><circle cx="31" cy="22" r="2"/><circle cx="38" cy="21" r="2"/><circle cx="45" cy="20" r="2"/><circle cx="33" cy="29" r="2"/><circle cx="40" cy="28" r="2"/></g><path d="m30 46-9 13-7-5 10-12z" fill="#fff3dc"/><circle cx="14" cy="22" r="8" fill="#d6ee4a"/></svg>',
 BN:['ليو','ماركو','نوح','صوفيا','نينا','إيلا'],TC:['#1f58b5','#d2452b'],PT:['0','15','30','40'],
 /* اختيار الشخصية: كل لاعب لنفسه، والبوتات بتاخد من اللي فاضلين */
 picker(){const my=S.chars?.[me];return`<p class="chh">اختار شخصيتك</p><div class="chars">${this.BN.map((n,i)=>`<button class="ch ${my===i?'sel':''}" data-a="char" data-v="${i}" aria-pressed="${my===i}"><img src="padel/p${i}.webp" alt=""><span>${n}</span></button>`).join('')}</div>`},
 dress(pl){const got=pl.map(id=>id<0?undefined:S.chars?.[id]),free=shuf(this.BN.map((n,i)=>i).filter(i=>!got.includes(i)));return got.map(c=>c??free.shift()??0)},
 /* ===== الحكم (عند صاحب الغرفة) ===== */
 start(){const n=(S.pmode||2)*2,h=seats(n),order=[0,n===2?1:2,1,3],pl=Array(n);h.forEach((id,i)=>pl[order[i]]=id);for(let i=0;i<n;i++)if(pl[i]===undefined)pl[i]=-1-i; // الأماكن: 0 و1 فريق، 2 و3 فريق (في الفردي 0 ضد 1)
  const half=n/2,ch=this.dress(pl);S.g={pl:pl.map((id,i)=>({id,team:i<half?0:1,ch:ch[i]})),pt:[0,0],gm:[0,0],to:S.pset||3,sv:0,tb:false,no:0,fault:0,stage:'count',msg:'',n:0};S._g={pos:pl.map(()=>({x:0,z:0})),b:null,n:0};this.place();setLeft(6500)},
 nm(i){const p=S.g.pl[i];return p.id<0?this.BN[p.ch]:P(p.id)?.name||this.BN[p.ch]},
 idx(id){return S.g?.pl?.findIndex(p=>p.id===id)??-1},
 bot(i){const p=S.g.pl[i];return p.id<0||!P(p.id)?.online},
 order(){const n=S.g.pl.length;return n===2?[0,1]:[0,2,1,3]},
 server(){return this.order()[S.g.sv%S.g.pl.length]},
 side:t=>t===0?1:-1,
 /* مين اللي بيستقبل: القصاد بالورب */
 recv(){const g=S.g,s=this.server(),t=1-g.pl[s].team,m=g.pl.map((p,i)=>i).filter(i=>g.pl[i].team===t);return m[g.no%m.length]},
 place(){const g=S.g,U=S._g.pos,s=this.server(),st=g.pl[s].team,sd=this.side(st),R_=g.no%2===0?1:-1,rc=this.recv(),two=g.pl.length>2;
  g.pl.forEach((p,i)=>{const z=this.side(p.team);if(i===s)U[i]={x:sd*R_*(two?2:1.4),z:z*7.25};else if(i===rc)U[i]={x:-sd*R_*-(-1)*2.6,z:z*8.3};else if(p.team===st)U[i]={x:-sd*R_*2.4,z:z*2.9};else U[i]={x:sd*R_*2.5,z:z*6.8};U[i].bx=U[i].x;U[i].bz=U[i].z});
  /* الاستقبال قطري: لو المرسل على يمينه، الكورة بتروح ليمين الخصم */
  U[rc].x=U[rc].bx=-U[s].x/Math.abs(U[s].x)*2.6;const mate=g.pl.findIndex((p,i)=>i!==rc&&p.team===1-st);if(mate>=0)U[mate].x=U[mate].bx=-U[rc].x;this.cast({r:U.map(u=>[Math.round(u.x*100),Math.round(u.z*100)])})},
 cast(m){m.t='rt';for(const i in conns)try{conns[i].send(m)}catch{}this.rt(m)},
 point(){const g=S.g;g.stage='serve';g.fault=0;g.msg='';S._g.b=null;S._g.toss=0;this.place();setLeft(this.bot(this.server())?1500:15000)},
 toss(aim,q){const g=S.g,_=S._g;if(g.stage!=='serve'||_.toss)return;_.toss=Date.now()+620;_.aim=aim;_.q=q;deadline=0;this.cast({s:this.server()})},
 launch(){const g=S.g,_=S._g,s=this.server(),t=g.pl[s].team,sd=this.side(t),u=_.pos[s];_.toss=0;const b=PB.serve({x:u.x+sd*.45,y:.82,z:u.z-sd*.25},_.aim*sd,-Math.sign(u.bx),sd,_.q);g.stage='rally';_.serving=true;this.put(b,s);push()},
 put(b,by){const _=S._g;_.b=PB.mk(b.x,b.y,b.z,b.vx,b.vy,b.vz,b.sp);_.t=Date.now();_.acc=0;_.n++;_.by=by;_.team=S.g.pl[by].team;_.bn=0;_.cord=false;_.end=null;_.plan={};_.w=0;_.len=(_.serving?0:_.len||0)+1;this.cast({b:[_.n,...[b.x,b.y,b.z,b.vx,b.vy,b.vz].map(v=>Math.round(v*1000)),Math.round(b.sp*100),by,b.kind||'drive']})},
 /* النقطة خلصت: بنستنى لحظة عشان ضربة جاية من جهاز بعيد متضيعش */
 over(win,msg,late){const _=S._g;if(_.end)return;_.end={win,msg,late,at:Date.now()+(late?230:60)}},
 rules(e){const _=S._g,b=_.b,t=_.team,sd=this.side(t),own=Math.sign(b.z)===sd,op=1-t;if(_.end)return;
  if(_.bn===0){if(e.includes('n')){return this.over(op,'في الشبكة')}if(e.includes('c'))_.cord=true;if(e.includes('f')&&own)return this.over(op,'لمست الشبك');if((e.includes('w')||e.includes('f'))&&!own)return this.over(op,'بره');if(e.includes('o'))return this.over(op,'بره');
   if(e.includes('g')){if(own)return this.over(op,'مش عدّت');if(_.serving){const bx=-Math.sign(_.pos[_.by].bx),ok=Math.abs(b.z)<=PB.SVC+.04&&Math.sign(b.x)===bx;if(!ok)return this.over(op,'إرسال بره');if(_.cord)return this.over(-1,'إعادة الإرسال')}_.bn=1}}
  else{if(_.serving&&e.includes('f')&&!own&&_.w===0)return this.over(op,'الإرسال لمس الشبك');if(e.includes('w'))_.w++;if(e.includes('g'))return this.over(t,'نطّتين',true);if(e.includes('o'))return this.over(t,'خرجت من الملعب',true);if(own)return this.over(t,'رجعت لوحدها',true)}},
 hit(i,b){const g=S.g,_=S._g;_.serving=false;this.put(b,i)},
 loop(){const g=S.g,_=S._g,n=Date.now(),U=_.pos;if(!g.pl)return;
  if(_.toss&&n>=_.toss)this.launch();
  if(_.b){const k=Math.min(60,Math.floor((n-_.t)/1000/PB.DT)-_.acc);for(let i=0;i<k&&_.b;i++){_.acc++;const e=PB.step(_.b);if(e&&g.stage==='rally')this.rules(e)}if(_.acc/240>12)_.b=null}
  if(_.end&&n>=_.end.at&&g.stage==='rally')this.award();
  const dt=Math.min(.08,(n-(_.lt||n))/1000);_.lt=n;for(let i=0;i<g.pl.length;i++)if(this.bot(i))this.think(i,dt,n);
  if(n-(_.st||0)>66){_.st=n;this.cast({p:U.map(u=>[Math.round(u.x*100),Math.round(u.z*100)])})}},
 award(){const g=S.g,_=S._g,{win,msg}=_.end;_.end=null;
  if(win===-1){g.msg=msg;g.stage='point';g.redo=true;setLeft(1700);return push()}
  if(_.serving&&_.bn===0&&win!==_.team){if(!g.fault){g.fault=1;g.msg=msg+'. إرسال تاني';g.stage='point';g.redo=true;setLeft(1800);return push()}g.fault=0;this.score(win,'إرسالين غلط');return push()}
  this.score(win,msg);push()},
 score(w,msg){const g=S.g,l=1-w;g.msg=msg;g.last=w;g.stage='point';g.redo=false;g.no++;setLeft(2900);let game=false;if(g.tb){g.pt[w]++;if(g.pt[w]>=7&&g.pt[w]-g.pt[l]>=2)game=true;else if((g.pt[0]+g.pt[1])%2===1)g.sv++}else if(g.pt[w]===3)game=true;else g.pt[w]++;
  if(game){g.pt=[0,0];g.gm[w]++;g.no=0;g.sv++;g.tb=false;g.game=true;const T=g.to,a=g.gm[w],b=g.gm[l];if(T===3?a>=3:(a>=T&&a-b>=2)||a===T+1){g.over=w;setLeft(3600)}else if(T>3&&a===T&&b===T)g.tb=true}else g.game=false},
 tick(){const g=S.g;if(g.stage==='count')return this.point();if(g.stage==='serve')return this.toss((Math.random()-.5)*1.2,.82);if(g.stage==='point'){if(g.over!==undefined)return this.end();if(g.redo){const f=g.fault;this.point();S.g.fault=f;return}this.point()}else deadline=0},
 end(){const g=S.g,w=g.over;const r=g.pl.map((p,i)=>({id:p.id,name:this.nm(i),txt:g.gm[p.team]+' أشواط',top:p.team===w})).sort((a,b)=>b.top-a.top);for(const p of r)if(p.top&&p.id>=0){S.dwin=p.id;break}endGame('مبروك '+r.filter(p=>p.top).map(p=>p.name).join(' و')+'! '+g.gm[w]+' - '+g.gm[1-w],r)},
 act(id,m){const g=S.g,_=S._g,i=this.idx(id);if(i<0)return;const F=v=>Number.isFinite(v);
  if(m.t==='pp'){if(!F(m.x)||!F(m.z)||g.stage==='count')return;const sd=this.side(g.pl[i].team);_.pos[i].x=Math.max(-4.8,Math.min(4.8,m.x/100));_.pos[i].z=sd*Math.max(.35,Math.min(9.75,sd*m.z/100));return}
  if(m.t==='sv'&&i===this.server()&&F(m.a))return void this.toss(Math.max(-1,Math.min(1,m.a)),.93);
  if(m.t==='ph'&&g.stage==='rally'&&m.n===_.n&&g.pl[i].team!==_.team&&Array.isArray(m.b)&&m.b.length===7&&m.b.every(F)){if(_.end&&!_.end.late)return;if(_.serving&&_.bn===0)return;const v=m.b.map((x,k)=>k<6?x/1000:x/100),u=_.pos[i];if(Math.hypot(v[0]-u.x,v[2]-u.z)>2.6||v[1]>3.1||Math.hypot(v[3],v[4],v[5])>34)return;this.hit(i,{...PB.mk(...v),kind:String(m.k).slice(0,6)})}},
 /* ===== البوت ===== */
 think(i,dt,n){const g=S.g,_=S._g,u=_.pos[i],me_=g.pl[i],sd=this.side(me_.team),hard=(S.plev||2)===2,spd=hard?4.2:3.3,react=hard?270:400;let tx=u.bx,tz=u.bz;
  if(g.stage==='rally'&&_.b&&!_.end){if(_.team!==me_.team){if(n-_.t<react)return;const T=g.pl.map((p,k)=>k).filter(k=>g.pl[k].team===me_.team);
     if(n-(u.pt||0)>110||u.pn!==_.n){u.pt=n;u.pn=_.n;u.pl=PB.plan(_.b,_.bn,u,sd,spd,_.serving)}const pl=u.pl,mate=T.find(k=>k!==i);let mine=!!pl;
     if(_.serving)mine=i===this.recv();else if(pl&&mate!==undefined){const mu=_.pos[mate],a=Math.abs(pl.x-u.x)+Math.abs(pl.z-u.z)*.6,b=Math.abs(pl.x-mu.x)+Math.abs(pl.z-mu.z)*.6;mine=a<b-.05||(Math.abs(a-b)<=.05&&i<mate)}
     if(mine&&pl){const left=pl.t-(n-u.pt)/1000,fh=(pl.x-u.x)*sd>=-.1;tx=pl.x-sd*(fh?.62:-.58)*(pl.y>1.8?.4:1);tz=pl.z+sd*.3;const near=Math.hypot(_.b.x-u.x,_.b.z-u.z);if(left<=.045&&near<1.5&&_.b.y<2.75&&(!_.serving||_.bn>0)&&Math.sign(_.b.z)===sd){this.botHit(i,sd,hard);return}}
     else{tx=u.bx;tz=sd*6.4}}
   else{const deep=Math.abs(_.b.z)<9;tz=sd*(_.lob||_.volley?2.9:deep&&g.pl.length>2?4.2:5.2);if(g.pl.length===2)tx=Math.max(-2,Math.min(2,_.b.x*.35));else tx=(u.bx>0?1:-1)*2.35+_.b.x*.12}}
  else if(g.stage==='count')return;
  const dx=tx-u.x,dz=tz-u.z,l=Math.hypot(dx,dz);if(l>.04){const s=Math.min(l,spd*dt);u.x+=dx/l*s;u.z+=dz/l*s}u.x=Math.max(-4.7,Math.min(4.7,u.x));u.z=sd*Math.max(.7,Math.min(9.6,sd*u.z))},
 botHit(i,sd,hard){const g=S.g,_=S._g,b=_.b,opp=g.pl.map((p,k)=>k).filter(k=>g.pl[k].team!==g.pl[i].team).map(k=>_.pos[k]),netp=opp.filter(o=>Math.abs(o.z)<4.6).length,r=Math.random();let kind='drive';if(b.y>1.9&&Math.abs(b.z)<6.6&&r<.8)kind='smash';else if(netp&&r<(Math.abs(b.z)>6?.5:.2))kind='lob';else if(Math.abs(b.z)<4&&r<.25)kind='soft';else if(r>.93)kind='soft';
  let aim=0,bd=-1;for(const a of[-.85,-.35,.25,.8]){const d=Math.min(...opp.map(o=>Math.hypot(o.x-a*3.9,(kind==='soft'?2.7:7.5)-Math.abs(o.z))))+Math.random()*(hard?2.2:4);if(d>bd){bd=d;aim=a}}
  const st=Math.min(1,Math.max(0,Math.hypot(b.x-_.pos[i].x,b.z-_.pos[i].z)-.8)),sp0=Math.hypot(b.vx,b.vy,b.vz),q=Math.max(.12,(hard?.93:.8)-Math.random()*(hard?.42:.55)-st*.35-Math.max(0,sp0-9)*.022-(_.bn===0?.1:0)-Math.min(.25,_.len*.012));_.lob=kind==='lob';_.volley=_.bn===0;const s=PB.shot({x:b.x,y:Math.max(.3,b.y),z:b.z},kind,aim,q,sd);this.hit(i,s)},
 kick(id){const i=this.idx(id);if(i>=0)S.g.pl[i].id=-1-i},
 tile(p){const g=S.g,i=this.idx(p.id);return{bt:i<0?'بيتفرج':'',on:i>=0&&g.stage!=='count'&&i===this.server(),sc:i<0?'':g.gm[g.pl[i].team]}},
 pts(t){const g=S.g;return g.tb?g.pt[t]:this.PT[g.pt[t]]},
 rt(m){this.en?.net(m)},
 view(st){const key=S.gid+'padel';if(st.dataset.k!==key||!st.querySelector('.fps')){st.dataset.k=key;this.en?.stop();if(typeof padelEngine!=='function')return;st.innerHTML=PADEL_HTML;this.en=padelEngine(st.querySelector('.fps'))}this.en?.state()},
};
setInterval(()=>{if(S&&host&&S.phase==='padel'&&S._g?.pos)GX.padel.loop();if(GX.padel.en&&(!S||S.phase!=='padel')){GX.padel.en.stop();GX.padel.en=null}},16);

const PADEL_HTML=`<div class="fps gxp pd"><canvas></canvas><div class="hud"><div class="big2"></div><div class="tip"></div><div class="tl pdl"></div></div>
 <div class="touch"><div class="joy"><i></i></div><button class="tb drv" data-h="drive">قوية</button><button class="tb lob" data-h="lob">لوب</button><button class="tb sof" data-h="soft">ناعمة</button></div><div class="cover"><p>بنجهّز الملعب…</p></div></div>`;

function padelEngine(root){
 const G=GX.padel,q=s=>root.querySelector(s),cv=q('canvas'),coarse=!!APP||/Android|iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||matchMedia('(pointer:coarse)').matches;root.classList.toggle('coarse',coarse);
 let shotK,cpos={},clook={},shotStage,shotAt=0,blobT,bshadow,trail,hist=[],T,ren,scene,cam,C,ball,mark,ring,land,run=true,ready=false,last=0,lp=0,q_=coarse?2:2,lvl=0,slow=0,lastMsg='';
 const U=[],keys={},joy={x:0,y:0,id:null},drag={},offs=[];let me_=-2,sd=1;
 const B={b:null,n:0,by:-1,bn:0,serving:false,acc:0,off:null,ofT:0,mine:0,dead:false};let toss=null,intent=null,plan=null,planAt=0,camX=0,camZ=0,cheerT=0,path=null,vel=[0,0];
 const tm=i=>S.g.pl[i].team,side=i=>G.side(tm(i));
 /* أصوات: ضربة المضرب، الأرض، الزجاج، الشبك */
 const snd=(f,d,v,type='lowpass',tone=0)=>{if(!ac||ac.state!=='running'||v<.02)return;const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*(1-i/n)**4;const s=ac.createBufferSource(),g=ac.createGain(),l=ac.createBiquadFilter();l.type=type;l.frequency.value=f;l.Q.value=type==='bandpass'?3:.7;s.buffer=b;g.gain.value=v;s.connect(l).connect(g).connect(ac.destination);s.start();if(tone){const o=ac.createOscillator(),h=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(tone,t);o.frequency.exponentialRampToValueAtTime(tone*.55,t+d);h.gain.setValueAtTime(v*.8,t);h.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(h).connect(ac.destination);o.start();o.stop(t+d+.02)}};
 const S_={hit:v=>snd(1900,.09,.55*v,'bandpass',330),g:v=>snd(700,.07,.35*v,'lowpass',150),w:v=>snd(900,.16,.42*v,'lowpass',105),f:v=>{snd(3800,.3,.3*v,'highpass');snd(2300,.2,.2*v,'bandpass')},n:v=>snd(500,.14,.3*v)};
 const vol=p=>Math.max(.25,1-Math.abs(p.z-sd*8)/28);
 const show=(e,c,ms)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c);clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove(c),ms)},say=(t,ms=1500)=>{const b=q('.big2');b.innerHTML=t;show(b,'on',ms)};
 let tipT=0;const tip=t=>{const e=q('.tip');e.textContent=t;show(e,'on',900)};
 const rest=()=>new Promise(r=>setTimeout(r,30));
 async function build(){const g=S.g;await rest();if(!run)return;scene=new T.Scene();C=PART.court(scene,ren);cam=new T.PerspectiveCamera(42,1,.1,220);ball=PART.ballM();ball.visible=false;scene.add(ball);
 blobT=PART.cv(128,128,c=>{const g=c.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(0,0,0,.55)');g.addColorStop(.45,'rgba(0,0,0,.28)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,128,128)});
 bshadow=new T.Mesh(new T.PlaneGeometry(.22,.22).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false}));scene.add(bshadow);
 trail=Array.from({length:10},(_,i)=>{const m=new T.Mesh(new T.SphereGeometry(PB.R*(1-i*.075),8,6),new T.MeshBasicMaterial({color:'#e6ff5a',transparent:true,opacity:.34*(1-i/10),depthWrite:false}));m.visible=false;scene.add(m);return m});
  const rg=(a,b_,c,o)=>{const x=new T.RingGeometry(a,b_,40);x.rotateX(-Math.PI/2);const m=new T.Mesh(x,new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}));m.position.y=.012;m.visible=false;m.renderOrder=1;scene.add(m);return m};mark=rg(.36,.4,'#fff',.55);ring=rg(.94,1,'#ffe14d',.9);land=rg(0,.13,'#eaff5a',.75);
  for(let i=0;i<g.pl.length;i++){const p=g.pl[i],t=p.team;const s=await PART.athlete(p.ch,G.TC[t],t===0);await rest();if(!run)return;scene.add(s.root);const nm=G.nm(i),c=PART.cv(256,56,c=>{c.font='700 32px Baloo,sans-serif';c.textAlign='center';c.textBaseline='middle';const k=Math.min(240,c.measureText(nm).width+34);c.fillStyle='rgba(12,12,12,.6)';c.beginPath();c.roundRect(128-k/2,6,k,44,9);c.fill();c.fillStyle=G.TC[t];c.fillRect(128-k/2,44,k,6);c.fillStyle='#fff';c.fillText(nm,128,27)}),tag=new T.Sprite(new T.SpriteMaterial({map:c,transparent:true,depthWrite:false}));tag.scale.set(.9,.197,1);const blob=new T.Mesh(new T.PlaneGeometry(1.05,1.05).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false}));scene.add(blob);tag.renderOrder=6;scene.add(tag);U[i]={s,tag,nm,blob,x:0,z:side(i)*7,buf:[],vx:0,vz:0,step:0}}
  who()}
 function who(){const m=G.idx(me);if(m===me_)return;me_=m;sd=m>=0?side(m):1;C?.ends[sd].near(true);C?.ends[-sd].near(false);camX=m>=0?U[m]?.x||0:0;root.classList.toggle('watch',m<0)}
 /* الشبكة */
 function net(m){if(!ready){if(m.r)net.r=m;return}const n=performance.now();
  if(m.p)m.p.forEach((p,i)=>{const u=U[i];if(!u||i===me_)return;u.buf.push({t:n,x:p[0]/100,z:p[1]/100});if(u.buf.length>10)u.buf.shift()});
  if(m.r){m.r.forEach((p,i)=>{const u=U[i];if(!u)return;u.tx=p[0]/100;u.tz=p[1]/100;u.buf=[];u.walk=n+1100;if(S.g.no===0&&!S.g.n){u.x=u.tx;u.z=u.tz}});B.b=null;B.dead=true;toss=null;intent=null;path=null;cheerT=0;ball.visible=false}
  if(m.s!==undefined){toss={i:m.s,t:n};U[m.s].s.prep=1;U[m.s].s.kind='sv'}
  if(m.b){const[k,x,y,z,vx,vy,vz,sp,by,kind]=m.b;if(by===me_&&B.mine===k&&!B.dead){B.n=k;return}const nb=PB.mk(x/1000,y/1000,z/1000,vx/1000,vy/1000,vz/1000,sp/100);contact(k,nb,by,kind)}}
 function contact(k,nb,by,kind){const n=performance.now(),o=B.b&&!B.dead?ball.position.clone():null;B.serving=!!toss;toss=null;B.b=nb;B.n=k;B.by=by;B.bn=0;B.acc=0;B.dead=false;B.t=n;B.off=o?o.sub(new T.Vector3(nb.x,nb.y,nb.z)):null;if(B.off&&B.off.length()>3)B.off=null;B.ofT=n;plan=null;planAt=0;path=null;if(by!==me_||!B.mine)intent=null;
  const u=U[by],d=side(by),vv=kind==='drive'&&Math.abs(nb.z)<4.2?'vol':kind;u.s.hit(vv,[(nb.x-u.x)*d,nb.y,(u.z-nb.z)*d],by===me_&&kind!=='serve'?.03:.012);S_.hit(vol(nb)*(kind==='smash'?1.4:kind==='soft'?.6:1));land.visible=false;
  /* مكان النزول لو الكورة جاية ناحيتي */
  if(me_<0||tm(by)!==tm(me_)){const c=PB.copy(nb);for(let i=0;i<1400;i++){if(PB.step(c).includes('g')){if(Math.abs(c.x)<5&&Math.sign(c.z)!==d){land.position.set(c.x,.013,c.z);land.visible=me_>=0}break}}}}
 const send_=m=>send(m);
 /* الضربة بتاعتي */
 function press(kind){audio();const g=S.g;if(me_<0||!ready)return;if(g.stage==='serve'&&me_===G.server()){if(!toss&&!press.sv){press.sv=performance.now();send_({t:'sv',a:aim()})}return}if(g.stage!=='rally')return;intent={kind,t:performance.now(),d:null}}
 const aim=()=>{const k=Object.values(drag).find(d=>Math.abs(d.x)>14);if(k)return Math.max(-1,Math.min(1,k.x/55));const x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)||joy.x;return Math.max(-1,Math.min(1,x))};
 function strike(){const u=U[me_],b=B.b;let kind=intent.kind,a=aim();if(kind==='drive'&&b.y>1.8)kind='smash';
  if(!a){/* من غير توجيه: ناحية المكان الفاضي */const op=U.filter((_,i)=>tm(i)!==tm(me_)),l=x=>Math.min(...op.map(o=>Math.abs(o.x-x)));a=(l(3)>l(-3)?1:-1)*.55}else a*=sd;
  const lead=(performance.now()-intent.t)/1000,reach=Math.hypot(b.x-u.x,b.z-u.z);let qq=1-Math.max(0,Math.abs(lead-.28)-.12)*.95-Math.max(0,reach-1)*.45;qq=Math.max(.25,Math.min(1,qq));if(kind==='lob')qq=Math.max(.45,qq);const p={x:b.x,y:Math.max(.25,b.y),z:b.z},s=PB.shot(p,kind,a,qq,sd);tip(lead<.12?'متأخر':lead>.62?'بدري':qq>.9?'ممتازة!':'كويسة');
  const m={t:'ph',n:B.n,k:kind,b:[s.x,s.y,s.z,s.vx,s.vy,s.vz].map(v=>Math.round(v*1000)).concat(Math.round(s.sp*100))};B.mine=B.n+1;intent=null;send_({t:'pp',x:Math.round(u.x*100),z:Math.round(u.z*100)});send_(m);if(B.n+1===B.mine&&B.by!==me_)contact(B.mine,PB.mk(s.x,s.y,s.z,s.vx,s.vy,s.vz,s.sp),me_,kind);navigator.vibrate?.(18)}
 function state(){if(S.phase!=='padel'||!S.g.pl||!U.length)return;who();const g=S.g,nm=t=>g.pl.map((p,i)=>i).filter(i=>g.pl[i].team===t).map(i=>i===me_?'أنا':'<bdi>'+esc(G.nm(i).split(' ')[0])+'</bdi>').join(' و '),sv=tm(G.server());
  q('.pdl').innerHTML=[0,1].map(t=>`<div style="--c:${G.TC[t]}"><i class="${sv===t?'on':''}"></i><span dir="rtl">${nm(t)}</span><b>${g.gm[t]}</b><em>${G.pts(t)}</em></div>`).join('');
  const k=g.no+'|'+g.stage+'|'+g.msg+'|'+g.fault;if(k!==lastMsg){lastMsg=k;if(g.stage==='serve'||g.stage==='rally')press.sv=0;if(g.stage==='point'){B.pt=true;intent=null;const mt=me_>=0?tm(me_):-1;let h;if(g.over!==undefined)h=me_<0?'انتهى الماتش':g.over===mt?'كسبتوا الماتش!':'الماتش خلص';else if(g.redo)h=esc(g.msg);else h=(g.game?'شوط ':'نقطة ')+(me_<0?nm(g.last):g.last===mt?(g.pl.length>2?'لينا':'ليك'):(g.pl.length>2?'ليهم':'للخصم'))+`<small>${esc(g.msg)}</small>`;say(h,2300);if(!g.redo){beep(g.last===mt||me_<0?[659,880]:[330,262],.09);if(g.game||g.over!==undefined)cheerT=g.last+1}}else{B.pt=false;if(g.stage==='serve'){cheerT=0;if(me_>=0&&G.server()===me_)say('إرسالك'+(g.fault?' التاني':''),1200);else if(g.pt[0]===3&&g.pt[1]===3&&!g.tb)say('نقطة ذهبية',1300)}}}}
 /* حركتي: العصاية، ولو سايبها اللاعب بيروح للكورة لوحده */
 function moveMe(dt,n){const u=U[me_],g=S.g,srv=g.stage==='serve'&&me_===G.server();let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y,s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;const l=Math.hypot(f,s);if(l>1){f/=l;s/=l}let vx=0,vz=0,sp=5.3;const play=g.stage==='rally'&&!B.pt,man=l>.15&&!(intent&&plan);
  if(u.walk>n&&!play){const dx=u.tx-u.x,dz=u.tz-u.z,d=Math.hypot(dx,dz);if(d>.05){const v=Math.min(4.2,d/.12);vx=dx/d*v;vz=dz/d*v}}
  else if(srv||g.stage==='count'||g.stage==='point'){vx=0;vz=0;if(srv){const bx=Math.sign(u.tx||1);vx=s*sd*2.4;const nx=u.x+vx*dt;if(nx*bx<.4||nx*bx>4.4)vx=0}}
  else if(man){vx=s*sd*sp;vz=-f*sd*sp}
  else if(play&&B.b&&!B.dead&&tm(B.by)!==tm(me_)){if(plan&&(n-B.t>200||intent)&&(mineBall()||intent)){const rel=(plan.x-u.x)*sd,fh=rel>=-.15,tx=plan.x-sd*(fh?.62:-.56)*(plan.y>1.8?.4:1),tz=plan.z+sd*.3,dx=tx-u.x,dz=tz-u.z,d=Math.hypot(dx,dz);if(d>.05){const v=Math.min(4.3,d/.09);vx=dx/d*v;vz=dz/d*v}}}
  else if(play&&g.pl.length>=2&&B.b&&tm(B.by)===tm(me_)){/* رجوع هادي لمكان كويس */const hx=g.pl.length>2?Math.sign(u.tx||1)*2.3:B.b.x*.3,hz=sd*5.2,dx=hx-u.x,dz=hz-u.z,d=Math.hypot(dx,dz);if(d>.3){const v=Math.min(3.2,d/.3);vx=dx/d*v;vz=dz/d*v}}
  const k=Math.min(1,dt*13);vel[0]+=(vx-vel[0])*k;vel[1]+=(vz-vel[1])*k;u.x=Math.max(-4.7,Math.min(4.7,u.x+vel[0]*dt));u.z=sd*Math.max(.55,Math.min(9.65,sd*(u.z+vel[1]*dt)))}
 function mineBall(){if(B.serving)return G.recv()===me_;const m=S.g.pl.findIndex((p,i)=>i!==me_&&p.team===tm(me_));if(m<0||!plan)return true;const d=o=>Math.abs(plan.x-o.x)+Math.abs(plan.z-o.z)*.6;return d(U[me_])<d(U[m])+.25}
 const low=()=>{lvl=2;q_=Math.min(q_,.75);ren.shadowMap.enabled=false;C.sun.castShadow=false;scene.traverse(o=>o.material&&(o.material.needsUpdate=true));size()};let heavy=0,wasT=0;
 function frame(ts){if(!run)return;/* جهاز ضعيف: نسيب للشاشة وقت تتحدّث بدل ما تتجمّد */if(heavy>120)setTimeout(()=>requestAnimationFrame(frame),40);else requestAnimationFrame(frame);if(!cv.isConnected)return stop();const dt=Math.min(.05,(ts-last)/1000||0);last=ts;const n=performance.now(),g=S.g;if(S.phase!=='padel'||!g.pl||g.pl.length!==U.length)return;
  if(ts>4000){slow=slow*.97+(dt>.031?1:0)*.03;if(slow>.6){slow=0;if(q_>1.05){q_=1;size()}else if(lvl===0){lvl=1;ren.shadowMap.type=T.BasicShadowMap;C.sun.shadow.mapSize.set(1024,1024);C.sun.shadow.map?.dispose();C.sun.shadow.map=null;scene.traverse(o=>o.material&&(o.material.needsUpdate=true))}else if(q_>.7){q_-=.15;size()}}}
  /* الكورة */
  if(B.b){const want=Math.floor((n-B.t)/1000/PB.DT);let k=Math.min(80,want-B.acc);if(want-B.acc>80)B.acc=want-80;while(k-->0){B.acc++;const v=Math.hypot(B.b.vx,B.b.vy,B.b.vz),e=PB.step(B.b);if(e){const w=Math.min(1,v/16)*vol(B.b);if(e.includes('g')&&v>1){if(Math.sign(B.b.z)!==side(B.by))B.bn++;S_.g(w);land.visible=false}if(e.includes('w'))S_.w(w);if(e.includes('f'))S_.f(w);if(/[nc]/.test(e))S_.n(w)}}
   ball.visible=true;ball.position.set(B.b.x,B.b.y,B.b.z);if(B.off){const f=1-(n-B.ofT)/130;if(f<=0)B.off=null;else ball.position.addScaledVector(B.off,f*f)}const r=dt/PB.R*.35;ball.rotation.x+=B.b.vz*r;ball.rotation.z-=B.b.vx*r;ball.scale.setScalar(cam.aspect<.8?1.35:1.15)}
  else{const s=toss?toss.i:g.stage==='serve'?G.server():-1;if(s>=0){const u=U[s],d=side(s),t=toss?(n-toss.t)/1000:0;ball.visible=true;const y=t<.45?1.03-4.9*t*t:.04+5.6*(t-.45)-4.9*(t-.45)**2;ball.position.set(u.x+d*(toss?.45:.1),toss?Math.max(.03,y):1.03,u.z-d*(toss?.25:.42))}else ball.visible=false}
  /* ضل الكورة وأثرها */
  bshadow.visible=ball.visible;if(ball.visible){bshadow.position.set(ball.position.x,.01,ball.position.z);bshadow.scale.setScalar(1+ball.position.y*.15);bshadow.material.opacity=Math.max(.25,1-ball.position.y*.28)}
  if(B.b&&ball.visible){hist.unshift(ball.position.clone());hist.length=Math.min(hist.length,11)}else hist.length=0;
  trail.forEach((m,i)=>{const p=hist[i+1],q=hist[i];m.visible=!!p&&q.distanceTo(p)>.07&&q.distanceTo(p)<1.2;if(m.visible)m.position.lerpVectors(q,p,.6)});
  /* خطة الوصول للكورة */
  const live=B.b&&!B.pt&&g.stage==='rally';if(live&&me_>=0&&tm(B.by)!==tm(me_)&&n-planAt>90){planAt=n;plan=PB.plan(B.b,B.bn,U[me_],sd,4.7,B.serving);if(plan)plan.at=n+plan.t*1000}if(!live||me_<0||tm(B.by)===tm(me_))plan=null;
  if(me_>=0){moveMe(dt,n);if(n-lp>60){lp=n;send_({t:'pp',x:Math.round(U[me_].x*100),z:Math.round(U[me_].z*100)})}
   if(intent&&live&&tm(B.by)!==tm(me_)){const u=U[me_],b=B.b,d=Math.hypot(b.x-u.x,b.z-u.z),vn=(b.x-u.x)*b.vx+(b.z-u.z)*b.vz,can=d<1.55&&b.y<2.95&&Math.sign(b.z)===sd&&(!B.serving||B.bn>0);if(can&&(vn>=0||d<.85||plan&&plan.at-n<15))strike();else if(n-intent.t>1100)intent=null}}
  for(let i=0;i<U.length;i++){const u=U[i],d=side(i),ox=u.px??u.x,oz=u.pz??u.z;if(i!==me_){if(u.buf.length){const b=u.buf,t=n-110;while(b.length>2&&b[1].t<=t)b.shift();const a=b[0],c=b[1]||a,k=a===c?1:Math.max(0,Math.min(1,(t-a.t)/(c.t-a.t||1)));const X=a.x+(c.x-a.x)*k,Z=a.z+(c.z-a.z)*k,D=Math.hypot(X-u.x,Z-u.z),m=u.walk>n-500?5.2*dt:Math.max(7*dt,D*Math.min(1,dt*14));if(D>m){u.x+=(X-u.x)/D*m;u.z+=(Z-u.z)/D*m}else{u.x=X;u.z=Z}}else if(u.walk){const dx=u.tx-u.x,dz=u.tz-u.z,D=Math.hypot(dx,dz),m=4.4*dt;if(D>m){u.x+=dx/D*m;u.z+=dz/D*m}}}
   u.px=u.x;u.pz=u.z;if(dt>0){const k=Math.min(1,dt*9);u.vx+=(Math.max(-6,Math.min(6,(u.x-ox)/dt))-u.vx)*k;u.vz+=(Math.max(-6,Math.min(6,(u.z-oz)/dt))-u.vz)*k}
   const s=u.s;/* نطة خفيفة وقت ما الخصم يضرب */let hy=0;if(live&&tm(B.by)!==tm(i)){if(u.seen!==B.by+':'+B.t){u.seen=B.by+':'+B.t;u.hop=n}const t=(n-u.hop)/240;if(t<1&&!s.swing)hy=Math.sin(Math.PI*t)*.075}s.root.position.set(u.x,hy,u.z);if(u.blob)u.blob.position.set(u.x,.008,u.z);s.root.rotation.y=d>0?Math.PI:0;s.look=ball.visible?ball.position:null;
   /* تحضير الضربة قبل وصول الكورة */
   if(!s.swing&&!(toss?.i===i)){let p=0;if(live&&tm(B.by)!==tm(i)){const pl=i===me_?plan:(u.pt=u.pt&&n-u.pt<140?u.pt:(u.pln=PB.plan(B.b,B.bn,u,d,4.6,B.serving),u.pln&&(u.pln.at=n+u.pln.t*1000),n),u.pln);if(pl){const mate=U.find((o,j)=>j!==i&&tm(j)===tm(i)),dd=o=>Math.hypot(pl.x-o.x,pl.z-o.z),near=!mate||dd(u)<=dd(mate)+.1;const lt=(pl.at-n)/1000;if(near||(i===me_&&intent)){p=Math.max(0,Math.min(1,(.95-lt)/.4));if(p>0){const kd=i===me_&&intent?intent.kind:Math.abs(pl.z)<4.2?'vol':'drive';const nk=s.pick(kd,[(pl.x-u.x)*d,pl.y]);if(s.prep<.3||nk==='sm')s.kind=nk}}}}s.prep+=(p-s.prep)*Math.min(1,dt*12)}
   if(toss?.i===i&&n-toss.t<620){s.kind='sv';s.prep=Math.min(1,(n-toss.t)/260)}s.cheer+=((cheerT&&cheerT-1===tm(i)?1:0)-s.cheer)*Math.min(1,dt*6);
   s.pose(dt,-u.vz*d,u.vx*d);const v=Math.hypot(u.vx,u.vz);u.step+=v*dt;if(v>2.6&&u.step>1.7){u.step=0;snd(2600,.05,.05*(i===me_?1.4:1),'bandpass')}
   u.tag.position.set(u.x,2.14,u.z);u.tag.visible=i!==me_;const ds=cam.position.distanceTo(u.tag.position),ts_=Math.max(.75,ds*.062)*(cam.aspect<.8?1.25:1);u.tag.scale.set(ts_,ts_*.219,1)}
  /* علامات المساعدة */
  if(me_>=0){mark.visible=true;mark.position.set(U[me_].x,.012,U[me_].z);const on=plan&&live&&(mineBall()||intent);ring.visible=!!on;if(on){const lt=Math.max(0,(plan.at-n)/1000);ring.position.set(plan.x,.014,plan.z);ring.scale.setScalar(.22+Math.min(1.4,lt)*.95);ring.material.color.set(lt<.42&&lt>.12?'#4dff7a':'#ffe14d')}}else mark.visible=ring.visible=false;
  /* الكاميرا */
  const por=cam.aspect<.8,m=me_>=0?U[me_]:{x:(B.b?.x||0)*.4,z:7};camX+=((por?m.x*.8:m.x*.42)-camX)*Math.min(1,dt*4);const cz=Math.max(por?10.4:11,Math.abs(m.z)+(por?5.4:6));camZ+=(cz-(camZ||cz))*Math.min(1,dt*3);if(!camZ)camZ=cz;const hh=me_<0?5.6:por?3.9:3.8;
  let px=camX,py=hh,pz=sd*(camZ+(me_<0?3:0)),lx=camX*(por?.72:.6),ly=por?.3:.7,lz=sd*(por?-.4:-.2),fv=por?58:cam.aspect>1.9?33:39,sp=4.5;
  q('.cover').classList.toggle('tv',g.stage==='count');
  /* لقطة تلفزيون قريبة: قبل الماتش على كل لاعب، وبعد النقطة على المرسل */
  if(g.stage!==shotStage){shotStage=g.stage;shotAt=n}
  const t=(n-shotAt)/1000,intro=g.stage==='count',after=g.stage==='point'&&t>.5;
  if(intro||after){const k=intro?Math.floor(t/1.5)%U.length:G.server(),u=U[k],d=side(k),tt=intro?(t%1.5):t;px=u.x+d*(.8-tt*.25);py=1.7;pz=u.z-d*(por?3.6:2.9);lx=u.x;ly=por?1.3:1.35;lz=u.z;fv=por?40:28;if(intro&&shotK!==k){shotK=k;cpos={};clook={};cam.fov=fv}sp=6;u.tag.visible=false}
  cpos.x??=px;const c=Math.min(1,dt*sp);cpos.x+=(px-cpos.x)*c;cpos.y=(cpos.y??py)+(py-(cpos.y??py))*c;cpos.z=(cpos.z??pz)+(pz-(cpos.z??pz))*c;clook.x=(clook.x??lx)+(lx-(clook.x??lx))*c;clook.y=(clook.y??ly)+(ly-(clook.y??ly))*c;clook.z=(clook.z??lz)+(lz-(clook.z??lz))*c;
  cam.position.set(cpos.x,cpos.y,cpos.z);cam.lookAt(clook.x,clook.y,clook.z);const nf=cam.fov+(fv-cam.fov)*c;if(Math.abs(nf-cam.fov)>.01){cam.fov=nf;cam.updateProjectionMatrix()}
  const gap=ts-wasT;wasT=ts;heavy=heavy*.6+(gap<9000?gap:0)*.4;if(heavy>160&&lvl<2)low();
  ren.render(scene,cam)}
 const slowT=setInterval(()=>{if(!ready||!S||S.phase!=='padel'||!S.g.pl)return;const g=S.g,left=Math.max(1,Math.ceil((deadline-Date.now())/1000)),c=q('.cover'),mySv=g.stage==='serve'&&me_>=0&&G.server()===me_;
  const k=g.stage==='count'?`<p class="cnt">${left}</p><p>${me_<0?'إنت بتتفرج، ودورك الجولة الجاية':coarse?'العصاية للحركة والتوجيه، ودوس الضربة لما الدايرة تبقى خضرا':'الأسهم أو W A S D للحركة والتوجيه. مسافة: قوية، E: لوب، Q: ناعمة. دوس لما الدايرة تبقى خضرا'}</p>`:'';if(c._h!==k){c._h=k;c.innerHTML=k;c.classList.toggle('none',!k)}const d=q('.drv');if(d._s!==mySv){d._s=mySv;d.textContent=mySv?'إرسال':'قوية';root.classList.toggle('serve',mySv)}},150);
 function size(){const w=root.clientWidth,h=root.clientHeight;if(!w||!h||!ren||!cam)return;ren.setPixelRatio(Math.min(devicePixelRatio||1,q_));ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
 const ro=new ResizeObserver(size);ro.observe(root);
 const on=(t,e,f)=>{t.addEventListener(e,f);offs.push(()=>t.removeEventListener(e,f))};
 on(document,'keydown',e=>{if(!S||S.phase!=='padel'||document.querySelector('dialog[open]')||/INPUT/.test(document.activeElement?.tagName))return;keys[e.code]=true;if(!e.repeat){if(['Space','KeyJ','Enter'].includes(e.code))press('drive');if(['KeyE','KeyK'].includes(e.code))press('lob');if(['KeyQ','KeyL'].includes(e.code))press('soft')}if(/^(Space|Arrow|Enter)/.test(e.code))e.preventDefault()});on(document,'keyup',e=>{keys[e.code]=false});on(window,'blur',()=>{for(const k in keys)keys[k]=false});on(root,'contextmenu',e=>e.preventDefault());
 if(!coarse)on(root,'mousedown',e=>press(e.button===2?'lob':'drive'));
 else{const J=q('.joy'),K=J.firstChild;on(root,'pointerdown',e=>{audio();const b=e.target.closest('.tb'),r=root.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;try{root.setPointerCapture(e.pointerId)}catch{}if(b){b.classList.add('sel');drag[e.pointerId]={ox:e.clientX,x:0,b};press(b.dataset.h);return}if(x<r.width*.55&&joy.id===null){Object.assign(joy,{id:e.pointerId,ox:x,oy:y});J.style.left=x+'px';J.style.top=y+'px';J.classList.add('on')}});
  on(root,'pointermove',e=>{if(e.pointerId===joy.id){const r=root.getBoundingClientRect();let x=(e.clientX-r.left-joy.ox)/46,y=(e.clientY-r.top-joy.oy)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=Math.abs(x)<.12?0:x;joy.y=Math.abs(y)<.12?0:y;K.style.transform=`translate(${x*34}px,${y*34}px)`;return}const d=drag[e.pointerId];if(d)d.x=e.clientX-d.ox});
  const up=e=>{if(e.pointerId===joy.id){Object.assign(joy,{id:null,x:0,y:0});J.classList.remove('on');J.style.left=J.style.top='';K.style.transform=''}const d=drag[e.pointerId];if(d){d.b.classList.remove('sel');setTimeout(()=>delete drag[e.pointerId],350)}};on(root,'pointerup',up);on(root,'pointercancel',up)}
 function stop(){if(!run)return;run=false;clearInterval(slowT);ro.disconnect();offs.forEach(f=>f());for(const u of U){u.s.dispose();u.tag.material.map.dispose();u.tag.material.dispose()}C?.dispose();ren?.dispose();ren?.forceContextLoss?.()}
 loadThree().then(()=>PART.load()).then(async()=>{if(!run)return;T=THREE;ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=.92;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;await build();if(!run)return;const h=S._g?.pos;U.forEach((u,i)=>{const p=net.r?.r?.[i]||(h&&[h[i].x*100,h[i].z*100]);if(p){u.x=u.tx=p[0]/100;u.z=u.tz=p[1]/100}});ready=true;size();state();requestAnimationFrame(frame)}).catch(e=>{console.error('padel',e?.message||e,e?.stack);q('.cover').innerHTML='<p>الجهاز أو المتصفح ده مش قادر يشغّل الـ 3D.</p>'});
 return{net,state:()=>ready&&state(),stop,_:{U,B,press,joy,get plan(){return plan},get me_(){return me_},get cam(){return cam},get ren(){return ren},get ready(){return ready},get q_(){return q_},mineBall:()=>mineBall()}}}
setInterval(()=>{if(S&&(S.phase==='lobby'||S.phase==='results')&&S.game==='padel'&&!PART.pre){PART.pre=true;(async()=>{await loadThree();await PART.load();for(const i of[...new Set([S.chars?.[me]??0,0,1,2,3,4,5])]){await PART.model(i);await new Promise(r=>setTimeout(r,150))}})().catch(()=>{PART.pre=false})}},700);
