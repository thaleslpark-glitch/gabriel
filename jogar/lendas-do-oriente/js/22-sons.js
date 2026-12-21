// v9.8d — música ambiente e sons de jogo sintetizados internamente em canais separados.
// Personagens, criaturas, água, habilidades e interface ficam no canal ambiente/efeitos.
(function(){
 'use strict';
 const E=window.E=window.E||{};
 let ac=null,master=null,musicBus=null,noiseBuf=null,musicTimer=null,musicBar=0;
 const previewMute=new URLSearchParams(location.search).has('mute');
 let vol=previewMute?0:+(localStorage.getItem('lendas_sfx_vol')??.55);
 let musicVol=previewMute?0:+(localStorage.getItem('lendas_music_vol')??.32);
 const last={};
 function init(){
  if(ac)return true;
  try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return false;}
  master=ac.createGain();master.gain.value=vol;musicBus=ac.createGain();musicBus.gain.value=musicVol;
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;
  master.connect(comp);musicBus.connect(comp);comp.connect(ac.destination);
  noiseBuf=ac.createBuffer(1,ac.sampleRate*1.5,ac.sampleRate);
  const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  return true;
 }
 // v9.9: MÚSICA POR AMBIENTE — cada região tem escala, timbre e andamento próprios; áreas de ação usam K+B (kick + bass)
 const STY={
  cidade:{roots:[146.83,130.81,174.61,164.81],sc:[0,2,4,7,9],pad:'triangle',lead:'sine',kb:0,bright:2800},
  floresta:{roots:[110,98,130.81,123.47],sc:[0,3,5,7,10],pad:'triangle',lead:'sine',kb:0,bright:1800},
  pantano:{roots:[73.42,77.78,69.3,73.42],sc:[0,1,5,6,10],pad:'sawtooth',lead:'triangle',kb:0,bright:700,drone:1},
  gelo:{roots:[220,196,246.94,233.08],sc:[0,2,7,9,14],pad:'sine',lead:'sine',kb:0,bright:5200,bells:1},
  deserto:{roots:[146.83,138.59,146.83,155.56],sc:[0,1,4,5,7,8],pad:'triangle',lead:'square',kb:.5,bright:2200},
  horda:{roots:[82.41,73.42,87.31,77.78],sc:[0,3,5,6,7,10],pad:'sawtooth',lead:'square',kb:1,bright:1400},
  abismo:{roots:[55,58.27,51.91,55],sc:[0,1,3,6,8],pad:'sawtooth',lead:'triangle',kb:.7,bright:600,drone:1},
  masmorra:{roots:[65.41,61.74,69.3,65.41],sc:[0,1,3,5,7,8],pad:'sawtooth',lead:'square',kb:1,bright:900},
  magica:{roots:[123.47,116.54,130.81,110],sc:[0,2,3,7,10,14],pad:'triangle',lead:'sine',kb:0,bright:3600,bells:1}};
 function styleNow(){try{const D=E.dbg,S=D&&D.S;if(!S)return STY.cidade;if(S.dungeon)return STY.masmorra;const r=S.region||'';
  if(E.MAGIC_TREES&&E.MAGIC_TREES.some(g=>Math.hypot(g.position.x-S.pos.x,g.position.z-S.pos.z)<25))return STY.magica;
  if(/jade|cidade|campos/.test(r))return STY.cidade;if(/bosque|floresta|garca|celeste/.test(r))return STY.floresta;if(/pantano|charco/.test(r))return STY.pantano;
  if(/gelad|tundra|norte|picos|lua/.test(r))return STY.gelo;if(/deserto|brasas|cobre|ocas/.test(r))return STY.deserto;if(/horda|corvo|minotauro/.test(r))return STY.horda;if(/abismo|ruinas|mosteiro/.test(r))return STY.abismo;}catch(e){}return STY.cidade;}
 function kick(t,v){osc('sine',150,t,.28,v,{to:42,dest:musicBus,a:.002});}
 // v9.9b: GÊNEROS PRINCIPAIS DA TRILHA — PSYTRANCE (gênero nº 1: exploração e combate) e ELECTRO HOUSE (nº 2: cidade e praça)
 // Psytrance: 150 bpm, bumbo em todo tempo, baixo "rolante" em 3 semicolcheias depois de cada bumbo, lead ácido com filtro varrendo.
 // Electro house: 120 bpm, bumbo 4/4, chimbal aberto no contratempo, baixo serrilhado sincopado e acordes em stab.
 const hat=(t,v,open)=>{if(!noiseBuf)return;const s=ac.createBufferSource();s.buffer=noiseBuf;const f=ac.createBiquadFilter();f.type='highpass';f.frequency.value=open?7000:9000;const g=ac.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+(open?.22:.05));s.connect(f);f.connect(g);g.connect(musicBus);s.start(t);s.stop(t+.3);};
 const psyKick=(t,v)=>{osc('sine',210,t,.14,v*1.15,{to:50,dest:musicBus,a:.0004});osc('square',3600,t,.005,v*.32,{dest:musicBus,filter:'highpass',ff:2400});
  // "spacey": cauda curta do clique num eco estéreo-like (delay) — o corpo continua seco e socado
  const d=ac.createDelay(1);d.delayTime.value=.09;const fb=ac.createGain();fb.gain.value=.28;const w=ac.createGain();w.gain.value=.22;d.connect(fb);fb.connect(d);d.connect(w);w.connect(musicBus);osc('triangle',1800,t,.02,v*.25,{dest:d,filter:'bandpass',ff:2200,q:3});setTimeout(()=>{try{d.disconnect();w.disconnect();}catch(e){}},2500);};/* psy: bumbo curto e seco (clique + corpo rápido), sem cauda — deixa espaço pro baixo */
 const ehKick=(t,v)=>{osc('sine',150,t,.26,v*1.1,{to:42,dest:musicBus,a:.001});osc('square',2400,t,.004,v*.35,{dest:musicBus,filter:'highpass',ff:1800});};/* electro: bumbo sólido e SECO (sem cauda longa) */
 const clap=(t,v)=>{if(!noiseBuf)return;for(let i=0;i<3;i++){const s0=ac.createBufferSource();s0.buffer=noiseBuf;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=1500;f.Q.value=1.2;const g=ac.createGain(),tt=t+i*.011;g.gain.setValueAtTime(0,tt);g.gain.linearRampToValueAtTime(v*(i===2?1:.6),tt+.002);g.gain.exponentialRampToValueAtTime(.0001,tt+(i===2?.14:.03));s0.connect(f);f.connect(g);g.connect(musicBus);s0.start(tt);s0.stop(tt+.2);}
  osc('triangle',190,t,.06,v*.5,{to:150,dest:musicBus});};/* clap/caixa seca no 2 e no 4 */
 // BAIXO "MOTOSSERRA": supersaw de 5 vozes desafinadas, 2 oitavas abaixo, distorção (waveshaper) e filtro que abre e fecha — timbre de serra bem crispy
 const curve=(()=>{const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(x*6)*.9+.1*Math.sign(x);}return c;})();
 function sawBass(f,t,dur,v,open){const ws=ac.createWaveShaper();ws.curve=curve;ws.oversample='2x';const lp=ac.createBiquadFilter();lp.type='lowpass';lp.Q.value=4;lp.frequency.setValueAtTime(open*.35,t);lp.frequency.exponentialRampToValueAtTime(open,t+dur*.25);lp.frequency.exponentialRampToValueAtTime(open*.3,t+dur);
  const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=32;const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.setValueAtTime(v,t+dur*.85);g.gain.linearRampToValueAtTime(0,t+dur);
  const pre=ac.createGain();pre.gain.value=.35;pre.connect(ws);ws.connect(lp);lp.connect(hp);hp.connect(g);g.connect(musicBus);
  [-14,-7,0,7,14].forEach((ct,i)=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=ct+(i===2?0:Math.random()*3);o.connect(pre);o.start(t);o.stop(t+dur+.02);});
  const sub=ac.createOscillator();sub.type='sine';sub.frequency.value=f/2;const sg=ac.createGain();sg.gain.setValueAtTime(v*.8,t);sg.gain.linearRampToValueAtTime(0,t+dur);sub.connect(sg);sg.connect(musicBus);sub.start(t);sub.stop(t+dur+.02);}/* electro house: bumbo cheio com cauda longa e grave */
 function psyBar(Y,root,t){const B=60/145,mode=[0,1,3,5,7,8,10];let ph=musicBar%4;
  for(let b=0;b<16;b++){const tb=t+b*B;psyKick(tb,.22);const pat=(musicBar%2===0)?[0,0,1,1]:[0,1,1,1];/* K+0+B+B  ou  K+B+B+B (rolante, picado) */for(let k=1;k<4;k++){if(!pat[k])continue;osc('sawtooth',root/2*(b%8===7&&k===3?1.5:1),tb+k*B/4,B/4*.42,.075,{dest:musicBus,filter:'lowpass',ff:420+380*Math.abs(Math.sin((b+k)/2.5)),a:.002});osc('square',root/2,tb+k*B/4,B/4*.3,.02,{dest:musicBus,filter:'lowpass',ff:300,a:.001});}
   if(b%2===1)hat(tb+B/2,.05,true);hat(tb+B/4,.02);hat(tb+B*.75,.02);
   // lead ácido em semicolcheias nas últimas 2 frases
   if(ph>=2&&b>=4){for(let k=0;k<4;k+=2){const st=mode[(b*3+k)%mode.length]+12*((b+k)%3===0?1:0);osc('sawtooth',root*2*Math.pow(2,st/12),tb+k*B/4,B/4*.8,.016,{dest:musicBus,filter:'bandpass',ff:900+1400*(.5+.5*Math.sin(t+b/2)),q:6,a:.003});}}}
  if(ph===0)osc('sine',root*4,t,8,.012,{dest:musicBus,filter:'lowpass',ff:3000,a:2});}
 function ehBar(Y,root,t){const B=60/126,ch=[[0,4,7],[5,9,12],[3,7,10],[-2,2,7]][musicBar%4];
  for(let b=0;b<16;b++){const tb=t+b*B;ehKick(tb,.24);hat(tb+B/2,.05,true);if(b%2===1)clap(tb,.16);
   sawBass(root/2*Math.pow(2,ch[0]/12),tb+B*.5,B*.44,.05,b%4===3?2600:1500);/* K+0+B+0 com baixo motosserra 2 oitavas abaixo */
   if(b%2===0)ch.forEach(st=>osc('sawtooth',root*2*Math.pow(2,st/12),tb+B*.75,.14,.012,{dest:musicBus,filter:'lowpass',ff:2600,a:.004}));}}
 E.MUSIC_GENRE=localStorage.getItem('lendas_genre')||'auto';
 // v9.9b: cada compasso toca num "barramento" próprio; ao mudar de gênero, o anterior some em 0,6 s (nunca dois gêneros juntos)
 let barBuses=[],curGenre='';
 function genreNow(){const Y0=styleNow();return E.MUSIC_GENRE==='auto'?(Y0===STY.cidade?'eh':(Y0===STY.magica||Y0===STY.gelo)?'amb':'psy'):E.MUSIC_GENRE;}
 function ambientBar(T0){if(!ac||!musicBus||musicVol<=.001)return;const Y0=styleNow();E._T0=T0;
  {const g0=genreNow();const real=musicBus,bg=ac.createGain();bg.gain.value=1;bg.connect(real);const tn=ac.currentTime;
   barBuses=barBuses.filter(b=>{if(b.t<tn-9){try{b.g.disconnect();}catch(e){}return false;}return true;});
   if(g0!==curGenre){const tc=T0||tn;barBuses.forEach(b=>{b.g.gain.setValueAtTime(1,tc-.05);b.g.gain.linearRampToValueAtTime(0,tc+.02);});curGenre=g0;}
   barBuses.push({g:bg,t:tn});musicBus=bg;try{ambientBar2(Y0);}finally{musicBus=real;}return;}}
 function ambientBar2(Y0){
  const g=E.MUSIC_GENRE==='auto'?(Y0===STY.cidade?'eh':(Y0===STY.magica||Y0===STY.gelo)?'amb':'psy'):E.MUSIC_GENRE;
  if(g==='psy'||g==='eh'){const root=[73.42,77.78,65.41,73.42][musicBar%4],t=E._T0||now()+.04;musicBar++;(g==='psy'?psyBar:ehBar)(Y0,root,t);return;}
  ambientOld();}
 E.setGenre=g=>{E.MUSIC_GENRE=g;try{localStorage.setItem('lendas_genre',g);}catch(e){}};
 function ambientOld(){if(!ac||!musicBus||musicVol<=.001)return;const Y=styleNow(),root=Y.roots[musicBar++%Y.roots.length],t=now()+.04,iv=s=>root*Math.pow(2,s/12);
  // pad (acorde da escala)
  [0,2,4].forEach((k,i)=>osc(Y.pad,iv(Y.sc[k%Y.sc.length]),t,7.35,i?.012:.016,{dest:musicBus,filter:'lowpass',ff:Y.bright*.4,a:.6}));
  if(Y.drone)osc('sawtooth',root/2,t,7.9,.02,{dest:musicBus,filter:'lowpass',ff:260,a:1.2});
  // melodia curta na escala da região
  const nn=Y.kb?6:4;for(let i=0;i<nn;i++){const st=Y.sc[(Math.random()*Y.sc.length)|0]+12*((Math.random()<.35)?1:0);osc(Y.lead,iv(st)*2,t+1+i*(Y.kb?.9:1.4),Y.kb?.35:1.1,Y.lead==='square'?.006:.012,{dest:musicBus,filter:'lowpass',ff:Y.bright,a:.05});}
  if(Y.bells)for(let i=0;i<3;i++)osc('sine',iv(Y.sc[i%Y.sc.length]+24),t+.6+i*2.3,2.2,.007,{dest:musicBus});
  // K+B: bumbo em semínimas e baixo em colcheias deslocadas (120 bpm) nas áreas de ação
  if(Y.kb>0){for(let b=0;b<16;b++){const tb=t+b*.5;kick(tb,.16*Y.kb);osc('sawtooth',root/2*(b%4===3?Math.pow(2,Y.sc[2]/12):1),tb+.25,.22,.05*Y.kb,{dest:musicBus,filter:'lowpass',ff:420,a:.01});}}
 }
 // v9.9b: SEQUENCIADOR DE LOOPS — cada loop = 4 compassos de 4 tempos (16 batidas). O próximo loop é agendado no relógio do áudio
 // exatamente no fim do anterior (sem setInterval à deriva = sem cortes e sem tocar duas vezes). Troca de gênero só na virada do loop.
 let nextLoopT=0;E.MUSIC_LOOPS=0;
 function loopLen(g){return g==='psy'?16*60/145:g==='eh'?16*60/126:8;}
 function startAmbient(){if(musicTimer||!ac)return;nextLoopT=ac.currentTime+.1;musicTimer=setInterval(()=>{if(!ac||musicVol<=.001)return;if(nextLoopT<ac.currentTime)nextLoopT=ac.currentTime+.05;
   if(nextLoopT-ac.currentTime<1.2){const g=genreNow();ambientBar(nextLoopT);nextLoopT+=loopLen(g);E.MUSIC_LOOPS++;}},200);}
 ['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{init();if(ac&&ac.state==='suspended')ac.resume();startAmbient();},{capture:true}));

 const now=()=>ac.currentTime;
 function env(g,t,a,peak,dec,sus=0){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(Math.max(sus,0.0001),t+a+dec);}
 function osc(type,f,t,dur,peak,opt={}){
  const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
  if(opt.to)o.frequency.exponentialRampToValueAtTime(opt.to,t+(opt.glide||dur));
  if(opt.det)o.detune.value=opt.det;
  env(g,t,opt.a||.005,peak,dur);o.connect(g);
  let out=g;if(opt.filter){const fl=ac.createBiquadFilter();fl.type=opt.filter;fl.frequency.value=opt.ff||1200;fl.Q.value=opt.q||1;g.connect(fl);out=fl;}
  out.connect(opt.dest||master);o.start(t);o.stop(t+dur+.05);return o;
 }
 function noise(t,dur,peak,ftype,ff,q=1,opt={}){
  const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();
  s.buffer=noiseBuf;s.playbackRate.value=opt.rate||1;f.type=ftype;f.frequency.setValueAtTime(ff,t);
  if(opt.to)f.frequency.exponentialRampToValueAtTime(opt.to,t+dur);f.Q.value=q;
  env(g,t,opt.a||.003,peak,dur);s.connect(f);f.connect(g);g.connect(opt.dest||master);
  s.start(t,Math.random()*.5);s.stop(t+dur+.05);
 }
 // eco curto para magias e portais
 function verb(t,wet=.25){const d=ac.createDelay(1);d.delayTime.value=.13;const fb=ac.createGain();fb.gain.value=.38;const w=ac.createGain();w.gain.value=wet;d.connect(fb);fb.connect(d);d.connect(w);w.connect(master);return d;}

 const R=(a,b)=>a+Math.random()*(b-a);
 const SFX={
  // golpe de lâmina: chiado metálico + baque
  espada(t,p){noise(t,.09,.5,'bandpass',R(2600,3400)*p,3,{to:900});osc('triangle',R(150,180)*p,t,.12,.35,{to:70});osc('square',R(1900,2300)*p,t+.01,.06,.05,{filter:'highpass',ff:1500});},
  machado(t,p){noise(t,.14,.6,'lowpass',1200*p,1,{to:300});osc('sine',90*p,t,.2,.5,{to:45});},
  garras(t,p){for(let i=0;i<3;i++)noise(t+i*.035,.05,.35,'highpass',R(2500,4000)*p,1);},
  arco(t,p){osc('triangle',R(380,420)*p,t,.12,.3,{to:180});noise(t+.02,.18,.25,'bandpass',1800*p,2,{to:700});},
  cajado(t,p){const v=verb(t,.3);osc('sine',R(620,700)*p,t,.25,.25,{to:1100,dest:v});osc('sine',R(620,700)*p,t,.25,.25,{to:1100});noise(t,.2,.12,'bandpass',3000,6);},
  acerto(t,p){noise(t,.07,.55,'lowpass',900*p,1);osc('sine',120*p,t,.09,.45,{to:60});},
  critico(t,p){SFX.acerto(t,p);osc('square',880*p,t,.08,.12,{to:1320,filter:'lowpass',ff:3000});noise(t+.02,.15,.3,'highpass',3500,1);},
  morte(t,p){osc('sawtooth',220*p,t,.45,.22,{to:55,filter:'lowpass',ff:900});noise(t,.35,.25,'lowpass',600,1,{to:120});},
  dor(t,p){osc('square',R(170,200)*p,t,.12,.18,{to:110,filter:'lowpass',ff:900});noise(t,.08,.3,'lowpass',700,1);},
  esquiva(t,p){noise(t,.16,.25,'bandpass',900,1.5,{to:3200});},
  magia(t,p){const v=verb(t,.35);[0,4,7,12].forEach((s,i)=>osc('sine',440*p*Math.pow(2,s/12),t+i*.04,.35,.14,{dest:v}));noise(t,.4,.12,'bandpass',2500,4,{to:6000,dest:v});},
  fogo(t,p){noise(t,.5,.45,'lowpass',2200,1,{to:400});osc('sawtooth',110*p,t,.4,.12,{to:55,filter:'lowpass',ff:600});},
  gelo(t,p){const v=verb(t,.4);for(let i=0;i<5;i++)osc('sine',R(1800,3200)*p,t+i*.03,.18,.08,{dest:v});noise(t,.25,.15,'highpass',5000,1);},
  raio(t,p){for(let i=0;i<4;i++)noise(t+i*.05,.07,.5,'bandpass',R(1500,4500),2);osc('sawtooth',60,t,.3,.2,{filter:'lowpass',ff:400});},
  cura(t,p){const v=verb(t,.45);[0,7,12,16,19].forEach((s,i)=>osc('triangle',523*p*Math.pow(2,s/12),t+i*.06,.45,.1,{dest:v}));},
  buff(t,p){const v=verb(t,.4);osc('sine',330*p,t,.5,.16,{to:660,dest:v});osc('sine',495*p,t+.05,.5,.1,{to:990,dest:v});},
  invocar(t,p){osc('sawtooth',70*p,t,.7,.18,{to:140,filter:'lowpass',ff:500});noise(t,.6,.2,'lowpass',400,1,{to:1500});},
  rugido(t,p){osc('sawtooth',95*p,t,.6,.3,{to:60,filter:'lowpass',ff:700,a:.04});noise(t,.55,.35,'bandpass',500,1.2,{to:260,a:.04});},
  voz_guerreiro(t,p){osc('sawtooth',145*p,t,.3,.13,{to:105*p,filter:'bandpass',ff:620,q:2,a:.025});noise(t+.015,.22,.12,'bandpass',820*p,2,{to:430,a:.02});},
  voz_mago(t,p){osc('triangle',330*p,t,.34,.105,{to:510*p,filter:'bandpass',ff:1450,q:1.2,a:.04});osc('sine',660*p,t+.02,.28,.035,{to:880*p,filter:'highpass',ff:900,a:.04});},
  voz_invocador(t,p){osc('sawtooth',108*p,t,.38,.08,{to:76*p,filter:'lowpass',ff:460,a:.04});noise(t,.24,.08,'bandpass',360*p,2,{to:220,a:.025});},
  voz_arqueiro(t,p){osc('triangle',220*p,t,.24,.10,{to:310*p,filter:'bandpass',ff:1100,q:1.4,a:.025});noise(t+.025,.13,.055,'highpass',1550*p,1,{to:3000,a:.015});},
  pocao(t,p){for(let i=0;i<4;i++)osc('sine',R(500,900)*p,t+i*.06,.07,.15,{to:R(900,1400)});},
  ouro(t,p){osc('square',1568*p,t,.08,.08,{filter:'lowpass',ff:5000});osc('square',2093*p,t+.07,.14,.08,{filter:'lowpass',ff:5000});},
  item(t,p){osc('triangle',660*p,t,.1,.18);osc('triangle',990*p,t+.06,.16,.15);},
  nivel(t,p){const v=verb(t,.5);[0,4,7,12,16,19,24].forEach((s,i)=>osc('triangle',392*Math.pow(2,s/12),t+i*.07,.6,.13,{dest:v}));noise(t+.4,.8,.08,'highpass',6000,1);},
  refino(t,p){osc('square',1200,t,.05,.15,{filter:'bandpass',ff:2500,q:4});osc('sine',1800,t+.08,.35,.12);SFX.cura(t+.12,1.5);},
  // martelo na bigorna: pancada seca e o metal cantando depois
  martelo(t,p){const v=verb(t,.35);noise(t,.04,.5,'bandpass',2600*p,1.4);osc('sine',150*p,t,.09,.32,{to:70});[1,2.32,3.85,5.6].forEach((m,i)=>osc('sine',1180*m*p,t,.55-i*.1,.11/(i+1),{dest:v}));},
  falha(t,p){osc('square',300,t,.15,.15,{to:140,filter:'lowpass',ff:900});osc('square',200,t+.15,.25,.15,{to:90,filter:'lowpass',ff:700});},
  // clique de pedra para menus no estilo de pedra
  pedra(t,p){noise(t,.05,.35,'bandpass',R(700,900)*p,2.5);osc('sine',180*p,t,.05,.18,{to:120});},
  abrir(t,p){noise(t,.12,.22,'lowpass',500,1,{to:1600});osc('sine',140,t,.12,.14,{to:220});},
  portal(t,p){const v=verb(t,.6);osc('sine',220,t,1.1,.18,{to:880,dest:v,a:.1});osc('sine',330,t+.1,1,.12,{to:1320,dest:v,a:.1});noise(t,1,.12,'bandpass',800,3,{to:4000,dest:v});},
  passo_pedra(t,p){noise(t,.04,.12*p,'bandpass',R(900,1400),3);},
  passo_grama(t,p){noise(t,.07,.07*p,'highpass',R(2500,4000),.7);},
  agua(t,p){for(let i=0;i<3;i++)osc('sine',R(300,700),t+i*.05,.08,.08*p,{to:R(900,1500)});noise(t,.25,.12*p,'lowpass',1500,1,{to:400});},
  sino(t,p){const v=verb(t,.5);[1,2.76,5.4].forEach((m,i)=>osc('sine',392*m*p,t,1.4-i*.3,.12/(i+1),{dest:v}));},
  // v9.9: QUEDA DO PÓ DE REFINAÇÃO — som próprio (inspirado no "momento" do drop de pó no WYD, sem copiar áudio):
  // estalo cristalino → cascata descendente de sininhos de vidro com eco → brilho grave que "floresce"
  po_drop(t,p){const v=verb(t,.55);osc('square',2637,t,.035,.07,{filter:'bandpass',ff:4200,q:6});
   [3136,2637,2349,1976,1568,2093,2637].forEach((f,i)=>{osc('sine',f*p,t+.03+i*.045,.5-i*.03,.085,{dest:v});osc('sine',f*2.01*p,t+.03+i*.045,.18,.025,{dest:v});});
   osc('triangle',196*p,t+.05,.9,.11,{to:392*p,filter:'lowpass',ff:1400,a:.06,dest:v});noise(t,.55,.06,'highpass',7000,1,{to:11000,dest:v});},
  po_pega(t,p){const v=verb(t,.4);[0,7,12,19].forEach((s,i)=>osc('sine',784*p*Math.pow(2,s/12),t+i*.035,.28,.07,{dest:v}));noise(t,.18,.05,'highpass',8000,1);},
  terra(t,p){osc('sine',55*p,t,.8,.5,{to:30,a:.02});noise(t,.8,.4,'lowpass',260,1,{to:80,a:.02});}
 };
 const GAP={passo_pedra:.2,passo_grama:.2,acerto:.04,dor:.18,espada:.05,garras:.05,arco:.05,cajado:.05,pedra:.03,ouro:.06,item:.08,voz_guerreiro:.35,voz_mago:.35,voz_invocador:.35,voz_arqueiro:.35};
 const SKILL_SFX=new Set(['espada','machado','garras','arco','cajado','magia','fogo','gelo','raio','cura','buff','invocar','rugido','critico','esquiva']);E.SKILL_SFX_ON=false;
 E.sfx=function(n,o){if(!E.SKILL_SFX_ON&&SKILL_SFX.has(n))return;
  if(!init()||vol<=0)return;const f=SFX[n];if(!f)return;
  const t0=performance.now()/1000;if(last[n]&&t0-last[n]<(GAP[n]||.025))return;last[n]=t0;
  try{f(now()+.005,(o&&o.pitch)||R(.95,1.05));}catch(e){}
 };
 E.sfxVol=function(v){if(v==null)return vol;vol=Math.max(0,Math.min(1,v));localStorage.setItem('lendas_sfx_vol',vol);if(master&&ac)master.gain.setTargetAtTime(vol,ac.currentTime,.035);};
 E.musicVol=function(v){if(v==null)return musicVol;musicVol=Math.max(0,Math.min(1,v));localStorage.setItem('lendas_music_vol',musicVol);if(musicBus&&ac)musicBus.gain.setTargetAtTime(musicVol,ac.currentTime,.06);window.dispatchEvent(new CustomEvent('lendas:musicvolume',{detail:musicVol}));return musicVol;};
 E.SFX_LIST=Object.keys(SFX);
 // som de pedra em qualquer botão da interface
 addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button,.slot,[data-add],.tab');if(b)E.sfx('pedra');},true);
})();
