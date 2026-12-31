'use strict';
/* ضرب نار: من عين اللاعب، ساحة فيها ساتر، والإصابة ألوان. راس كل لاعب عليها فيديو كاميرته.
   كل جهاز بيحرّك صاحبه ويحسب طلقته، وصاحب الغرفة بيراجع الطلقة ويحسب الصحة والنقط ويحرّك البوتات. */
const FX=(()=>{ // الحسابات المشتركة
 const half=[[-6,0,1.2,5,1.2,'c'],[0,-7,6,1,1.2,'c'],[-8,-8,3,3,2.6,'b'],[-3,-12,1.6,1.6,1.3,'c'],[6,-12,5,1,2.8,'w'],[-14,-4,1,6,2.8,'w'],[-13,-13.5,4,1,1.2,'c'],[-17,2,2,2,1.3,'c'],[15.5,-8,2,4,1.2,'c'],[13,-15.5,3,2.4,2.6,'b'],[-10,5,4,1,2.8,'w'],[2.5,-17,1.4,3,1.2,'c'],[-4.5,-4.5,1.3,1.3,1.3,'c'],[8,-3,1.3,1.3,1.3,'c']];
 const box=([x,z,w,d,h,k])=>({x,z,w,d,h,k,x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});
 const B=[[0,0,3,3,2.8,'t'],...half,...half.map(([x,z,...r])=>[-x,-z,...r])].map(box),A=20,R=.42;
 const SP=[[-18,-18],[18,18],[18,-18],[-18,18],[0,-19],[0,19],[-19,-9],[19,9],[9,-17.5],[-9,17.5],[-18.5,12],[18.5,-12]];
 const slab=(o,d,x0,y0,z0,x1,y1,z1)=>{let a=0,b=1e9;for(const[p,v,l,h]of[[o[0],d[0],x0,x1],[o[1],d[1],y0,y1],[o[2],d[2],z0,z1]]){if(Math.abs(v)<1e-9){if(p<l||p>h)return null;continue}let t=(l-p)/v,u=(h-p)/v;if(t>u)[t,u]=[u,t];a=Math.max(a,t);b=Math.min(b,u);if(a>b)return null}return a};
 const wall=(o,d,sh=0)=>{let t=1e9;for(const b of B){const k=slab(o,d,b.x0+sh,0,b.z0+sh,b.x1-sh,b.h-sh,b.z1-sh);if(k!==null&&k<t)t=k}
  if(d[1]<0)t=Math.min(t,-o[1]/d[1]);for(const[p,v]of[[o[0],d[0]],[o[2],d[2]]])if(v)t=Math.min(t,((v>0?A:-A)-p)/v);return t};
 const eye=c=>c?.94:1.6,headY=c=>c?.9:1.6;
 /* الطلقة على لاعب: بترجع المسافة وهل في الراس */
 const hit=(o,d,p,big=1)=>{const r=.19*big,c=[p.x-o[0],headY(p.c)-o[1],p.z-o[2]],b=c[0]*d[0]+c[1]*d[1]+c[2]*d[2],q=c[0]**2+c[1]**2+c[2]**2-b*b;const h=b>0&&q<r*r?b-Math.sqrt(r*r-q):null,w=.27*big,y=slab(o,d,p.x-w,0,p.z-w,p.x+w,headY(p.c)-.19,p.z+w);
  if(h!==null&&(y===null||h<=y+.1))return{t:h,head:true};return y!==null?{t:y,head:false}:null};
 const dir=(a,p)=>[-Math.sin(a)*Math.cos(p),Math.sin(p),-Math.cos(a)*Math.cos(p)];
 const sees=(a,b,sh=0)=>[headY(b.c),headY(b.c)*.55].some(y=>{const o=[a.x,eye(a.c),a.z],v=[b.x-a.x,y-o[1],b.z-a.z],l=Math.hypot(...v)||1;return wall(o,v.map(k=>k/l),sh)>l-.35});
 const free=(x,z,r=R)=>Math.abs(x)<A-r&&Math.abs(z)<A-r&&!B.some(b=>{const u=Math.max(b.x0,Math.min(x,b.x1))-x,v=Math.max(b.z0,Math.min(z,b.z1))-z;return u*u+v*v<r*r});
 const push=p=>{for(let k=0;k<2;k++)for(const b of B){const u=Math.max(b.x0,Math.min(p.x,b.x1)),v=Math.max(b.z0,Math.min(p.z,b.z1)),dx=p.x-u,dz=p.z-v,l=Math.hypot(dx,dz);if(l>=R)continue;if(l>1e-5){p.x=u+dx/l*R;p.z=v+dz/l*R}else{const m=[[b.x0-R-p.x,0],[b.x1+R-p.x,0],[0,b.z0-R-p.z],[0,b.z1+R-p.z]].sort((a,c)=>Math.hypot(...a)-Math.hypot(...c))[0];p.x+=m[0];p.z+=m[1]}}
  p.x=Math.max(-A+R,Math.min(A-R,p.x));p.z=Math.max(-A+R,Math.min(A-R,p.z));return p};
 /* طريق البوت: أقرب مسار على شبكة متر في متر */
 const N=2*A,id=(x,z)=>x+z*N,open=[];for(let z=0;z<N;z++)for(let x=0;x<N;x++)open.push(free(x-A+.5,z-A+.5,.46));
 const cellOf=v=>Math.max(0,Math.min(N-1,Math.floor(v+A)));
 const near=(x,z)=>{let b=0,bd=1e9;for(let i=0;i<open.length;i++)if(open[i]){const d=(i%N-A+.5-x)**2+(Math.floor(i/N)-A+.5-z)**2;if(d<bd){bd=d;b=i}}return b};
 const path=(a,b)=>{const s=near(b.x,b.z),g=near(a.x,a.z),from=new Int32Array(N*N).fill(-1),q=[s];from[s]=s;for(let h=0;h<q.length&&from[g]<0;h++){const c=q[h],x=c%N,z=(c-x)/N;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+u,Z=z+v,n=id(X,Z);if(X<0||Z<0||X>=N||Z>=N||!open[n]||from[n]>=0)continue;from[n]=c;q.push(n)}}
  const o=[];let c=g;while(from[c]>=0&&c!==s&&o.length<80){c=from[c];o.push([c%N-A+.5,Math.floor(c/N)-A+.5])}return o};
 return{B,A,R,SP,wall,hit,dir,eye,headY,sees,free,push,path,open,N}})();

GX.shoot={name:'ضرب نار',color:'#b3420e',min:1,info:'استخبى ورا الساتر واضرب. الهيد شوت بيخرّج من طلقة واحدة، والوش اللي جوه الخوذة كاميرة صاحبها. أكتر واحد جاب نقط يكسب.',
 opts:()=>[['smode',1,'كل واحد لنفسه',(S.smode||1)===1],['smode',2,'فريقين',S.smode===2],['stime',3,'3 دقايق',(S.stime||3)===3],['stime',5,'5 دقايق',S.stime===5],['sbots',1,'من غير بوتات',(S.sbots||1)===1&&S.players.length>1],['sbots',4,'زوّد 3 بوتات',S.sbots===4||S.players.length<2]],
 icon:'<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="25" fill="#fff3dc"/><circle cx="32" cy="32" r="16" fill="#c22a36"/><circle cx="32" cy="32" r="7" fill="#fff3dc"/><path d="M32 2v14M32 48v14M2 32h14M48 32h14" stroke="#33060f" stroke-width="4" stroke-linecap="round"/></svg>',
 T:['#c22a36','#2a5caa'],BN:['شعلة','برق','صقر'],
 /* ===== عند صاحب الغرفة ===== */
 start(){const nb=(S.sbots===4||online().length<2)?3:0;S.g={mode:S.smode||1,team:{},k:{},d:{},h:{},stage:'count',bots:Array.from({length:nb},(_,i)=>({id:-1-i,name:'بوت '+this.BN[i],color:['#e07a1f','#8a4fd0','#1f9e8f'][i]})),dead:[]};S._g={u:{}};
  for(const p of shuf(online()))this.add(p.id);for(const b of S.g.bots)this.add(b.id);setLeft(6000)},
 who(id){return id<0?S.g?.bots?.find(b=>b.id===id):P(id)},
 col(id){return S.g.mode===2?this.T[S.g.team[id]||0]:this.who(id)?.color||'#888'},
 add(id){const g=S.g,U=S._g.u;if(g.mode===2){const c=[0,0];for(const i in g.team)if(U[i])c[g.team[i]]++;g.team[id]=c[0]<=c[1]?0:1}g.k[id]=g.d[id]=g.h[id]=0;U[id]={x:0,z:0,a:0,p:0,c:0,hp:100,up:0,safe:0,shot:0,hurt:0,wait:id<0?0:Date.now()+25000};this.spawn(id)},
 foe(a,b){return a!==b&&!(S.g.mode===2&&S.g.team[a]===S.g.team[b])},
 spawn(id){const U=S._g.u,u=U[id],n=Date.now();let best=null,bs=-1;for(const s of shuf(FX.SP)){let m=99;for(const i in U)if(+i!==id&&!U[i].up&&this.foe(id,+i))m=Math.min(m,Math.hypot(U[i].x-s[0],U[i].z-s[1])+(FX.sees(U[i],{x:s[0],z:s[1],c:0})?0:9));if(m>bs){bs=m;best=s}}
  Object.assign(u,{x:best[0],z:best[1],a:Math.atan2(best[0],best[1]),p:0,c:0,hp:100,up:0,safe:n+2500,way:null});S.g.dead=S.g.dead.filter(i=>i!==id);this.cast([['sp',id,best[0],best[1],u.a]])},
 cast(e,p){const m={t:'rt'};if(e)m.e=e;if(p)m.p=p;for(const i in conns)try{conns[i].send(m)}catch{}this.rt(m)},
 loop(){const g=S.g,U=S._g.u,n=Date.now();
  for(const p of S.players)if(p.online&&!U[p.id]){this.add(p.id);push()}
  let ch=false;for(const i in U){const u=U[i],id=+i;if(id>=0&&!P(id)?.online){if(!u.up){u.up=1e15;g.dead.push(id);ch=true}continue}if(u.up===1e15)u.up=n;if(u.up&&n>=u.up){this.spawn(id);ch=true}
   if(!u.up&&u.hp<100&&n-u.hurt>5000&&n-(u.rg||0)>250){u.hp=Math.min(100,u.hp+4);u.rg=n;if(id>=0)this.cast([['hp',id,u.hp]])}}
  for(const i in U)if(U[i].wait>n)U[i].safe=Math.max(U[i].safe,n+2000); // محدش يتضرب قبل ما الساحة تفتح عنده
  if(ch)push();if(g.stage==='play')for(const b of g.bots)this.bot(b.id,n);
  const k=Object.keys(U).length;if(n-(this.lt||0)>(k>8?95:62)){this.lt=n;this.cast(null,Object.entries(U).map(([i,u])=>[+i,Math.round(u.x*100),Math.round(u.z*100),Math.round(u.a*100),Math.round(u.p*100),(u.c?1:0)|(u.up?2:0)|(u.safe>n?4:0)]))}},
 act(id,m){const g=S.g,u=S._g.u[id];if(!u)return;
  if(m.t==='po'){const[x,z,a,p]=[m.x,m.z,m.a,m.p].map(v=>v/100);if(![x,z,a,p].every(Number.isFinite)||u.up||Math.abs(x)>FX.A||Math.abs(z)>FX.A)return;if(Date.now()-u.safe+2500<400&&Math.hypot(x-u.x,z-u.z)>3)return;u.wait=0;u.x=x;u.z=z;u.a=a%(2*Math.PI);u.p=p;u.c=m.c?1:0;return}
  if(m.t==='sh'&&g.stage==='play'&&!u.up&&Array.isArray(m.b)&&m.b.length===3&&m.b.every(Number.isFinite)){const n=Date.now();u.tok=Math.min(4,(u.tok??4)+(n-(u.shot||n))/170);if(u.tok<1)return;u.tok--;u.shot=n;u.safe=0;this.fire(id,m.b.map(v=>v/100),m.v,!!m.h);return}},
 fire(id,to,v,head){const U=S._g.u,u=U[id],w=U[v],e=[['s',id,...to.map(x=>Math.round(x*100))]];
  if(w&&!w.up&&w.safe<Date.now()&&this.foe(id,v)&&FX.sees(u,w,.35)){w.hp-=head?100:22;w.hurt=Date.now();e.push(['h',v,Math.max(0,w.hp),id,head?1:0]);
   if(w.hp<=0){w.up=Date.now()+3500;const g=S.g;g.dead.push(v);g.d[v]++;g.k[id]++;if(head)g.h[id]++;e.push(['k',v,id,head?1:0]);this.cast(e);return push()}}
  this.cast(e)},
 bot(id,n){const U=S._g.u,u=U[id];if(u.up)return;const dt=Math.min(.1,(n-(u.lt||n))/1000);u.lt=n;let t=null,td=30;for(const i in U){const w=U[i];if(w.up||!this.foe(id,+i)||w.safe>n)continue;const d=Math.hypot(w.x-u.x,w.z-u.z);if(d<td&&FX.sees(u,w)){t=+i;td=d}}
  const turn=a=>{let k=((a-u.a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;u.a+=Math.max(-3.2*dt,Math.min(3.2*dt,k));return Math.abs(k)};
  if(t!==null){const w=U[t];if(u.tg!==t){u.tg=t;u.nx=n+700+rnd(500)}const off=turn(Math.atan2(u.x-w.x,u.z-w.z));u.p=Math.atan2(FX.headY(w.c)*.8-FX.eye(u.c),td);if(n>(u.cc||0)){u.c=Math.random()<.4?1:0;u.sd=rnd(3)-1;u.cc=n+900+rnd(1400)}
   const s=u.c?1:2;const q={x:u.x+Math.cos(u.a)*u.sd*s*dt,z:u.z-Math.sin(u.a)*u.sd*s*dt};FX.push(q);u.x=q.x;u.z=q.z;
   if(off<.25&&n>u.nx){u.nx=n+420+rnd(500);const ok=Math.random()<Math.max(.14,.6-td*.015)*(w.c?.7:1),hd=ok&&Math.random()<.09,m=ok?0:.5+Math.random();u.safe=0;const y=hd?FX.headY(w.c):FX.headY(w.c)*.6,o=[u.x,FX.eye(u.c),u.z],v=[w.x+(Math.random()-.5)*m*2-o[0],y+(ok?0:Math.random()*.7)-o[1],w.z+(Math.random()-.5)*m*2-o[2]],l=Math.hypot(...v),dd=v.map(k=>k/l),T=ok?l:Math.min(FX.wall(o,dd),40);this.fire(id,o.map((k,i)=>k+dd[i]*T),ok?t:null,hd)}
   return}
  u.tg=null;u.c=0;if(!u.way?.length||n>(u.wt||0)){let g=null,gd=1e9;for(const i in U)if(!U[i].up&&this.foe(id,+i)){const d=Math.hypot(U[i].x-u.x,U[i].z-u.z)+rnd(14);if(d<gd){gd=d;g=U[i]}}const s=FX.SP[rnd(FX.SP.length)];u.way=FX.path(u,g&&Math.random()<.75?g:{x:s[0],z:s[1]});u.wt=n+3500+rnd(2500)}
  const w=u.way[0];if(!w)return;const dx=w[0]-u.x,dz=w[1]-u.z,l=Math.hypot(dx,dz);if(l<.25){u.way.shift();return}turn(Math.atan2(-dx,-dz));u.p=0;const s=Math.min(l,3.1*dt);u.x+=dx/l*s;u.z+=dz/l*s;FX.push(u)},
 tick(){const g=S.g;if(g.stage==='count'){g.stage='play';return setLeft((S.stime||3)*60000)}this.end()},
 end(){const g=S.g,all=[...S.players.filter(p=>g.k[p.id]!==undefined).map(p=>p.id),...g.bots.map(b=>b.id)].sort((a,b)=>g.k[b]-g.k[a]||g.d[a]-g.d[b]),nm_=i=>this.who(i).name;let top,head;
  if(g.mode===2){const s=this.teams();top=i=>s[0]!==s[1]&&g.team[i]===(s[0]>s[1]?0:1);head=s[0]===s[1]?`تعادل ${s[0]} - ${s[1]}`:`${s[0]>s[1]?'الفريق الأحمر':'الفريق الأزرق'} كسب`;all.sort((a,b)=>top(b)-top(a))}
  else{const m=g.k[all[0]];top=i=>m>0&&g.k[i]===m;head=m>0?'مبروك '+all.filter(top).map(nm_).join(' و')+'!':'محدش جاب نقط'}
  endGame(head,all.map(i=>({id:i,name:nm_(i),txt:`${g.k[i]} نقطة، ${g.h[i]} هيد شوت`,top:!!top(i)})))},
 teams(){const g=S.g,s=[0,0];for(const i in g.k)s[g.team[i]||0]+=g.k[i];return s},
 kick(id){const g=S.g;delete S._g.u[id];for(const k of['k','d','h','team'])delete g[k][id];g.dead=g.dead.filter(i=>i!==id)},
 /* ===== عند الكل ===== */
 tile(p){const g=S.g;return{sc:g.k[p.id]??'',dead:g.dead.includes(p.id),bt:'',on:false}},
 rt(m){this.en?.net(m)},
 view(st){const key=S.gid+'shoot';if(st.dataset.k!==key||!st.querySelector('.fps')){st.dataset.k=key;this.en?.stop();st.innerHTML=`<div class="fps gxp"><canvas></canvas><div class="hud"><div class="cross"><i></i><i></i><i></i><i></i></div><div class="hitm"></div><div class="vig"></div><div class="big2"></div><div class="feed"></div><div class="tl"></div><div class="stat"><span class="hpb"><i></i></span><b class="am"></b></div></div>
   <div class="touch"><div class="joy"><i></i></div><button class="tb fire" aria-label="اضرب"></button><button class="tb duck">استخبى</button><button class="tb aim">قرّب</button><button class="tb rel">عمّر</button></div><div class="cover"><p>بنجهّز الساحة…</p></div></div>`;this.en=shootEngine(st.querySelector('.fps'))}
  this.en.state()},
};
setInterval(()=>{if(S&&(S.phase==='lobby'||S.phase==='results')&&S.game==='shoot'&&!threeP)loadThree().then(()=>ART.load()).catch(()=>{});
 if(S&&host&&S.phase==='shoot'&&S._g?.u)GX.shoot.loop();if(GX.shoot.en&&(!S||S.phase!=='shoot')){GX.shoot.en.stop();GX.shoot.en=null}},33);

var threeP;const loadThree=()=>threeP=threeP||new Promise((ok,no)=>{if(window.THREE)return ok();const s=document.createElement('script');s.src='vendor/three-shoot.min.js';s.onload=ok;s.onerror=()=>{threeP=null;no()};document.head.append(s)});

function shootEngine(root){
 const G=GX.shoot,q=s=>root.querySelector(s),cv=q('canvas'),coarse=!!APP||/Android|iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||matchMedia('(pointer:coarse)').matches;root.classList.toggle('coarse',coarse);
 let T,ren,scene,cam,gun,flash,run=true,ready=false,last=0,lp=0,ammo=20,reload=0,nextShot=0,firing=false,zoom=false,crouch=false,eyeH=1.52,rec=0,bob=0,hp=100,dead=true,back=0,streak=0,q_=coarse?1.35:1.6,slow=0;
 const me_={x:0,z:0,a:0,p:0,c:0},R={},keys={},joy={x:0,y:0,id:null},look={},fx=[],MAG=20;
 const noise=(v=1,f=1400,d=.13)=>{if(!ac||ac.state!=='running'||v<.02)return;const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*(1-i/n)**3;const s=ac.createBufferSource(),g=ac.createGain(),l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=f;s.buffer=b;g.gain.value=.32*v;s.connect(l).connect(g).connect(ac.destination);s.start()};
 let sun,env,mine,flashL,lvl=0,puffs=0;const holes=[],tmp={};
 function world(){scene=new T.Scene();const w=ART.world(scene,ren);sun=w.sun;env=w.env;cam=new T.PerspectiveCamera(66,1,.035,140);cam.rotation.order='YXZ';scene.add(cam);
  mine=ART.soldier(G.col(me),true);scene.add(mine.root);gun=mine.gun;flash=new T.Sprite(new T.SpriteMaterial({map:ART.flash(),blending:T.AdditiveBlending,transparent:true,depthWrite:false}));flash.scale.setScalar(.32);flash.position.set(0,.018,-.7);flash.visible=false;gun.add(flash);flashL=new T.PointLight('#ffb45a',0,7,1.8);scene.add(flashL);
  tmp.v=new T.Vector3();tmp.m=new T.Matrix4();tmp.e=new T.Euler(0,0,0,'YXZ');tmp.q=new T.Quaternion();tmp.s=new T.Vector3(1,1,1)}
 function body(id){const w=G.who(id)||{name:'?'},col=G.col(id),s=ART.soldier(col),f=ART.face(s);scene.add(s.root);const fl=new T.Sprite(new T.SpriteMaterial({map:ART.flash(),blending:T.AdditiveBlending,transparent:true,depthWrite:false}));fl.scale.setScalar(.45);fl.position.set(0,.018,-.7);fl.visible=false;s.gun.add(fl);
  const tag=new T.Sprite(new T.SpriteMaterial({map:ART.cv(256,56,c=>{c.font='700 32px Baloo,sans-serif';c.textAlign='center';c.textBaseline='middle';const k=Math.min(240,c.measureText(w.name).width+34);c.fillStyle='rgba(12,12,12,.62)';c.beginPath();c.roundRect(128-k/2,6,k,44,9);c.fill();c.fillStyle=col;c.fillRect(128-k/2,44,k,6);c.fillStyle='#fff';c.fillText(w.name,128,27)}),transparent:true}));tag.scale.set(.95,.21,1);s.root.add(tag);
  return{g:s.root,s,f,vt:null,tag,fl_:fl,col,buf:[],x:0,z:0,a:0,p:0,c:0,up_:0,vf:0,vs:0,st:0}}
 function faces(){for(const i in R){const r=R[i];if(i<0)continue;const p=P(+i),v=document.querySelector(`.tile[data-id="${i}"] video`),ok=!!(p&&hasPic(p)&&v&&v.readyState>=2&&v.videoWidth);if(ok&&r.vt?.image!==v){r.vt?.dispose();r.vt=new T.VideoTexture(v);r.vt.colorSpace=T.SRGBColorSpace;const k=v.videoWidth/v.videoHeight,q=.8;if(k>q){r.vt.repeat.x=q/k;r.vt.offset.x=(1-q/k)/2}r.f.material.map=r.f.material.emissiveMap=r.vt;r.f.material.needsUpdate=true}r.f.visible=ok}}
 const puff=(p,c,sz,t,v)=>{const m=new T.Sprite(new T.SpriteMaterial({map:ART.smoke(),color:c,transparent:true,opacity:.7,depthWrite:false}));m.position.copy(p);m.scale.setScalar(sz);scene.add(m);fx.push({m,t,T:t,k:'s',v:v||new T.Vector3((Math.random()-.5)*.5,.5+Math.random()*.5,(Math.random()-.5)*.5),sz})};
 /* اتجاه السطح اللي الطلقة خبطت فيه */
 const normal=p=>{let n=[0,1,0],b=.06;const t=(d,v)=>{d=Math.abs(d);if(d<b){b=d;n=v}};for(const o of FX.B)if(p.x>o.x0-.05&&p.x<o.x1+.05&&p.z>o.z0-.05&&p.z<o.z1+.05&&p.y<o.h+.05){t(p.x-o.x0,[-1,0,0]);t(p.x-o.x1,[1,0,0]);t(p.z-o.z0,[0,0,-1]);t(p.z-o.z1,[0,0,1]);t(p.y-o.h,[0,1,0])}t(p.x-FX.A,[-1,0,0]);t(p.x+FX.A,[1,0,0]);t(p.z-FX.A,[0,0,-1]);t(p.z+FX.A,[0,0,1]);t(p.y,[0,1,0]);return new T.Vector3(...n)};
 function tracer(a,b,soft){const d=new T.Vector3().subVectors(b,a),l=d.length(),L=Math.min(l,7),m=new T.Mesh(new T.CylinderGeometry(.006,.006,1,4),new T.MeshBasicMaterial({color:'#ffd58a',transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false}));d.normalize();m.scale.y=L;m.position.copy(a).addScaledVector(d,l*Math.random()*.4+L*.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d);if(l>4){scene.add(m);fx.push({m,t:.06,T:.06,k:'t'})}
  if(soft)for(let i=0;i<3;i++)puff(b,'#a89a86',.12,.35);
  else if(l<59){const n=normal(b);for(let i=0;i<3;i++)puff(b,n.y>.5?'#a08c70':'#b9b2a6',.1+Math.random()*.1,.5+Math.random()*.4,n.clone().multiplyScalar(.7+Math.random()).add(new T.Vector3((Math.random()-.5)*.6,.3,(Math.random()-.5)*.6)));
   const h=holes.length<48?new T.Mesh(holes.g=holes.g||new T.PlaneGeometry(.075,.075),holes.m=holes.m||new T.MeshBasicMaterial({map:ART.hole(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4})):holes.shift();h.position.copy(b).addScaledVector(n,.012);h.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);scene.add(h);holes.push(h)}
  while(fx.length>120)kill(fx.shift())}
 const drop=r=>{scene.remove(r.g);r.s.dispose();r.vt?.dispose();r.tag.material.map.dispose()};
 const kill=f=>{scene.remove(f.m);if(!f.m.isSprite)f.m.geometry.dispose();f.m.material.dispose()};
 const show=(e,c,ms)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c);clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove(c),ms)};
 const say=(t,ms=1300)=>{const b=q('.big2');b.innerHTML=t;show(b,'on',ms)};
 function net(m){if(!ready)return;const n=performance.now();
  if(m.p)for(const[i,x,z,a,p,f]of m.p){if(i===me){if(!(f&2)&&dead&&!back){place({x:x/100,z:z/100,a:a/100})}continue}const r=R[i]=R[i]||body(i);if(r.col!==G.col(i)){drop(r);R[i]=body(i);continue}r.buf.push({t:n,x:x/100,z:z/100,a:a/100,p:p/100});if(r.buf.length>12)r.buf.shift();r.c=f&1;r.up_=f&2;r.safe=f&4}
  for(const e of m.e||[]){
   if(e[0]==='s'&&e[1]!==me){const r=R[e[1]];if(!r)continue;const a=r.fl_.getWorldPosition(new T.Vector3()),b=new T.Vector3(e[2]/100,e[3]/100,e[4]/100),ds=Math.hypot(r.x-me_.x,r.z-me_.z);tracer(a,b,(m.e||[]).some(k=>k[0]==='h'&&k[3]===e[1]));r.fl_.material.rotation=Math.random()*6;r.fl_.visible=true;setTimeout(()=>r.fl_.visible=false,50);bang(Math.max(.05,.75-ds/40),ds)}
   else if(e[0]==='h'){const[,v,h,by,hd]=e;if(v===me){hp=h;hud();const w=R[by];if(w){let k=Math.atan2(me_.x-w.x,me_.z-w.z)-me_.a;q('.vig').style.setProperty('--d',-k+'rad')}show(q('.vig'),'on',600);beep([150],.09,'sawtooth');navigator.vibrate?.(60)}else{const r=R[v];if(r)r.fl=.15;if(by===me){q('.hitm').classList.toggle('hd',!!hd);show(q('.hitm'),'on',220);beep(hd?[1200,1600]:[900],.05,'square')}}}
   else if(e[0]==='hp'){if(e[1]===me){hp=e[2];hud()}}
   else if(e[0]==='k'){const[,v,by,hd]=e,N=i=>i===me?'إنت':esc(G.who(i)?.name||''),f=document.createElement('p');f.innerHTML=`<bdi style="color:${G.col(by)}">${N(by)}</bdi> ${hd?'<em>هيد شوت</em>':'<span>●</span>'} <bdi style="color:${G.col(v)}">${N(v)}</bdi>`;q('.feed').prepend(f);while(q('.feed').children.length>4)q('.feed').lastChild.remove();setTimeout(()=>f.remove(),5000);const r=R[v];
     if(by===me){streak++;say(hd?'هيد شوت!':streak>2?streak+' ورا بعض!':'جبته!');beep(hd?[784,988,1319]:[659,880],.08)}
     if(v===me){dead=true;streak=0;firing=false;back=n+3500;hp=0;hud();beep([330,247,165],.13);unzoom()}else if(r){r.dead=n;r.side=Math.random()<.5?-1:1}}
   else if(e[0]==='sp'){if(e[1]===me)place({x:e[2],z:e[3],a:e[4]});else if(R[e[1]]){R[e[1]].buf=[];R[e[1]].dead=0}}}}
 function place(s){Object.assign(me_,{x:s.x,z:s.z,a:s.a,p:0,c:0});crouch=false;q('.duck').classList.remove('sel');dead=false;back=0;hp=100;ammo=MAG;reload=0;hud()}
 function hud(){q('.hpb i').style.width=hp+'%';q('.hpb').classList.toggle('low',hp<40);q('.am').textContent=reload?'بيعمّر…':ammo+' / '+MAG;root.classList.toggle('dead',dead)}
 function state(){if(S.phase!=='shoot')return;const g=S.g;for(const i in R)if(!G.who(+i)){drop(R[i]);delete R[i]}
  if(g.mode===2){const s=G.teams();q('.tl').innerHTML=`<b style="background:${G.T[0]}">الأحمر ${s[0]}</b><time></time><b style="background:${G.T[1]}">الأزرق ${s[1]}</b>`}
  else{const l=Object.keys(g.k).sort((a,b)=>g.k[b]-g.k[a]).slice(0,3);q('.tl').innerHTML=`<time></time>`+l.map(i=>`<b style="background:${G.col(+i)}"><bdi>${+i===me?'أنا':esc(G.who(+i)?.name||'')}</bdi> ${g.k[i]}</b>`).join('')}}
 function shoot(n){if(dead||S.g.stage!=='play'||n<nextShot)return;if(reload)return;if(!ammo){doReload();return}ammo--;nextShot=n+175;const mv=Math.hypot(vel[0],vel[1])>.5?.016:0,sp=(.009+mv+rec*.05)*(crouch?.5:1)*(zoom?.3:1),A=Math.random()*6.283,r=Math.random()*sp,d=FX.dir(me_.a+Math.cos(A)*r,me_.p+Math.sin(A)*r),o=[me_.x,eyeH,me_.z];
  let t=Math.min(FX.wall(o,d),60),v=null,h=0;for(const i in R){const k=R[i];if(k.up_||!G.foe(me,+i))continue;const c=FX.hit(o,d,k,coarse?1.35:1.06);if(c&&c.t<t){t=c.t;v=+i;h=c.head?1:0}}
  const b=o.map((k,i)=>k+d[i]*t);send({t:'sh',b:b.map(k=>Math.round(k*100)),v,h});const mz=flash.getWorldPosition(new T.Vector3());tracer(mz,new T.Vector3(...b),v!==null);flash.material.rotation=Math.random()*6;flash.visible=true;flashL.position.copy(mz);flashL.intensity=9;setTimeout(()=>{flash.visible=false;flashL.intensity=0},45);puff(mz,'#cfcac0',.09,.4);kick=1;rec=Math.min(1,rec+.22);me_.p=Math.min(1.4,me_.p+.007*(zoom?.5:1));bang(.85,0);if(!ammo)doReload();hud()}
 function doReload(){if(reload||ammo===MAG||dead)return;reload=performance.now()+1500;beep([300,420],.07,'square');hud()}
 const unzoom=()=>{zoom=false;q('.aim').classList.remove('sel');root.classList.remove('zoom')},setZoom=v=>{zoom=v;q('.aim').classList.toggle('sel',v);root.classList.toggle('zoom',v)},duck=v=>{crouch=v;q('.duck').classList.toggle('sel',v)};
 let vel=[0,0],kick=0,ads=0,sway=[0,0],stepT=0;
 /* صوت الطلقة: ضربة واطية وفرقعة، والبعيد مكتوم */
 const bang=(v,d)=>{if(!ac||ac.state!=='running')return;noise(v*1.25,d>14?1100:5200-d*200,.09);noise(v*.7,d>14?500:900,.34);const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);g.gain.setValueAtTime(.45*v,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.17)};
 function frame(ts){if(!run)return;requestAnimationFrame(frame);if(!cv.isConnected)return stop();const dt=Math.min(.05,(ts-last)/1000||0);last=ts;const n=performance.now();
  if(ts>3000){slow=slow*.97+(dt>.03?1:0)*.03;if(slow>.6){slow=0;if(lvl===0){lvl=1;ren.shadowMap.autoUpdate=false;for(const i in R)R[i].g.traverse(o=>o.castShadow=false);mine.root.traverse(o=>o.castShadow=false);ren.shadowMap.needsUpdate=true}else if(q_>.8){q_-=.25;size()}}}
  let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y,s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;const l=Math.hypot(f,s);if(l>1){f/=l;s/=l}const sp=(crouch?2.1:4.7)*(zoom?.6:1),go=!dead&&S?.g?.stage==='play'?1:0;
  vel[0]+=((-Math.sin(me_.a)*f+Math.cos(me_.a)*s)*sp*go-vel[0])*Math.min(1,dt*12);vel[1]+=((-Math.cos(me_.a)*f-Math.sin(me_.a)*s)*sp*go-vel[1])*Math.min(1,dt*12);
  if(!dead){me_.x+=vel[0]*dt;me_.z+=vel[1]*dt;FX.push(me_)}me_.c=crouch?1:0;eyeH+=(FX.eye(crouch)-eyeH)*Math.min(1,dt*12);bob+=Math.hypot(...vel)*dt*2.3;rec=Math.max(0,rec-dt*2.4);
  if(reload&&n>reload){reload=0;ammo=MAG;hud()}if(firing)shoot(n);
  const spd=Math.hypot(...vel),fw=-Math.sin(me_.a)*vel[0]-Math.cos(me_.a)*vel[1],sd=Math.cos(me_.a)*vel[0]-Math.sin(me_.a)*vel[1];ads+=((zoom&&!reload?1:0)-ads)*Math.min(1,dt*13);kick=Math.max(0,kick-dt*9);
  if(spd>1.2&&!dead){stepT+=spd*dt;if(stepT>1.9){stepT=0;noise(crouch?.05:.13,420,.09)}}
  cam.position.set(me_.x,dead&&back?Math.max(.3,cam.position.y-dt*3):eyeH+Math.sin(bob)*.022*(1-ads*.8),me_.z);cam.rotation.set(me_.p+kick*.006,me_.a,dead&&back?.5:Math.cos(bob/2)*.0035);const fv=(zoom?40:cam.aspect<.8?76:62);cam.fov+=(fv-cam.fov)*Math.min(1,dt*12);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  {const y=((me_.a-(tmp.a??me_.a)+9.42478)%6.28319)-Math.PI,z=me_.p-(tmp.p??me_.p);tmp.a=me_.a;tmp.p=me_.p;sway[0]+=(Math.max(-.05,Math.min(.05,y*.5))-sway[0])*Math.min(1,dt*9);sway[1]+=(Math.max(-.04,Math.min(.04,-z*.5))-sway[1])*Math.min(1,dt*9);
   const h=1-ads,port=cam.aspect<.8,rl=reload?Math.sin(Math.min(1,(1500-(reload-n))/1500)*Math.PI):0,x=(port?.075:.115)*h+Math.cos(bob/2)*.006*h,yy=-.135*h-.098*ads+Math.sin(bob)*.005*h-rl*.07,zz=(-.33*h-.235*ads)+kick*.028;
   tmp.e.set(sway[1]+kick*.02*h-rl*.35+(spd>3.6&&!firing?-.05*h:0),sway[0]+.02*h+(spd>3.6&&!firing?.1*h:0),-rl*.5-sway[0]*.6);tmp.m.compose(tmp.v.set(x,yy,zz),tmp.q.setFromEuler(tmp.e),tmp.s).premultiply(cam.matrixWorld);
   mine.root.visible=!dead;if(!dead){const bk=.13+crouch*.1;mine.root.position.set(me_.x+Math.sin(me_.a)*bk,0,me_.z+Math.cos(me_.a)*bk);mine.root.rotation.y=me_.a;mine.pose(dt,fw,sd,crouch,me_.p,tmp.m)}}
  for(const i in R){const r=R[i],b=r.buf,t=n-130;if(b.length){while(b.length>2&&b[1].t<=t)b.shift();const u=b[0],w=b[1]||u,k=w===u?1:Math.max(0,Math.min(1,(t-u.t)/(w.t-u.t||1)));const ox=r.x,oz=r.z;r.x=u.x+(w.x-u.x)*k;r.z=u.z+(w.z-u.z)*k;let da=((w.a-u.a+Math.PI)%6.28319+6.28319)%6.28319-Math.PI;r.a=u.a+da*k;r.p=u.p+(w.p-u.p)*k;if(dt>0&&!r.up_){const vx=(r.x-ox)/dt,vz=(r.z-oz)/dt,c=Math.min(1,dt*8),q=Math.hypot(vx,vz)>9?0:1;r.vf+=((-Math.sin(r.a)*vx-Math.cos(r.a)*vz)*q-r.vf)*c;r.vs+=((Math.cos(r.a)*vx-Math.sin(r.a)*vz)*q-r.vs)*c;const v=Math.hypot(r.vf,r.vs);r.st+=v*dt;if(v>2.4&&r.st>1.9){r.st=0;const D=Math.hypot(r.x-me_.x,r.z-me_.z);if(D<13)noise(.2*(1-D/13),380,.09)}}}
   if(r.up_&&!r.dead)r.dead=n;if(!r.up_&&r.dead&&n-r.dead>600)r.dead=0;const D=r.dead?(n-r.dead)/1000:0;r.g.visible=b.length>0&&D<3.2;if(!r.g.visible)continue;if(r.safe)r.g.visible=Math.floor(n/140)%3>0;
   const f=Math.min(1,D/.55),e=f*f*(3-2*f);r.g.position.set(r.x,e*.14,r.z);r.g.rotation.set(0,r.a,0);r.s.pose(D?dt*.2:dt,D?0:r.vf,D?0:r.vs,r.c||(D>0&&D<.35),D?0:r.p);if(D){r.g.rotation.order='YXZ';r.g.rotation.set(e*1.5,r.a,e*.28*(r.side||1))}r.tag.visible=!D;{const D2=Math.hypot(r.x-me_.x,r.z-me_.z),k=Math.max(.52,Math.min(1.1,D2*.1));r.tag.scale.set(k,k*.219,1)}r.tag.position.y=FX.headY(r.c)+.38;if(r.fl>0){r.fl-=dt;for(const m of r.s.mats)m.emissive.setRGB(r.fl*2.2,r.fl*.5,r.fl*.3)}else if(r.fl!==null){for(const m of r.s.mats)m.emissive.setRGB(0,0,0);r.fl=null}}
  for(let i=fx.length-1;i>=0;i--){const x=fx[i];x.t-=dt;const k=Math.max(0,x.t/x.T);if(x.k==='s'){x.v.multiplyScalar(1-dt*2.2);x.m.position.addScaledVector(x.v,dt);x.m.scale.setScalar(x.sz*(1+(1-k)*2.6));x.m.material.opacity=.6*k}else x.m.material.opacity=.55*k;if(x.t<=0){kill(x);fx.splice(i,1)}}
  if(n-lp>70&&!dead){lp=n;send({t:'po',x:Math.round(me_.x*100),z:Math.round(me_.z*100),a:Math.round(me_.a*100),p:Math.round(me_.p*100),c:me_.c})}
  ren.render(scene,cam)}
 const slowT=setInterval(()=>{if(!ready||!S||S.phase!=='shoot')return;faces();const left=Math.max(0,Math.ceil((deadline-Date.now())/1000)),t=q('time'),c=q('.cover');if(t)t.textContent=S.g.stage==='play'?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'';
  const k=S.g.stage==='count'?`<p class="cnt">${left||1}</p><p>${coarse?'الشمال للحركة، واليمين للنشان':'W A S D للحركة، والماوس للنشان، و C تستخبى'}</p>`:dead&&back?`<p>هترجع بعد ${Math.max(1,Math.ceil((back-performance.now())/1000))}</p>`:!coarse&&document.pointerLockElement!==cv?'<p>دوس هنا عشان تلعب</p><p>W A S D حركة، الماوس نشان وضرب، يمين الماوس تقريب، C استخبى، R تعمير</p>':'';if(c._h!==k){c._h=k;c.innerHTML=k;c.classList.toggle('none',!k)}},200);
 function size(){const w=root.clientWidth,h=root.clientHeight;if(!w||!h||!ren)return;ren.setPixelRatio(Math.min(devicePixelRatio||1,q_));ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
 const ro=new ResizeObserver(size);ro.observe(root);
 /* التحكم */
 const on=(t,e,f,o)=>{t.addEventListener(e,f,o);offs.push(()=>t.removeEventListener(e,f,o))},offs=[];
 const aimBy=(dx,dy,k)=>{const z=zoom?.45:1;let fr=1;if(coarse){const d=FX.dir(me_.a,me_.p),o=[me_.x,eyeH,me_.z];for(const i in R)if(!R[i].up_&&G.foe(me,+i)&&FX.hit(o,d,R[i],2.2))fr=.55}me_.a-=dx*k*z*fr;me_.p=Math.max(-1.3,Math.min(1.3,me_.p-dy*k*z*fr))};
 on(document,'keydown',e=>{if(!S||S.phase!=='shoot'||document.querySelector('dialog[open]')||/INPUT/.test(document.activeElement?.tagName))return;keys[e.code]=true;if(['KeyC','ControlLeft','ShiftLeft','Space'].includes(e.code)&&!e.repeat)duck(!crouch);if(e.code==='KeyR')doReload();if(/^(Space|Arrow)/.test(e.code))e.preventDefault()});on(document,'keyup',e=>{keys[e.code]=false});on(window,'blur',()=>{for(const k in keys)keys[k]=false;firing=false});
 on(root,'contextmenu',e=>e.preventDefault());
 if(!coarse){on(root,'mousedown',e=>{audio();if(document.pointerLockElement!==cv){try{cv.requestPointerLock()?.catch?.(()=>{})}catch{}return}if(e.button===0)firing=true;if(e.button===2)setZoom(true)});on(document,'mouseup',e=>{if(e.button===0)firing=false;if(e.button===2)setZoom(false)});on(document,'mousemove',e=>{if(document.pointerLockElement===cv&&Math.abs(e.movementX)<400)aimBy(e.movementX,e.movementY,.0023)})}
 else{const J=q('.joy'),K=J.firstChild;on(root,'pointerdown',e=>{audio();const b=e.target.closest('.tb');if(b?.classList.contains('duck'))return duck(!crouch);if(b?.classList.contains('aim'))return setZoom(!zoom);if(b?.classList.contains('rel'))return doReload();const r=root.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;try{root.setPointerCapture(e.pointerId)}catch{}
   if(!b&&x<r.width*.45&&joy.id===null){Object.assign(joy,{id:e.pointerId,ox:x,oy:y});J.style.left=x+'px';J.style.top=y+'px';J.classList.add('on');return}look[e.pointerId]={x:e.clientX,y:e.clientY,f:!!b};if(b){firing=true;b.classList.add('sel')}});
  on(root,'pointermove',e=>{if(e.pointerId===joy.id){const r=root.getBoundingClientRect();let x=(e.clientX-r.left-joy.ox)/46,y=(e.clientY-r.top-joy.oy)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=Math.abs(x)<.12?0:x;joy.y=Math.abs(y)<.12?0:y;K.style.transform=`translate(${x*34}px,${y*34}px)`;return}const k=look[e.pointerId];if(k){aimBy(e.clientX-k.x,e.clientY-k.y,.0062);k.x=e.clientX;k.y=e.clientY}});
  const up=e=>{if(e.pointerId===joy.id){Object.assign(joy,{id:null,x:0,y:0});J.classList.remove('on');J.style.left=J.style.top='';K.style.transform=''}const k=look[e.pointerId];if(k){delete look[e.pointerId];if(k.f){firing=false;q('.fire').classList.remove('sel')}}};on(root,'pointerup',up);on(root,'pointercancel',up)}
 function stop(){if(!run)return;run=false;clearInterval(slowT);ro.disconnect();offs.forEach(f=>f());if(document.pointerLockElement===cv)document.exitPointerLock();for(const i in R)drop(R[i]);mine?.dispose();env?.dispose();sun?.shadow?.map?.dispose();ren?.dispose();ren?.forceContextLoss?.()}
 loadThree().then(()=>ART.load()).then(()=>{if(!run)return;T=THREE;ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=.92;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;world();ready=true;hud();size();state();requestAnimationFrame(frame)}).catch(e=>{console.error('shoot',e?.message||e,e?.stack);q('.cover').innerHTML='<p>الجهاز أو المتصفح ده مش قادر يشغّل الـ 3D. تقدر تتفرج على باقي اللاعبين.</p>'});
 return{net,state:()=>ready&&state(),stop,_:{me_,R,get mine(){return mine},get cam(){return cam},get ren(){return ren},get s(){return{hp,dead,ammo,q_,ready}},shoot:()=>shoot(performance.now()),duck}}}
