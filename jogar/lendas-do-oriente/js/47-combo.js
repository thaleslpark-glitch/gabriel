/* 20/12/2026 · GOLPES COM CORPO E COMBO COM GOLPE FINAL.
   1) Cada habilidade mexe o corpo do jeito dela: gira passando pelos desenhos de cada ângulo, salta e desce com tudo, dá mortal, levita.
   2) Três ações seguidas enchem o combo; a próxima habilidade sai como GOLPE FINAL: onda maior, atordoa e empurra. Parar 2,2 s zera. */
(function(){
const E=window.E=window.E||{},A=E.ACRO={},TAU=Math.PI*2,lim=v=>v<0?0:v>1?1:v,s3=v=>{v=lim(v);return v*v*(3-2*v);};
// u vai de 0 a 1. sobe e os outros valores são em alturas do corpo; giro e rola em radianos
const MOV={
 giro:(u,o)=>{o.giro=TAU*o.n*(1-Math.pow(1-u,1.7));o.sobe=.07*Math.sin(u*Math.PI);},
 /* salto: estica ao subir, desfaz no ar e agacha ao tocar o chão, sem tranco na entrada nem na saída */
 salto:(u,o)=>{o.sobe=.50*4*u*(1-u);o.altu=u<.7?.05*Math.sin(lim(u/.3)*Math.PI/2):u<.85?.05*(1-(u-.7)/.15):-.08*Math.sin((u-.85)/.15*Math.PI);},
 saltogiro:(u,o)=>{o.giro=TAU*o.n*s3(u);o.sobe=.62*4*u*(1-u);},
 mortal:(u,o)=>{o.rola=-TAU*s3(u);o.sobe=.72*4*u*(1-u);},
 recuo:(u,o)=>{o.rola=TAU*s3(u);o.sobe=.66*4*u*(1-u);},
 pancada:(u,o)=>{if(u<.24)o.sobe=.62*Math.sin(u/.24*Math.PI/2);else if(u<.36)o.sobe=.62*(1-Math.pow((u-.24)/.12,2));else{const q=lim((u-.36)/.34);o.altu=-.16*(1-q);o.larg=.12*(1-q);}},
 levita:(u,o)=>{o.sobe=(.30+.02*Math.sin(u*14))*s3(u*4)*(1-s3((u-.80)/.20));},
 gira_levita:(u,o)=>{o.giro=TAU*o.n*s3(u*1.15);o.sobe=.26*s3(u*4)*(1-s3((u-.78)/.22));},
 investida:(u,o)=>{const k=Math.sin(lim(u)*Math.PI);o.larg=.14*k;o.altu=-.07*k;o.deita=.42*k;},
 decola:(u,o)=>{if(u<.5){const k=Math.sin(u/.5*Math.PI/2);o.altu=-.17*k;o.larg=.09*k;}else{const k=(u-.5)/.5;o.altu=-.17*(1-k)*(1-k)+.07*Math.sin(k*Math.PI);o.larg=.09*(1-k);}},
 /* pouso: segura o agachamento no impacto (~18% da duração) e volta com um leve recuo do tronco */
 pouso:(u,o)=>{if(u<.18){o.altu=-.24;o.larg=.17;o.deita=.12;}else{const q=s3((u-.18)/.62);o.altu=-.24*(1-q)+.04*Math.sin(q*Math.PI);o.larg=.17*(1-q);o.deita=.12*(1-q)-.08*Math.sin(q*Math.PI);}},
 /* gestos curtos de conjuração (20/12): arremesso, conjura, agacha, some, puxa */
 arremesso:(u,o)=>{if(u<.35){const k=Math.sin(u/.35*Math.PI/2);o.deita=-.16*k;o.altu=.03*k;}else{const q=lim((u-.35)/.2),k=1-s3((u-.55)/.45);o.deita=(-.16+.44*q)*k;o.larg=.06*q*k;o.altu=-.04*q*k;}},
 conjura:(u,o)=>{o.sobe=.12*Math.sin(lim(u/.55)*Math.PI);const k=Math.sin(lim((u-.35)/.65)*Math.PI);o.deita=.22*k;o.altu=.05*Math.sin(lim(u/.5)*Math.PI);},
 agacha:(u,o)=>{const k=Math.sin(lim(u)*Math.PI);o.altu=-.2*k;o.larg=.1*k;o.deita=.18*k;},
 some:(u,o)=>{if(u<.4){const k=Math.sin(u/.4*Math.PI/2);o.altu=-.13*k;o.larg=.1*k;}else{const k=1-s3((u-.4)/.6);o.altu=.18*k;o.larg=-.06*k;o.sobe=.1*k;}},
 puxa:(u,o)=>{if(u<.4)o.deita=.3*Math.sin(u/.4*Math.PI/2);else{const q=s3((u-.4)/.3),k=1-s3((u-.7)/.3);o.deita=(.3-.55*q)*k;o.larg=.05*q*k;}},
 /* tranco ao levar golpe (20/12): o tronco joga para trás e volta, curto */
 /* braçada ao nadar (21/12): rola para um lado, depois para o outro, com o tronco à frente */
 bracada:(u,o)=>{const v=lim(u),s=Math.sin(v*Math.PI);o.rola=.17*Math.sin(v*Math.PI*2);o.deita=.08*s*s;o.altu=.025*Math.sin(v*Math.PI*4);},
 tranco:(u,o)=>{const k=Math.sin(lim(u)*Math.PI)*(1-lim(u)*.35);o.deita=-.22*k;o.altu=-.05*k;o.larg=.03*k;},
 peito:(u,o)=>{const k=Math.sin(lim(u*1.4)*Math.PI);o.altu=u<.25?-.09*Math.sin(u*4*Math.PI):.07*k;o.larg=.05*k;}};
// nome da habilidade -> movimento, voltas e duração em segundos (0 = a da pose)
const DE=[[/Golpe Girat|Garra Dupla/,'giro',1,.5],[/F[úu]ria Girat|F[úu]ria Selvagem/,'giro',3,0],[/L[âa]mina Flamejante|Corte Cruzado/,'giro',1,.42],[/Tiro Triplo/,'giro',1,.44],[/Tempestade de Sete|Sete Flechas/,'saltogiro',1,.62],
 [/Salto do Tigre/,'mortal',1,.42],[/Salto Evasivo|Geada Eterna/,'recuo',1,.46],[/Chuva de Flechas|Flecha Lunar/,'salto',1,.56],[/Fenda|Presas da Terra|Nova de Gelo|Muralha de Correntes/,'pancada',1,.72],
 [/Investida|Golpe Rel[âa]mpago|Passo do Rel/,'investida',1,.36],[/Grito|Rugido/,'peito',1,.6],[/Forma do/,'gira_levita',2,.9],[/Fonte Arcana|Vigor|Olho do Falc|Mira Mortal/,'gira_levita',1,.8]];
const PADRAO={meteor:['levita',1,.95],multimeteor:['levita',1,1.2],rain:['levita',1,.95],freezefield:['levita',1,1.1],burnfield:['levita',1,.8],summon:['levita',1,.85],heal:['levita',1,.8],buff:['peito',1,.6],spin:['giro',2,0],fissure:['pancada',1,.72],impale:['pancada',1,.72],dash:['investida',1,.34],blinkstrike:['investida',1,.36],leaparrow:['recuo',1,.46],laser:['peito',1,.6],proj:['arremesso',1,.38],chain:['conjura',1,.45],trap:['agacha',1,.5],blink:['some',1,.32],hook:['puxa',1,.55],aoe:['pancada',1,.7]};
A.de=(s,poseDur)=>{const d=DE.find(q=>q[0].test(s.n||'')),p=d?d.slice(1):PADRAO[s.k];if(!p)return null;return{tipo:p[0],n:p[1],dur:(s.k==='spin'&&!p[2]?(s.ticks||2)*.22+.12:p[2]||poseDur||.5)*1000,t0:performance.now()};};
const o={};A.em=P=>{const a=P.acro;if(!a)return null;const u=(performance.now()-a.t0)/a.dur;if(u>=1||u<0){P.acro=null;return null;}o.n=a.n;o.giro=o.sobe=o.rola=o.larg=o.altu=o.deita=0;MOV[a.tipo](u,o);return o;};
// ---------- combo ----------
const C=E.COMBO={n:0,t:0,PRAZO:2200,CHEIO:3};let el=null,luz=-1;
const tela=()=>{if(!el||!el.isConnected){el=document.createElement('div');el.id='comboPts';el.innerHTML='<i></i><i></i><i></i><b>GOLPE FINAL</b>';(document.querySelector('#hud')||document.body).appendChild(el);luz=-1;}if(luz!==C.n){luz=C.n;el.className=C.n?'on'+(C.n>=3?' cheio':''):'';[...el.children].forEach((x,i)=>{if(i<3)x.className=i<C.n?'a':'';});}};
C.soma=()=>{const t=performance.now();if(t-C.t>C.PRAZO)C.n=0;C.t=t;C.n=Math.min(C.CHEIO,C.n+1);tela();return C.n;};
C.zera=()=>{C.n=0;tela();};C.passo=()=>{if(C.n&&performance.now()-C.t>C.PRAZO)C.zera();};
// chamada no começo de cada habilidade: diz se ela sai como golpe final
C.habilidade=s=>{if(C.n>=C.CHEIO&&performance.now()-C.t<=C.PRAZO&&!['buff','heal','summon','blink','trap'].includes(s.k)){C.zera();return true;}C.soma();return false;};
// desenho do golpe final de cada classe; j = {S,hitArea,mons,ring,y,T}
C.final=(cls,c,rf,j)=>{const V=E.magia,y=j.y(c),cor=rf&&rf.mx>=9&&E.BRILHO?parseInt((rf.mx>=10?E.BRILHO.cor(rf.mx):'#ffd45a').slice(1),16):0,t=(k,q)=>V&&V.toca(k,Object.assign({x:c.x,y,z:c.z},q));
 if(cls==='guardiao'){t('corte_lua',{tam:6.4,chao:1,gira:j.S.dir,cor});t('corte_lua',{tam:5.2,chao:1,gira:j.S.dir+Math.PI,cor,atraso:.07,vira:1});/* a coluna cai em quem foi atingido, não no meio do caminho */const al=j.mons.filter(m=>!m.dead&&m.pos&&Math.hypot(m.pos.x-c.x,m.pos.z-c.z)<3.6+(m.d.r||0)*.6).sort((a,b)=>Math.hypot(a.pos.x-c.x,a.pos.z-c.z)-Math.hypot(b.pos.x-c.x,b.pos.z-c.z)).slice(0,3);al.forEach((m,i)=>{const dx=m.pos.x-c.x,dz=m.pos.z-c.z,L=Math.hypot(dx,dz)||1,e=m.d.chefe?0:1;t('luz_coluna',{x:m.pos.x+dx/L*e,z:m.pos.z+dz/L*e,tam:3.5,dur:.42,cor:cor||0xbfe8ff,atraso:.08+i*.06});});}
 else if(cls==='feiticeira'){t('onda_choque',{tam:8,chao:1,cor:cor||0xb070ff});t('arcano_estouro',{tam:5.4,y:y+1});for(let i=0;i<3;i++){const a=i/3*TAU+.4;t('raio_queda',{x:c.x+Math.sin(a)*2.1,z:c.z+Math.cos(a)*2.1,tam:4.2,atraso:.10+i*.07,vira:i%2});}}
 else if(cls==='domador'){for(let i=0;i<3;i++)t('garras',{x:c.x+(i-1)*.9,tam:3.6,y:y+.9,atraso:i*.07,vira:i%2,cor});t('terra_presas',{tam:4.6,atraso:.16});t('onda_choque',{tam:7,chao:1,cor:cor||0x5fe0b0,atraso:.12});}
 else{t('onda_choque',{tam:7,chao:1,cor:cor||0x9fe0ff});for(let i=0;i<5;i++){const a=i/5*TAU;t('acerto',{x:c.x+Math.sin(a)*1.5,z:c.z+Math.cos(a)*1.5,tam:2.2,y:y+.8,atraso:i*.04,cor});}t('gelo_estouro',{tam:4.2,atraso:.14});}
 if(!V)j.ring(c,3.4,cor||0xffd84a,.5);E.hitStop=Math.max(E.hitStop||0,.055);E.camShake=Math.max(E.camShake||0,.26);if(E.sfx)E.sfx('critico');
 for(const m of j.mons){if(m.dead||!m.pos)continue;const dx=m.pos.x-c.x,dz=m.pos.z-c.z,L=Math.hypot(dx,dz);if(L<3.6+(m.d.r||0)*.6&&!m.d.chefe){m.pos.x+=dx/(L||1)*1.0;m.pos.z+=dz/(L||1)*1.0;}}
 j.hitArea(c,3.6,.6,{by:'p',stun:.7,pesado:1,mature:false});};
// ---------- aviso de golpe: contorno vivo e miolo que enche; quando encosta na borda, o golpe cai ----------
E.AVISO=cor=>{const T=THREE;return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-60,uniforms:{k:{value:0},cor:{value:new T.Color(cor||0xff2a1a)}},
 vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform float k;uniform vec3 cor;varying vec2 u;void main(){float d=length(u);if(d>1.)discard;float bor=smoothstep(.90,.935,d)*(1.-smoothstep(.985,1.,d)),ch=1.-smoothstep(k-.03,k,d),fr=smoothstep(k-.16,k-.02,d)*(1.-smoothstep(k-.02,k+.01,d)),pu=k>.72?.65+.35*sin(k*95.):1.,ra=step(.5,fract(atan(u.y,u.x)*2.8648))*smoothstep(.80,.83,d)*(1.-smoothstep(.87,.90,d));vec3 c=mix(cor,vec3(1.,.93,.72),max(fr*.75,bor*.45));float a=max(max(.16+.10*d,ch*.34),max(max(fr*.72,bor*.95*pu),ra*.55));gl_FragColor=vec4(c,a);}'});};
// ---------- esquiva perfeita: pular ou se lançar até 0,28 s antes do golpe anula o dano e devolve mana ----------
C.esquivou=S=>{S.esqT=performance.now();};C.perfeita=(S,src)=>{const t=performance.now();if(!src||!src.d||src.dot||!S.esqT||t-S.esqT>280||t-(S.esqU||0)<1500)return false;S.esqU=t;S.esqT=0;return true;};
const st=document.createElement('style');st.textContent=`#comboPts{position:fixed;left:50%;bottom:152px;transform:translateX(-50%);display:flex;gap:7px;align-items:center;opacity:0;transition:opacity .25s;pointer-events:none;z-index:12}#comboPts.on{opacity:1}
#comboPts i{width:11px;height:11px;transform:rotate(45deg);border:1.5px solid #f0cf86;background:#24080acc;box-shadow:0 1px 3px #000a}#comboPts i.a{background:radial-gradient(#fff,#ffc840 55%,#e0701c);box-shadow:0 0 8px #ffb52e}
#comboPts b{display:none;margin-left:5px;font:800 13px Cinzel,serif;letter-spacing:.06em;color:#fff3c0;text-shadow:0 0 8px #ff8a1c,0 1px 2px #000}#comboPts.cheio b{display:block}#comboPts.cheio i.a{animation:cbPulso .6s ease-in-out infinite alternate}@keyframes cbPulso{to{box-shadow:0 0 15px #ffe08a;filter:brightness(1.25)}}@media (prefers-reduced-motion:reduce){#comboPts i.a{animation:none!important}}`;document.head.appendChild(st);
})();
