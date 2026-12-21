// Expansão RPG · E2: elementos, estados e combinações (dados no topo, regras embaixo)
(function(g){
const R=g.RPG;
const EL=R.ELEMENTOS={
 NIVEL:10,FRACO:1.2,RESISTE:.85,
 N:{fogo:{n:'Fogo',c:'#ff8a3a'},gelo:{n:'Gelo',c:'#9fe8ff'},raio:{n:'Raio',c:'#d8c4ff'},terra:{n:'Terra',c:'#d8a86a'},sagrado:{n:'Sagrado',c:'#fff0a0'},sombra:{n:'Sombra',c:'#c48aff'}},
 // família da carta/bestiário → [fraqueza, resistência]
 TABELA:{lodo:['fogo','terra'],fera:['fogo',null],morto:['sagrado','sombra'],demonio:['sagrado','fogo'],fogo:['gelo','fogo'],gelo:['fogo','gelo'],dragao:['gelo','fogo'],gigante:['raio','terra'],horda:['gelo',null],magia:['sombra','raio'],gente:['raio',null]},
 // habilidade → elemento e estado que aplica (as que faltam aqui são neutras)
 GOLPES:{
  'Corte Cruzado':{st:'sangrando'},'Investida':{},'Fenda da Montanha':{el:'terra'},'Corrente do Carcereiro':{st:'marcado'},'Fúria Giratória':{st:'sangrando'},'Julgamento Celestial':{el:'sagrado',st:'marcado'},'Lâmina Flamejante':{el:'fogo'},
  'Bola de Fogo':{el:'fogo'},'Seta de Gelo':{el:'gelo'},'Nova de Gelo':{el:'gelo'},'Corrente de Raios':{el:'raio',st:'marcado'},'Meteoro':{el:'fogo'},'Raio Solar':{el:'sagrado'},'Campo Glacial':{el:'gelo'},'Apocalipse Rúnico':{el:'fogo'},'Tempestade de Gelo':{el:'gelo'},
  'Garra Dupla':{st:'sangrando'},'Salto do Tigre':{},'Rugido do Leão':{st:'marcado'},'Presas da Terra':{el:'terra'},'Golpe Relâmpago':{el:'raio'},'Ninho de Serpentes':{el:'sombra',st:'envenenado'},'Fúria Selvagem':{st:'sangrando'},
  'Sete Flechas Caçadoras':{el:'gelo'},'Flecha da Geada Eterna':{el:'gelo'},'Flecha Explosiva':{el:'fogo'},'Armadilha de Gelo':{el:'gelo'},'Flecha Lunar':{el:'sagrado',st:'marcado'},'Tempestade de Sete':{st:'sangrando'},'Flecha Incendiária':{el:'fogo'}},
 // dps = fração do ataque por segundo
 ESTADOS:{sangrando:{n:'Sangrando',c:'#ff5a4a',t:4,dps:.05},envenenado:{n:'Envenenado',c:'#8fe04a',t:5,dps:.06,fere:.9},marcado:{n:'Marcado',c:'#ffd84a',t:6,recebe:1.08}},
 COMBO:{estilhacar:.35,faisca:.25}
};
const ativo=()=>R.nivel()>=EL.NIVEL;
R.golpeDe=s=>s&&EL.GOLPES[s.n]||null;
R.afinidade=(m,el)=>{const id=R.especieDe(m),c=id&&R.carta(id),t=c&&EL.TABELA[c.fam.id];return!el||!t?1:t[0]===el?EL.FRACO:t[1]===el?EL.RESISTE:1;};
const st=(m,k)=>!!(m&&m.rpgE&&m.rpgE[k]>0);R.temEstado=st;
R.aplica=(m,k)=>{const E=EL.ESTADOS[k];if(!E||!m||m.dead)return;const a=m.rpgE||(m.rpgE={});if(!(a[k]>0)&&R.jogo.ftext)R.jogo.ftext(m.pos,E.n,E.c);const novo=!(a[k]>0);a[k]=m.d&&m.d.chefe?E.t*.6:E.t;if(novo)R.emit('estado',m,k);};
const meu=o=>(!o.by||o.by==='p')&&!o.raw&&!o.dot;
R.on('dano',(m,o)=>{if(!ativo())return 1;let k=st(m,'marcado')&&!o.dot?EL.ESTADOS.marcado.recebe:1;if(!meu(o))return k;const G=o.rg;if(G&&G.el)k*=R.afinidade(m,G.el);
 if(o.pesado&&(m.frozen||0)>0&&!(m.rpgQ>performance.now())){k*=1+EL.COMBO.estilhacar;o.quebrou=m;}
 return k;});
R.on('golpe',(m,dano,o)=>{if(!ativo()||!meu(o)||o.rpg)return;const J=R.jogo,G=o.rg;
 if(o.quebrou===m){o.quebrou=null;m.rpgQ=performance.now()+4000;J.ftext(m.pos,'ESTILHAÇAR!','#bff0ff','crit');J.ring(m.pos,2.2,0xbff0ff,.35);}
 if(!G)return;
 if(G.el&&R.afinidade(m,G.el)>1&&!(m.rpgF>performance.now())){m.rpgF=performance.now()+1500;J.ftext(m.pos,'FRAQUEZA!',EL.N[G.el].c,'crit');}
 // raio em alvo queimando: faísca nos vizinhos
 if(G.el==='raio'&&(m.burn||0)>0){m.burn=0;J.ftext(m.pos,'FAÍSCA!','#d8c4ff','crit');J.ring(m.pos,3,0xd8c4ff,.35);J.hitArea(m.pos,3,EL.COMBO.faisca,{rpg:1,mature:false});}
 if(G.st)R.aplica(m,G.st);});
R.on('tique',(m,dt)=>{const a=m.rpgE;let vivo=0;for(const k in a){if(a[k]<=0){delete a[k];continue;}a[k]-=dt;vivo=1;}if(!vivo){m.rpgE=null;return;}
 m.rpgT=(m.rpgT||0)+dt;if(m.rpgT<.5)return;m.rpgT=0;let dps=0;for(const k in a)dps+=EL.ESTADOS[k].dps||0;if(dps)R.jogo.hitMon(m,0,{raw:Math.max(1,R.jogo.D().attack*dps*.5),dot:1});});
R.on('recebe',src=>src&&!src.dot&&st(src,'envenenado')?EL.ESTADOS.envenenado.fere:1);
// linha no quadro do alvo: fraqueza (depois do 1º marco do bestiário) e estados
R.alvo=m=>{if(!ativo())return'';const id=R.especieDe(m),c=id&&R.carta(id);if(!c)return'';const b=R.estado.best[id],t=EL.TABELA[c.fam.id]||[],p=[];
 if(t[0])p.push(b&&b.m>=1?`<span style="color:${EL.N[t[0]].c}">fraco: ${EL.N[t[0]].n}</span>${t[1]?` <span style="opacity:.7">resiste: ${EL.N[t[1]].n}</span>`:''}`:'<span style="opacity:.6">fraqueza: ?</span>');
 const E=[];if(m.burn>0)E.push(['Queimando','#ff8a3a']);if(m.frozen>0)E.push(['Congelado','#9fe8ff']);if(m.stun>0)E.push(['Atordoado','#ffe9a8']);for(const k in m.rpgE||{})if(m.rpgE[k]>0)E.push([EL.ESTADOS[k].n,EL.ESTADOS[k].c]);
 for(const[n,x]of E)p.push(`<span style="color:${x}">${n}</span>`);return'<div style="font-size:11px;line-height:1.3">'+p.join(' · ')+'</div>';};
})(typeof window!=='undefined'?window:globalThis);
