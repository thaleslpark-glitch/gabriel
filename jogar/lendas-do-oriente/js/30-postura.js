// ===== Rework 15/12/2026: POSTURA E MEMBROS =====
// Pedido do dono: personagens e mobs com postura melhor e membros bem definidos, como no MMORPG de referência.
// 1) perfis do corpo: ombro que nasce do trapézio (antes era uma bola acima dele), cotovelo, punho, joelho e tornozelo marcados, cintura mais fina;
// 2) postura por tipo: base aberta, joelhos dobrados, peso numa perna, tronco girado, cotovelos soltos e arma pronta;
// 3) passada com contato, apoio, impulso e balanço; o pé acompanha o chão.
// Vale para tudo que sai da Forja 6: herói, NPCs e monstros humanoides. Desliga com #posturaantiga no endereço.
(function(){
const F6=window.F6;if(!F6||/posturaantiga/.test(location.hash))return;
const set=(a,b)=>a.splice(0,a.length,...b);const PR=F6.PROF;
// tronco [y, rx, frente, costas]
set(PR.TORSO_M,[[.84,.06,.05,.06],[.89,.132,.09,.108],[.96,.157,.098,.132],[1.03,.15,.096,.116],[1.11,.129,.092,.094],[1.19,.139,.102,.098],[1.28,.166,.119,.107],[1.37,.192,.137,.115],[1.45,.205,.133,.121],[1.52,.205,.115,.118],[1.565,.194,.1,.108],[1.6,.168,.084,.094],[1.635,.122,.07,.078],[1.665,.078,.06,.064]]);
set(PR.TORSO_F,[[.84,.06,.05,.065],[.89,.147,.093,.118],[.96,.18,.102,.144],[1.03,.168,.096,.126],[1.11,.117,.084,.087],[1.19,.123,.09,.088],[1.28,.141,.1,.096],[1.37,.157,.111,.101],[1.45,.166,.109,.105],[1.52,.168,.098,.101],[1.565,.16,.087,.092],[1.6,.138,.074,.08],[1.635,.1,.06,.066],[1.665,.066,.053,.055]]);
// braço [descida, rx, frente, costas, para fora]: deltoide, bíceps, cotovelo fino, antebraço cheio, punho fino
set(PR.ARM,[[-.07,.004,.004,.004,-.034],[-.05,.016,.018,.018,-.024],[-.03,.036,.040,.040,-.012],[0,.060,.061,.061,.001],[.035,.074,.070,.068,.009],[.08,.070,.067,.065,.008],[.13,.058,.062,.056,.004],[.18,.052,.060,.053,.001],[.235,.044,.047,.046,0],[.285,.038,.040,.041,0],[.325,.046,.047,.044,.002],[.37,.050,.047,.044,.002],[.43,.041,.037,.036,0],[.49,.031,.027,.028,0],[.535,.027,.0235,.025,0],[.56,.028,.024,.025,0]]);
// perna: coxa cheia, joelho marcado, panturrilha para trás, tornozelo fino
set(PR.LEG,[[-.1,.03,.04,.04,-.02],[-.06,.066,.07,.07,-.008],[-.02,.092,.094,.094,.002],[.08,.103,.104,.1,.008],[.18,.094,.099,.092,.007],[.29,.079,.083,.077,.003],[.38,.062,.066,.061,0],[.44,.053,.061,.052,0],[.49,.051,.056,.058,0],[.55,.057,.053,.078,.003],[.62,.056,.049,.074,.003],[.7,.045,.041,.053,0],[.78,.035,.035,.037,0],[.83,.032,.035,.034,0],[.865,.035,.04,.037,0]]);
const bp=F6.bodyParams;F6.bodyParams=function(L){const P=bp(L);P.hand*=1.12;P.foot*=1.04;return P;};

const hashId=s=>{let h=7;for(const c of String(s||''))h=(h*31+c.charCodeAt(0))%9973;return h;};
const HASTE=/cajado|cetro|lanca|lança|foice|tridente|alabarda|staff/;
// tipo de postura a partir do visual
function tipo(L){if(L.kind==='golem')return'golem';if(L.kind==='elemental')return'flutua';if(/goblin|diabrete/.test(L.id||'')||L.headType==='goblin')return'goblin';
 if(L.furry||L.anim==='lobisomem')return'fera';if(L.race==='orc'||L.headType==='orc'||L.headType==='ogre'||(L.body&&L.body.fat>.5&&L.wpn)||/ogro|orc|troll/.test(L.id||''))return'bruto';
 if(L.wpn&&HASTE.test(L.wpn)&&!/lan[cç]a/.test(L.wpn))return'mago';if(!L.wpn&&!L.wpnL)return'civil';return'guerreiro';}
// k = quanto os joelhos dobram; ab = abertura dos braços; inc = inclinação do tronco; gi = giro do quadril
const TIPOS={guerreiro:{k:1.2,base:.16,ab:.34,cot:.82,inc:.07,gi:.24},mago:{k:.45,base:.09,ab:.24,cot:.95,inc:.01,gi:.14},civil:{k:.32,base:.07,ab:.17,cot:.5,inc:0,gi:.1},
 bruto:{k:1.2,base:.26,ab:.5,cot:.72,inc:.16,gi:.18},goblin:{k:1.75,base:.2,ab:.42,cot:1.05,inc:.34,gi:.26},fera:{k:1.45,base:.2,ab:.46,cot:.85,inc:.27,gi:.2},golem:{k:.75,base:.12,ab:.22,cot:.5,inc:.1,gi:.12},flutua:{k:0,base:0,ab:.38,cot:.7,inc:.1,gi:.1}};
// altura que o quadril perde quando a perna dobra (comprimentos reais do esqueleto)
function queda(R,th,sh){const a=R.bones['shin.L'],b=R.bones['foot.L'];if(!a||!b)return 0;const s=R.s||1,A=Math.abs(a.position.y)/s,C=Math.abs(b.position.y)/s;return A*(1-Math.cos(th))+C*(1-Math.cos(th+sh));}
function joelho(R,th,alvo){const a=Math.abs(R.bones['shin.L'].position.y),b=Math.abs(R.bones['foot.L'].position.y),s=R.s||1;const c=1-(alvo-(a/s)*(1-Math.cos(th)))/(b/s);return Math.acos(Math.max(-1,Math.min(1,c)))-th;}
function clipes(R,L){const LB=window.LB;if(!LB||!LB._clip||!R.bones['shin.L'])return[];const clip=LB._clip,tp=tipo(L),q=Object.assign({},TIPOS[tp]),h=hashId(L.id),v=(h%7)/7-.5;
 const saia=/sacerdote|mago|robe|nobre/.test(L.outfit||'')||L.dress||L.skirt==='robe';if(saia)q.k=Math.min(q.k,.3);
 const hR=HASTE.test(L.wpn||''),hL=L.wpnL==='arco',esc=!!L.shield;
 // perna da frente (L) e de trás (R) terminam na mesma altura: os dois pés ficam no chão
 const tL=-.40*q.k,sL=.54*q.k,d=queda(R,tL,sL),tR=.11*q.k,sR=q.k?joelho(R,tR,d):0,fL=-(tL+sL),fR=-(tR+sR),b=q.base,gi=q.gi;
 const C=[],arco=hL,feraz=tp==='fera'||(/garras/.test(L.wpn||'')&&tp!=='mago'),calmo=hR&&/lan[cç]a/.test(L.wpn||'')||L.fac==='jade'&&!L.cls&&L.id!=='heroi';
 // POSES DE AÇÃO: [x,y,z] de cada osso. Braço direito R, esquerdo L. A arma sobe quando a soma ombro+cotovelo passa de -1.5
 let pR,pL,inc=q.inc,gq=-gi,cab=0;const m=h%4;
 if(tp==='golem'){pR=[[-.3,0,-.62],[-.75,0,0],[0,0,0]];pL=[[-.45,0,.55],[-.9,0,0],[0,0,0]];inc=.22;}
 else if(tp==='flutua'){pR=[[-.5,0,-.95],[-.95,0,0],[-.3,0,0]];pL=[[-.5,0,.95],[-.95,0,0],[-.3,0,0]];}
 else if(hR){pR=[[-.5,0,-.34],[-.8,0,0],[1.26,0,.36]];pL=esc?[[.0,0,.36],[-.62,0,0],[-.1,0,0]]:tp==='mago'||tp==='goblin'?[[-.75,0,.5],[-1.35,0,0],[-.35,0,0]]:[[.22,0,.6],[-1.5,.5,0],[.2,0,0]];inc=tp==='goblin'?.3:calmo?-.03:.05;}
 else if(feraz){pR=[[-.55,0,-.85],[-1.2,0,0],[.15,0,.1]];pL=[[-.75,0,.7],[-1.05,0,0],[.15,0,-.1]];inc=.3;}
 else if(arco){pL=[[-.62,0,.42],[-.35,0,0],[.95,0,-.1]];pR=[[-.15,0,-.5],[-1.5,-.3,0],[0,0,0]];inc=.08;}
 else if(tp==='civil'){pR=[[-.02,0,-.3],[-.55,0,0],[-.1,0,0]];pL=[[.0,0,.3],[-.55,0,0],[-.1,0,0]];
  if(m===0){pL=[[.2,0,.72],[-1.62,.7,0],[.25,0,0]];pR=[[.2,0,-.72],[-1.62,-.7,0],[.25,0,0]];}else if(m===1){pL=[[-.35,0,.42],[-1.5,0,0],[-.3,0,0]];}else if(m===2){pR=[[.2,0,-.72],[-1.62,-.7,0],[.25,0,0]];pL=[[-.2,0,.4],[-1.0,0,0],[-.2,0,0]];}inc=-.03;}
 else if(tp==='bruto'){pR=[[-1.35,.1,-.62],[-1.3,0,0],[.42,0,.1]];pL=[[-.85,0,.55],[-.75,0,0],[.1,0,0]];inc=.3;cab=-.06;}
 else if(tp==='goblin'){pR=[[-1.15,.1,-.6],[-1.35,0,0],[.5,0,.1]];pL=[[-.6,0,.75],[-1.0,0,0],[.1,0,0]];inc=.38;}
 else{pR=[[-.78,.1,-.55],[-1.5,0,0],[.5,0,.12]];pL=esc?[[-.12,0,.48],[-.62,0,0],[-.1,0,0]]:[[-.5,0,.5],[-1.3,0,0],[-.05,0,0]];inc=.16;}
 if(calmo&&!hR&&!arco&&tp==='guerreiro'){pR=[[.1,0,-.42],[-.6,0,0],[.35,0,0]];inc=0;}
 if(saia)inc*=.5;
 // dois respiros por volta: o corpo quica, o peso troca de perna, e braços e cabeça chegam atrasados
 const N=16,viv=tp==='golem'?.6:calmo||tp==='civil'?.75:1,S=(v,ax,ay,az,f,fase)=>{const o=[];for(let i=0;i<=N;i++){const t=i/N,k=Math.sin((t*f-fase)*Math.PI*2);o.push([t,v[0]+ax*k*viv,v[1]+ay*k*viv,v[2]+az*k*viv]);}return o;};
 const par={hips:S([0,gq,.03],.0,.05,.035,1,0),spine:S([inc*.6,-gq*.5,-.03],.035,-.04,-.03,2,.06),chest:S([inc*.4-.04,-gq*.45,-.02],.045,.03,0,2,.12),neck:S([-inc*.4,0,.0],-.03,.05,0,2,.17),head:S([-inc*.55+cab,0,.015],-.03,.17,.035,1,.2),
  'clav.L':S([0,0,-.02],0,0,.05,2,.14),'clav.R':S([0,0,.02],0,0,-.05,2,.14),'uarm.L':S(pL[0],.07,0,.06,2,.2),'uarm.R':S(pR[0],.07,0,-.06,2,.2),'farm.L':S(pL[1],-.1,0,0,2,.28),'farm.R':S(pR[1],-.08,0,0,2,.28),'hand.L':S(pL[2],.1,0,0,2,.36),'hand.R':S(pR[2],hR?.01:.06,0,0,2,.36),
  'thigh.L':S([tL,.10,b],-.035*q.k,0,-.035,2,0),'thigh.R':S([tR,-.34,-b-.03],-.035*q.k,0,-.035,2,0),'shin.L':S([sL,0,0],.06*q.k,0,0,2,0),'shin.R':S([sR,0,0],.06*q.k,0,0,2,0),'foot.L':S([fL,0,-b*.7],-.025*q.k,0,0,2,0),'foot.R':S([fR,0,(b+.03)*.7],-.025*q.k,0,0,2,0),
  _hipsY:S([-d-.002,0,0],-.011*Math.min(1,q.k),0,.0,2,0).map(([t,y])=>[t,y])};
 // o peso troca entre as pernas no mesmo compasso do quadril
 for(const n of ['thigh.L','thigh.R'])par[n]=par[n].map(([t,x,y],i)=>[t,x,y,(n==='thigh.L'?b:-b-.03)-.035*viv*Math.sin(i/N*Math.PI*2)]);
 if(tp==='flutua')for(const n of ['thigh.L','thigh.R','shin.L','shin.R','foot.L','foot.R'])delete par[n];
 C.push(clip('Parado',tp==='golem'?4:tp==='bruto'?3:calmo||tp==='civil'?3.6:2.4,par,R));
 // GOLPE: prepara girando o corpo todo, estala e passa do ponto antes de voltar
 if((!L.grp||L.grp==='slash')&&L.id!=='heroi'&&L.anim!=='lobisomem'&&!arco&&tp!=='mago'&&!hR){const I=pR[0],F=pR[1],u=pL[0],w=pL[1];
  C.push(clip('Atacar',.8,{'uarm.R':[[0,...I],[.16,-1.9,0,-.95],[.32,-2.75,0,-.8],[.4,-2.8,0,-.75],[.52,-.75,0,.3],[.6,-.35,0,.45],[.74,-.45,0,.35],[1,...I]],'farm.R':[[0,...F],[.32,-1.75],[.4,-1.8],[.52,-.12],[.62,-.05],[.76,-.35],[1,...F]],'hand.R':[[0,...pR[2]],[.36,-.35],[.52,.45],[.7,.2],[1,...pR[2]]],
   'uarm.L':[[0,...u],[.36,-1.35,0,.55],[.54,.55,0,.75],[.7,.45,0,.65],[1,...u]],'farm.L':[[0,...w],[.36,-.45],[.54,-1.5],[1,...w]],hips:[[0,0,gq],[.36,0,gq+.45],[.52,0,gq-.55],[.7,0,gq-.45],[1,0,gq]],spine:[[0,inc*.6,-gq*.5],[.36,-.24,.5],[.52,.42,-.5],[.62,.48,-.55],[.76,.34,-.35],[1,inc*.6,-gq*.5]],chest:[[0,inc*.4,-gq*.45],[.36,-.16,.35],[.54,.24,-.35],[1,inc*.4,-gq*.45]],
   head:[[0,-inc*.5],[.36,.16,-.75],[.54,-.42,.75],[.74,-.3,.5],[1,-inc*.5]],'thigh.L':[[0,tL,.1,b],[.34,tL*.4,.1,b],[.52,-.85,.1,b],[.72,-.75,.1,b],[1,tL,.1,b]],'shin.L':[[0,sL],[.34,sL*.6],[.52,.95],[.72,.85],[1,sL]],'foot.L':[[0,fL],[.52,-.1],[1,fL]],'thigh.R':[[0,tR,-.34,-b],[.34,-.2,-.34,-b],[.52,.5,-.3,-b],[.72,.45,-.3,-b],[1,tR,-.34,-b]],'shin.R':[[0,sR],[.34,.5],[.52,.35],[1,sR]],'foot.R':[[0,fR],[.52,.35],[1,fR]],
   _hipsY:[[0,-d],[.34,-d-.02,-.08],[.52,-d-.11,.2],[.72,-d-.09,.17],[1,-d]]},R,false));}
 const arm=!!L.wpn&&!hR&&!arco&&L.wpn!=='garras';// arma curta ou pesada vai erguida, sem raspar no chão
 const passo=(nome,dur,a,run)=>{const kk=saia?.62:1;a*=kk;const base=q.k*.35,lean=(run?.24:.05)+q.inc*.8,ab=q.ab*.62+.05,cot=run?1.35:q.cot*.8;
  // fases: 0 contato · .25 apoio · .5 impulso · .62 recolhe · .78 balanço · 1 contato
  const th=[[0,-a],[.12,-a*.62],[.25,-a*.05-base*.3],[.5,a*.78],[.62,a*.35],[.78,-a*.75],[.9,-a*1.08],[1,-a]],sh=[[0,.07+base*.4],[.12,.26+base*.5],[.25,.16+base*.7],[.5,.2+base*.3],[.62,(run?1.35:.95)*kk],[.78,(run?1.5:.92)*kk],[.9,.34*kk],[1,.07+base*.4]],ft=[[0,-.24+a*.4],[.12,a*.3-.2],[.25,-.14-base*.4],[.5,.42*kk],[.62,.5*kk],[.78,.05],[.9,-.16],[1,-.24+a*.4]];
  const meio=F=>{const o=F.filter(k=>k[0]<1).map(([t,x])=>[(t+.5)%1,x]);o.sort((x,y)=>x[0]-y[0]);const z=o[0][0]===0?o[0][1]:o[o.length-1][1];if(o[0][0]!==0)o.unshift([0,z]);o.push([1,o[0][1]]);return o;};
  const com=(F,y,z)=>F.map(([t,x])=>[t,x,y,z]);const br=a*(run?.95:.72),pesoR=hR?.25:(arm?.35:1),pesoL=esc?.3:1;
  const k={'thigh.L':com(th,.04,b*.35),'thigh.R':com(meio(th),-.04,-b*.35),'shin.L':sh,'shin.R':meio(sh),'foot.L':com(ft,0,-b*.25),'foot.R':com(meio(ft),0,b*.25),
   'uarm.L':[[0,br*pesoL+(esc?-.05:0),0,ab],[.5,-br*pesoL+(esc?-.05:0),0,ab],[1,br*pesoL+(esc?-.05:0),0,ab]],'uarm.R':[[0,-br*pesoR+(hR?-.35:arm?-.7:0),0,-ab],[.5,br*pesoR+(hR?-.35:arm?-.7:0),0,-ab],[1,-br*pesoR+(hR?-.35:arm?-.7:0),0,-ab]],
   'farm.L':[[0,esc?-.55:-cot*.7],[.5,esc?-.55:-cot*1.15],[1,esc?-.55:-cot*.7]],'farm.R':[[0,hR?-.8:arm?-1.35:-cot*1.15],[.5,hR?-.8:arm?-1.35:-cot*.7],[1,hR?-.8:arm?-1.35:-cot*1.15]],'hand.R':[[0,hR?1.1:arm?.4:-.1,0,hR?.2:0],[1,hR?1.1:arm?.4:-.1,0,hR?.2:0]],'hand.L':[[0,hL?cot*.8:-.1],[1,hL?cot*.8:-.1]],
   hips:[[0,0,.18*kk,.03],[.25,0,0,-.07],[.5,0,-.18*kk,-.03],[.75,0,0,.07],[1,0,.18*kk,.03]],spine:[[0,lean*.6,-.2,0],[.5,lean*.6,.2,0],[1,lean*.6,-.2,0]],chest:[[0,lean*.4,-.18,-.04],[.5,lean*.4,.18,.04],[1,lean*.4,-.18,-.04]],
   neck:[[0,-lean*.4,.06],[.5,-lean*.4,-.06],[1,-lean*.4,.06]],head:[[0,-lean*.45,.06],[.5,-lean*.45,-.06],[1,-lean*.45,.06]]};
  const lo=-(1-Math.cos(a))*.62-base*.03,hi=run?.045:-.004-base*.05;k._hipsY=[[0,lo],[.12,lo-.03],[.3,hi+.012],[.5,lo],[.62,lo-.03],[.8,hi+.012],[1,lo]];
  if(tp==='flutua')for(const n of ['thigh.L','thigh.R','shin.L','shin.R','foot.L','foot.R'])delete k[n];return clip(nome,dur,k,R);};
 C.push(passo('Andar',tp==='bruto'||tp==='golem'?1.2:1,tp==='goblin'?.5:.44,false));C.push(passo('Correr',.6,.78,true));return C;}
const bd=F6.build;F6.build=function(L){const o=bd(L);if(L.kind!=='quad'&&o.rig&&o.rig.bones){const N=clipes(o.rig,L);if(N.length){const n=new Set(N.map(c=>c.name));o.clips=o.clips.filter(c=>!n.has(c.name)).concat(N);o.root.animations=o.clips;}}return o;};
F6.posturaTipo=tipo;
})();
