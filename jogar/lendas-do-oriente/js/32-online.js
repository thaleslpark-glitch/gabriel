// ===== Online (15/12/2026): contas sem e-mail, save na nuvem e outros jogadores no mesmo mundo =====
// Backend: Supabase (online/supabase.sql). Contas e saves passam SÓ pelas funções lendas_* do banco;
// posições e chat vão por um canal Realtime ("lendas-mundo"). Sem configuração (js/00-online-config.js)
// o jogo segue 100% offline, como antes.
// Carregado depois do motor (14) e ANTES do menu (17): o menu lê o save do localStorage ao iniciar,
// por isso o login grava o save da nuvem no localStorage e recarrega a página.
(function(){
'use strict';
const CFG=window.LENDAS_ONLINE||{};
const QS=new URLSearchParams(location.search);
const LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// Servidor alternativo só em máquina local (testes). Em produção vale apenas a configuração.
const URL_=String((LOCAL&&QS.get('servidor'))||CFG.url||'').replace(/\/+$/,'');
const CHAVE=String((LOCAL&&QS.get('chave'))||CFG.chave||'');
const TESTE_WS=LOCAL&&QS.get('rede')==='teste';      // tempo real por um retransmissor WebSocket local (testes)
const K_SESS='lendas_online_sessao',K_DONO='lendas_online_dono',K_VER='lendas_online_versao',K_PEND='lendas_online_pendente';
// Chaves de progresso que sobem para a conta (o resto — volume, opções gráficas — fica no aparelho).
const SINC=k=>/^lendas_v1_(save|main_|selected_)/.test(k)||k==='lendas_facq'||k==='lendas_bandos_world_v1'||k==='lendas_bando_battle_v1';
const ls={get:k=>{try{return localStorage.getItem(k);}catch(e){return null;}},set:(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}},del:k=>{try{localStorage.removeItem(k);}catch(e){}}};
const jget=(k,d)=>{try{const v=ls.get(k);return v?JSON.parse(v):d;}catch(e){return d;}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const O=window.E&&(E.ONLINE=E.ONLINE||{})||{};
O.configurado=!!(URL_&&CHAVE);O.usuario=null;O.status='offline';O.jogadores=new Map();

// ---------------------------------------------------------------- estilo
const css=document.createElement('style');css.textContent=`
#onLogin{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 30%,rgba(60,38,30,.82),rgba(10,8,10,.94));font-family:Georgia,'Times New Roman',serif;color:#f1e3c4}
#onLogin .caixa{width:min(400px,92vw);background:linear-gradient(#2b211c,#1a1412);border:1px solid #8c7041;border-radius:12px;box-shadow:0 18px 60px rgba(0,0,0,.6),inset 0 0 0 3px rgba(140,112,65,.18);padding:26px 26px 20px}
#onLogin h1{margin:0 0 2px;font-size:28px;letter-spacing:.04em;color:#e8c77a;text-align:center;text-shadow:0 2px 0 #000}
#onLogin .sub{text-align:center;font-size:13px;color:#b9a57f;margin-bottom:18px}
#onLogin .abas{display:flex;gap:6px;margin-bottom:14px}
#onLogin .abas button{flex:1;padding:8px 4px;background:#241b17;color:#cdb68a;border:1px solid #5b4630;border-radius:7px;cursor:pointer;font:inherit;font-size:13px}
#onLogin .abas button.on{background:#5a3f24;color:#fff2cf;border-color:#c9a25a}
#onLogin label{display:block;font-size:13px;color:#d8c49c;margin:10px 0 4px}
#onLogin input{width:100%;box-sizing:border-box;padding:10px 11px;background:#120e0d;border:1px solid #6b5536;border-radius:7px;color:#fff3d6;font:16px Georgia,serif;outline:none}
#onLogin input:focus{border-color:#e0b85f;box-shadow:0 0 0 2px rgba(224,184,95,.25)}
#onLogin .dica{font-size:11.5px;color:#9d8a68;margin-top:4px;line-height:1.35}
#onLogin .bt{width:100%;margin-top:16px;padding:11px;background:linear-gradient(#b8863e,#80562a);border:1px solid #e3bf72;border-radius:8px;color:#fff8e6;font:bold 16px Georgia,serif;cursor:pointer;text-shadow:0 1px 0 #3a2410}
#onLogin .bt:disabled{opacity:.55;cursor:wait}
#onLogin .erro{min-height:18px;margin-top:10px;font-size:13px;color:#ff9b86;text-align:center}
#onLogin .rodape{margin-top:14px;text-align:center;font-size:12.5px}
#onLogin .rodape a{color:#b9a57f;cursor:pointer;text-decoration:underline}
#onLogin .codigo{margin:14px 0;padding:14px;text-align:center;font:bold 26px 'Courier New',monospace;letter-spacing:.08em;color:#ffe7a6;background:#120e0d;border:1px dashed #c9a25a;border-radius:8px;user-select:all}
#onLogin p{font-size:14px;line-height:1.45;margin:8px 0}
#onHud{position:fixed;left:50%;transform:translateX(-50%);top:8px;z-index:60;font:12.5px Georgia,serif;color:#f1e3c4;background:rgba(20,14,12,.72);border:1px solid rgba(140,112,65,.7);border-radius:8px;padding:5px 9px;pointer-events:auto;display:none;max-width:260px}
#onHud .pt{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:#888;vertical-align:1px}
#onHud.ok .pt{background:#5fd068;box-shadow:0 0 6px #5fd068}#onHud.erro .pt{background:#e0794f}
#onHud .lista{display:none;margin-top:5px;max-height:180px;overflow:auto;font-size:12px;color:#d9c7a2}
#onHud:hover .lista{display:block}
#onHud button{margin-left:8px;background:none;border:0;color:#b9a57f;cursor:pointer;text-decoration:underline;font:inherit;font-size:11.5px;padding:0}
#onChat{position:fixed;right:14px;bottom:165px;width:min(330px,60vw);text-align:right;z-index:60;font:13px Georgia,serif;pointer-events:none;display:none}
#onChat .log div{color:#fff;text-shadow:0 1px 2px #000,0 0 4px #000;margin:2px 0;transition:opacity 1s;word-wrap:break-word}
#onChat .log b{color:#ffd98a}#onChat .log .sis{color:#bfe3ff;font-style:italic}
#onChat input{pointer-events:auto;display:none;width:100%;text-align:left;box-sizing:border-box;margin-top:4px;padding:6px 8px;background:rgba(12,9,8,.85);border:1px solid #8c7041;border-radius:6px;color:#fff3d6;font:13px Georgia,serif;outline:none}
#onChat.aberto .log div{opacity:1!important}#onChat.aberto input{display:block}
#onChat .dica{color:rgba(255,240,210,.55);font-size:11px;text-shadow:0 1px 2px #000}
.onNome{position:fixed;z-index:55;transform:translate(-50%,-100%);pointer-events:none;font:bold 12.5px Georgia,serif;color:#bfe9ff;text-shadow:0 1px 2px #000,0 0 3px #000;white-space:nowrap;text-align:center}
.onNome small{display:block;font-weight:normal;font-size:10.5px;color:#e6d4ae}
.onNome .fala{display:block;max-width:220px;white-space:normal;margin-bottom:3px;padding:3px 7px;background:rgba(255,250,235,.93);color:#2a1d12;border-radius:8px;font:12px Georgia,serif;text-shadow:none}
`;document.head.appendChild(css);

// ---------------------------------------------------------------- API (funções lendas_* no Supabase)
async function rpc(fn,args,keepalive){
 const r=await fetch(URL_+'/rest/v1/rpc/'+fn,{method:'POST',keepalive:!!keepalive,headers:{'Content-Type':'application/json',apikey:CHAVE,Authorization:'Bearer '+CHAVE},body:JSON.stringify(args||{})});
 if(!r.ok){let t='';try{t=(await r.json()).message||'';}catch(e){}throw new Error('Servidor respondeu '+r.status+(t?': '+t:''));}
 return r.json();
}
O.rpc=rpc;

// ---------------------------------------------------------------- save local <-> nuvem
function chavesSinc(){const out=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&SINC(k))out.push(k);}}catch(e){}return out.sort();}
function coletar(){const d={};for(const k of chavesSinc()){const v=ls.get(k);if(v!=null)d[k]=v;}return d;}
function aplicar(dados){for(const k of chavesSinc())ls.del(k);for(const[k,v]of Object.entries(dados||{}))if(SINC(k)&&typeof v==='string')ls.set(k,v);}
// O token fica na memória depois de entrar: outra aba logada em outra conta não troca o destino do save.
const sessao=()=>O.token?{token:O.token,usuario:O.usuario}:jget(K_SESS,null);
let ultimoEnvio=null,timerEnvio=0,enviando=false;
async function enviar(motivo){
 const s=sessao();if(!s||!O.configurado||enviando)return;
 const dados=coletar(),txt=JSON.stringify(dados);if(txt===ultimoEnvio){ls.del(K_PEND);return;}
 enviando=true;
 try{const r=await rpc('lendas_salvar',{p_token:s.token,p_dados:dados});
  if(r&&r.ok){ultimoEnvio=txt;ls.set(K_VER,String(r.versao));ls.del(K_PEND);hud('ok');}
  else if(r&&r.erro==='sessao'){sessaoExpirada();}
  else{console.warn('[online] save recusado:',r&&r.erro);}
 }catch(e){ls.set(K_PEND,'1');hud('erro','sem conexão · o progresso sobe quando voltar');}
 finally{enviando=false;}
}
O.enviar=enviar;
function agendar(ms){clearTimeout(timerEnvio);ls.set(K_PEND,'1');timerEnvio=setTimeout(()=>enviar('agendado'),ms||2500);}
// Toda gravação do jogo passa por E.save: as de progresso disparam o envio para a conta.
if(window.E&&E.save&&!E.save._online){const orig=E.save;E.save=function(k,v){const r=orig.apply(this,arguments);try{if(O.usuario&&SINC(k))agendar();}catch(e){}return r;};E.save._online=1;}
addEventListener('beforeunload',()=>{const s=sessao();if(!O.usuario||!s)return;const dados=coletar(),txt=JSON.stringify(dados);if(txt===ultimoEnvio)return;
 try{fetch(URL_+'/rest/v1/rpc/lendas_salvar',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:CHAVE,Authorization:'Bearer '+CHAVE},body:JSON.stringify({p_token:s.token,p_dados:dados})});}catch(e){}});

// Depois de entrar/criar/recuperar: decide qual save vale e recarrega para o menu ler o certo.
async function concluirLogin(r){
 const dono=ls.get(K_DONO),temNuvem=r.dados&&Object.keys(r.dados).length>0,local=coletar(),temLocal=Object.keys(local).length>0;
 if(dono===r.usuario&&ls.get(K_PEND)&&temLocal){
  // mesmo dono com mudanças que não subiram (ex.: sessão expirou jogando): o local é o mais novo
  ls.set(K_SESS,JSON.stringify({token:r.token,usuario:r.usuario}));await enviar('pendente');
 }else if(temNuvem){aplicar(r.dados);ls.set(K_VER,String(r.versao||0));}
 else if(temLocal&&(!dono||dono===r.usuario)){
  // conta nova (ou vazia) neste aparelho: leva junto o personagem que já existia aqui
  ls.set(K_SESS,JSON.stringify({token:r.token,usuario:r.usuario}));ultimoEnvio=null;await enviar('migracao');
 }else aplicar({});
 ls.set(K_SESS,JSON.stringify({token:r.token,usuario:r.usuario}));ls.set(K_DONO,r.usuario);ls.del(K_PEND);
}

// ---------------------------------------------------------------- tela de conta
let tela=null;
function abrirTela(modo,msg){
 if(!tela){tela=document.createElement('div');tela.id='onLogin';document.body.appendChild(tela);
  // o jogo não deve receber teclas enquanto a tela de conta está aberta
  tela.addEventListener('keydown',e=>e.stopPropagation());}
 modo=modo||'entrar';
 const abas=`<div class="abas"><button data-m="entrar" class="${modo==='entrar'?'on':''}">Entrar</button><button data-m="criar" class="${modo==='criar'?'on':''}">Criar conta</button></div>`;
 let corpo='';
 if(modo==='entrar')corpo=`${abas}<form><label>Usuário</label><input name="u" autocomplete="username" maxlength="16" required>
  <label>Senha</label><input name="s" type="password" autocomplete="current-password" maxlength="72" required>
  <button class="bt">Entrar</button><div class="erro">${esc(msg||'')}</div></form>
  <div class="rodape"><a data-m="recuperar">Esqueci a senha</a> · <a data-off>Jogar offline</a></div>`;
 else if(modo==='criar')corpo=`${abas}<form><label>Escolha um nome de usuário</label><input name="u" autocomplete="username" maxlength="16" pattern="[A-Za-z0-9_]{3,16}" required>
  <div class="dica">3 a 16 letras, números ou _. Ele fica reservado só para você.</div>
  <label>Senha</label><input name="s" type="password" autocomplete="new-password" minlength="6" maxlength="72" required>
  <label>Repita a senha</label><input name="s2" type="password" autocomplete="new-password" minlength="6" maxlength="72" required>
  <div class="dica">Não pedimos e-mail. Ao criar, você recebe um código de recuperação: anote-o.</div>
  <button class="bt">Criar conta</button><div class="erro">${esc(msg||'')}</div></form>
  <div class="rodape"><a data-off>Jogar offline</a></div>`;
 else if(modo==='recuperar')corpo=`<form><p>Use o <b>código de recuperação</b> que apareceu quando você criou a conta.</p>
  <label>Usuário</label><input name="u" autocomplete="username" maxlength="16" required>
  <label>Código de recuperação</label><input name="c" placeholder="ABCD-EFGH-JKLM" maxlength="20" required style="text-transform:uppercase">
  <label>Nova senha</label><input name="s" type="password" autocomplete="new-password" minlength="6" maxlength="72" required>
  <button class="bt">Trocar senha e entrar</button><div class="erro">${esc(msg||'')}</div></form>
  <div class="rodape"><a data-m="entrar">Voltar</a></div>`;
 tela.innerHTML=`<div class="caixa"><h1>Lendas do Oriente</h1><div class="sub">${modo==='recuperar'?'Recuperar conta':'Mundo online'}</div>${corpo}</div>`;
 tela.style.display='flex';
 tela.querySelectorAll('[data-m]').forEach(b=>b.onclick=e=>{e.preventDefault();abrirTela(b.dataset.m);});
 tela.querySelectorAll('[data-off]').forEach(b=>b.onclick=()=>{fecharTela();O.status='offline';hud('erro','offline · progresso só neste navegador');});
 const f=tela.querySelector('form'),err=tela.querySelector('.erro'),bt=tela.querySelector('.bt');
 setTimeout(()=>{const i=f&&f.querySelector('input');if(i)i.focus();},30);
 if(f)f.onsubmit=async e=>{e.preventDefault();const v=n=>(f.elements[n]?f.elements[n].value:'');err.textContent='';
  if(modo==='criar'&&v('s')!==v('s2')){err.textContent='As duas senhas não são iguais.';return;}
  bt.disabled=true;const txt=bt.textContent;bt.textContent='Aguarde…';
  try{let r;
   if(modo==='entrar')r=await rpc('lendas_entrar',{p_usuario:v('u').trim(),p_senha:v('s')});
   else if(modo==='criar')r=await rpc('lendas_criar_conta',{p_usuario:v('u').trim(),p_senha:v('s')});
   else r=await rpc('lendas_recuperar',{p_usuario:v('u').trim(),p_codigo:v('c').trim(),p_nova_senha:v('s')});
   if(!r||!r.ok){err.textContent=(r&&r.erro)||'Não deu certo. Tente de novo.';return;}
   await concluirLogin(r);
   if(r.codigo_recuperacao)mostrarCodigo(r);else location.reload();
  }catch(ex){err.textContent='Sem conexão com o servidor do jogo. '+(ex.message||'');}
  finally{bt.disabled=false;bt.textContent=txt;}};
}
function mostrarCodigo(r){
 tela.innerHTML=`<div class="caixa"><h1>Conta pronta!</h1><div class="sub">Bem-vindo, ${esc(r.usuario)}</div>
  <p>Este é o seu <b>código de recuperação</b>. Ele é a única forma de recuperar a conta se você esquecer a senha — não há e-mail.</p>
  <div class="codigo">${esc(r.codigo_recuperacao)}</div>
  <p style="font-size:12.5px;color:#b9a57f">Anote em papel ou tire uma foto. Ele não será mostrado de novo.</p>
  <button class="bt" id="onCopiar">Copiar código</button><button class="bt" id="onSeguir" style="margin-top:8px">Anotei, entrar no jogo</button></div>`;
 tela.querySelector('#onCopiar').onclick=e=>{try{navigator.clipboard.writeText(r.codigo_recuperacao);e.target.textContent='Copiado!';}catch(x){}};
 tela.querySelector('#onSeguir').onclick=()=>location.reload();
}
function fecharTela(){if(tela)tela.style.display='none';}
function sessaoExpirada(){ls.del(K_SESS);O.usuario=null;O.token=null;hud('erro','sessão expirou · entre de novo');desligarRede();abrirTela('entrar','Sua sessão expirou. Entre de novo; o progresso deste aparelho será mantido.');}
async function sair(){const s=sessao();try{if(s){await enviar('sair');await rpc('lendas_sair',{p_token:s.token});}}catch(e){}ls.del(K_SESS);location.reload();}
O.sair=sair;

// ---------------------------------------------------------------- HUD de status
const hudEl=document.createElement('div');hudEl.id='onHud';document.body.appendChild(hudEl);
function hud(estado,txt){
 if(estado)O.status=estado;
 const n=O.jogadores.size,eu=O.usuario;
 hudEl.className=O.status==='ok'?'ok':O.status==='erro'?'erro':'';
 hudEl.style.display=O.configurado||O.status==='erro'?'block':'none';
 const lista=[...O.jogadores.values()].map(j=>`<div>${esc(j.info.nome||j.info.u)} <span style="opacity:.7">· ${esc(j.info.u)} · nv ${esc(j.info.lvl||1)}</span></div>`).join('')||'<div style="opacity:.7">ninguém por perto</div>';
 hudEl.innerHTML=`<span class="pt"></span>${eu?`<b>${esc(eu)}</b> · ${O.rede?(n+1)+' online':'conectando…'}`:esc(txt||'offline')}${txt&&eu?' · '+esc(txt):''}${eu?'<button id="onSair">sair</button>':(O.configurado?'<button id="onEntrar">entrar</button>':'')}<div class="lista">${eu?lista:''}</div>`;
 const s=hudEl.querySelector('#onSair');if(s)s.onclick=()=>{if(confirm('Sair da conta '+eu+'?'))sair();};
 const en=hudEl.querySelector('#onEntrar');if(en)en.onclick=()=>abrirTela('entrar');
}
O.hud=hud;

// ---------------------------------------------------------------- tempo real (Supabase Realtime ou BroadcastChannel em teste)
function carregarScript(src){return new Promise((ok,falha)=>{if(window.supabase)return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>falha(new Error('não carregou '+src));document.head.appendChild(s);});}
// Interface comum: rede.enviar(evento,dados), rede.anunciar(info), rede.fechar(); callbacks em O.aoMsg / O.aoPresenca
async function redeSupabase(){
 await carregarScript('js/vendor/supabase-2.120.1.js');
 const cli=supabase.createClient(URL_,CHAVE,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},realtime:{params:{eventsPerSecond:12}}});
 const ch=cli.channel('lendas-mundo',{config:{broadcast:{self:false,ack:false},presence:{key:O.usuario}}});
 ch.on('presence',{event:'sync'},()=>{const st=ch.presenceState(),lista=[];for(const[k,arr]of Object.entries(st)){const info=arr&&arr[arr.length-1];if(info&&k!==O.usuario)lista.push(Object.assign({},info,{u:k}));}aoPresenca(lista);});
 ch.on('broadcast',{event:'p'},({payload})=>aoMsg('p',payload));
 ch.on('broadcast',{event:'c'},({payload})=>aoMsg('c',payload));
 let info=null,pronto=false;
 ch.subscribe(st=>{if(st==='SUBSCRIBED'){pronto=true;hud('ok');if(info)ch.track(info);}else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'){hud('erro','tempo real indisponível');}else if(st==='CLOSED'){pronto=false;}});
 return{enviar:(ev,d)=>{if(pronto)ch.send({type:'broadcast',event:ev,payload:d});},anunciar:i=>{info=i;if(pronto)ch.track(i);},fechar:()=>{try{cli.removeChannel(ch);}catch(e){}}};
}
function redeTeste(){
 // Mesmo contrato da rede Supabase, por um retransmissor WebSocket simples (só em localhost).
 const ws=new WebSocket(location.origin.replace(/^http/,'ws')+'/teste-rt'),vistos=new Map();let info=null;
 const mandar=m=>{if(ws.readyState===1)ws.send(JSON.stringify(m));};
 const presenca=()=>{const agora=Date.now();for(const[k,v]of vistos)if(agora-v.t>25000)vistos.delete(k);aoPresenca([...vistos.values()].map(v=>v.info));};
 ws.onmessage=ev=>{let data;try{data=JSON.parse(ev.data);}catch(e){return;}if(!data||data.de===O.usuario)return;
  if(data.ev==='ola'){vistos.set(data.de,{t:Date.now(),info:Object.assign({},data.d,{u:data.de})});presenca();}
  else if(data.ev==='tchau'){vistos.delete(data.de);presenca();}else aoMsg(data.ev,data.d);};
 ws.onopen=()=>{hud('ok');if(info)mandar({ev:'ola',de:O.usuario,d:info});};
 ws.onclose=()=>hud('erro','tempo real caiu');
 const t=setInterval(()=>{if(info)mandar({ev:'ola',de:O.usuario,d:info});presenca();},2000);
 return{enviar:(ev,d)=>mandar({ev,de:O.usuario,d}),anunciar:i=>{info=i;mandar({ev:'ola',de:O.usuario,d:i});},fechar:()=>{clearInterval(t);mandar({ev:'tchau',de:O.usuario});ws.close();}};
}
function desligarRede(){if(O.rede){try{O.rede.fechar();}catch(e){}O.rede=null;}for(const j of O.jogadores.values())removerHeroi(j);O.jogadores.clear();hud();}
addEventListener('pagehide',()=>{if(O.rede)try{O.rede.fechar();}catch(e){}});

// ---------------------------------------------------------------- jogadores remotos
const AP=['cls','gender','face','hair','hairColor','skin','app','nome','lvl','unlock'];
function meuVisual(){const G=E.ONLINE_GAME;if(!G)return null;const CH=G.CH||{},v={};for(const k of AP)if(CH[k]!==undefined)v[k]=CH[k];v.equip=G.S&&G.S.equip||CH.equip||{};return v;}
function minhaInfo(){const G=E.ONLINE_GAME,CH=G&&G.CH||{};const vis=meuVisual();
 return{nome:String(CH.nome||O.usuario).slice(0,24),cls:CH.cls||'guardiao',lvl:(G&&G.S&&G.S.lvl)||CH.lvl||1,emJogo:!!G,vis:vis,sig:vis?assinatura(vis):''};}
function assinatura(v){try{const s=JSON.stringify(v);let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return String(h);}catch(e){return '';}}
function aoPresenca(lista){
 const vivos=new Set();
 for(const info of lista){if(!info||!info.u)continue;vivos.add(info.u);let j=O.jogadores.get(info.u);
  if(!j){j={u:info.u,info,heroi:null,cena:null,alvo:null,pos:null,ry:0,st:'idle',k:0,visto:0,rot:null};O.jogadores.set(info.u,j);avisar(info.u,1,info.nome);}
  if(j.info.sig!==info.sig||!info.emJogo)removerHeroi(j);j.info=info;}
 for(const[u,j]of O.jogadores)if(!vivos.has(u)){removerHeroi(j);O.jogadores.delete(u);avisar(u,0,j.info.nome);}
 hud();
}
// Avisos de entrada/saída com espera: quem sai e volta em poucos segundos não gera mensagem.
const avisos=new Map(),anunciados=new Set();
function avisar(u,entrou,nome){clearTimeout(avisos.get(u));avisos.set(u,setTimeout(()=>{avisos.delete(u);const esta=O.jogadores.has(u);if(esta&&!anunciados.has(u)){anunciados.add(u);if(O.usuario)sistema(`${(O.jogadores.get(u).info.nome)||u} (${u}) entrou no mundo.`);}else if(!esta&&anunciados.has(u)){anunciados.delete(u);sistema(`${nome||u} (${u}) saiu.`);}},4000));}
function aoMsg(ev,d){
 if(!d||typeof d!=='object')return;
 if(ev==='p'){const j=O.jogadores.get(d.u);if(!j)return;const ok=[d.x,d.y,d.z,d.r].every(n=>typeof n==='number'&&isFinite(n));if(!ok)return;
  j.alvo={x:d.x,y:d.y,z:d.z};j.ry=d.r;j.st=typeof d.s==='string'?d.s.slice(0,24):'idle';j.k=+d.k||0;j.visto=performance.now();if(!j.pos)j.pos={x:d.x,y:d.y,z:d.z};}
 else if(ev==='c'){const txt=String(d.t||'').slice(0,140).trim();if(!txt)return;const j=O.jogadores.get(d.u);const nome=(j&&j.info.nome)||d.u;linhaChat(nome,txt,d.u);if(j){j.fala=txt;j.falaAte=performance.now()+6000;}}
}
function removerHeroi(j){if(j.heroi&&j.cena){try{j.cena.remove(j.heroi.root);}catch(e){}}j.heroi=null;j.cena=null;if(j.rot){j.rot.remove();j.rot=null;}}
function garantirHeroi(j,G){
 if(j.heroi&&j.cena===G.scene)return true;
 removerHeroi(j);if(!j.info.vis||!E.buildHero)return false;
 if(j.falhou&&j.falhou===j.info.sig)return false;
 try{const h=E.buildHero(Object.assign({},j.info.vis));G.scene.add(h.root);j.heroi=h;j.cena=G.scene;
  if(j.pos)h.root.position.set(j.pos.x,j.pos.y,j.pos.z);}
 catch(e){console.warn('[online] não montou o herói de',j.u,e);j.falhou=j.info.sig;return false;}
 j.rot=document.createElement('div');j.rot.className='onNome';document.body.appendChild(j.rot);return true;
}
let ultimoEnvioPos={x:0,y:0,z:0,r:0,s:'',t:0},ultimaInfo='';
const V3=window.THREE||(window.E&&E.T);let tmpV=null;
function passo(t){
 requestAnimationFrame(passo);
 const G=E.ONLINE_GAME,agora=performance.now(),dt=Math.min(.1,(agora-(passo.u||agora))/1000);passo.u=agora;
 if(!O.rede){return;}
 // minha presença (visual muda quando troca equipamento ou entra/sai de partida)
 if(agora-(passo.info||0)>1500){passo.info=agora;const i=minhaInfo(),s=JSON.stringify([i.sig,i.emJogo,i.lvl,i.nome]);if(s!==ultimaInfo){ultimaInfo=s;O.rede.anunciar(i);}}
 // minha posição: ~6 por segundo andando, 1 a cada 2 s parado
 if(G&&G.hero&&G.hero.root){const p=G.hero.root.position,r=G.hero.root.rotation.y,st=(G.S&&G.S._hst)||'idle',k=(G.S&&G.S._hk)||0,u=ultimoEnvioPos;
  const mudou=Math.abs(p.x-u.x)+Math.abs(p.z-u.z)+Math.abs(p.y-u.y)>.05||Math.abs(r-u.r)>.05||st!==u.s;
  if((mudou&&agora-u.t>160)||agora-u.t>2000){ultimoEnvioPos={x:p.x,y:p.y,z:p.z,r,s:st,t:agora};O.rede.enviar('p',{u:O.usuario,x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),r:+r.toFixed(3),s:st,k:+k.toFixed(2)});}}
 // outros jogadores
 const cam=G&&G.cam,me=G&&G.hero&&G.hero.root.position;
 if(!tmpV&&V3&&V3.Vector3)tmpV=new V3.Vector3();
 for(const j of O.jogadores.values()){
  const ativo=G&&j.info.emJogo&&j.alvo&&agora-j.visto<15000&&me&&Math.hypot(j.alvo.x-me.x,j.alvo.z-me.z)<120;
  if(!ativo){if(j.heroi)removerHeroi(j);continue;}
  if(!garantirHeroi(j,G))continue;
  const a=1-Math.exp(-10*dt),P=j.pos;
  if(Math.hypot(j.alvo.x-P.x,j.alvo.z-P.z)>25){P.x=j.alvo.x;P.y=j.alvo.y;P.z=j.alvo.z;}else{P.x+=(j.alvo.x-P.x)*a;P.y+=(j.alvo.y-P.y)*a;P.z+=(j.alvo.z-P.z)*a;}
  const R=j.heroi.root;R.position.set(P.x,P.y,P.z);let d=j.ry-R.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));R.rotation.y+=d*a;
  try{E.animHero(j.heroi,j.st,t/1000,j.k,11);}catch(e){try{E.animHero(j.heroi,'idle',t/1000,0,11);}catch(e2){}}
  if(cam&&tmpV&&j.rot){tmpV.set(P.x,P.y+2.35,P.z).project(cam);const vis=tmpV.z<1&&Math.abs(tmpV.x)<1.1&&Math.abs(tmpV.y)<1.1;
   j.rot.style.display=vis?'block':'none';if(vis){j.rot.style.left=((tmpV.x+1)/2*innerWidth)+'px';j.rot.style.top=((1-tmpV.y)/2*innerHeight)+'px';
    const fala=j.fala&&agora<j.falaAte?`<span class="fala">${esc(j.fala)}</span>`:'';const html=`${fala}${esc(j.info.nome||j.u)}<small>${esc(j.u)} · nv ${esc(j.info.lvl||1)}</small>`;if(j.rot._h!==html){j.rot._h=html;j.rot.innerHTML=html;}}}
 }
}
requestAnimationFrame(passo);

// ---------------------------------------------------------------- chat (Enter abre, Enter envia, Esc fecha)
const chat=document.createElement('div');chat.id='onChat';chat.innerHTML='<div class="log"></div><div class="dica">Enter: conversar</div><input maxlength="140" placeholder="Mensagem para quem está online…">';document.body.appendChild(chat);
const chatLog=chat.querySelector('.log'),chatIn=chat.querySelector('input');let ultimoChat=0;
function linhaChat(nome,txt,u,sis){const d=document.createElement('div');if(sis){d.className='sis';d.textContent=txt;}else{const b=document.createElement('b');b.textContent=nome+': ';d.appendChild(b);d.appendChild(document.createTextNode(txt));}
 chatLog.appendChild(d);while(chatLog.children.length>8)chatLog.firstChild.remove();setTimeout(()=>{d.style.opacity='.0';},12000);}
function sistema(txt){linhaChat('',txt,null,true);}
O.linhaChat=linhaChat;
function chatAtivo(){return !!(O.rede&&E.ONLINE_GAME);}
function abrirChat(){chat.classList.add('aberto');chatIn.focus();}
function fecharChat(){chat.classList.remove('aberto');chatIn.value='';chatIn.blur();}
addEventListener('keydown',e=>{
 chat.style.display=chatAtivo()?'block':'none';
 if(e.key!=='Enter'||!chatAtivo()||document.activeElement===chatIn)return;
 if(/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||''))return;
 const G=E.ONLINE_GAME;if(G&&G.S&&G.S.dead)return;   // Enter revive o herói morto
 e.preventDefault();e.stopImmediatePropagation();abrirChat();
},true);
chatIn.addEventListener('keydown',e=>{e.stopPropagation();
 if(e.key==='Escape'){e.preventDefault();fecharChat();return;}
 if(e.key!=='Enter')return;e.preventDefault();const txt=chatIn.value.trim().slice(0,140);
 if(txt&&O.rede&&performance.now()-ultimoChat>700){ultimoChat=performance.now();O.rede.enviar('c',{u:O.usuario,t:txt});linhaChat(minhaInfo().nome,txt,O.usuario);
}
 fecharChat();});
chatIn.addEventListener('keyup',e=>e.stopPropagation());
setInterval(()=>{chat.style.display=chatAtivo()?'block':'none';},500);

// ---------------------------------------------------------------- início
async function ligarOnline(usuario,token){
 O.usuario=usuario;O.token=token;hud('', 'conectando');
 try{O.rede=TESTE_WS?redeTeste():await redeSupabase();}
 catch(e){console.warn('[online] tempo real indisponível',e);hud('erro','tempo real indisponível');}
 hud();
 ultimoEnvio=JSON.stringify(coletar());
 if(ls.get(K_PEND)){ultimoEnvio=null;enviar('pendente');}
 setInterval(()=>{if(O.usuario&&JSON.stringify(coletar())!==ultimoEnvio)enviar('periodico');},20000);
}
async function iniciar(){
 if(!O.configurado){hud();return;}
 const s=sessao();
 if(!s||!s.token){abrirTela('criar');return;}
 hud('', 'conectando');
 let r;
 try{r=await rpc('lendas_carregar',{p_token:s.token});}
 catch(e){O.usuario=s.usuario;hud('erro','sem conexão · jogando offline');return;}
 if(!r||!r.ok){ls.del(K_SESS);abrirTela('entrar',r&&r.erro==='sessao'?'Sua sessão expirou. Entre de novo.':(r&&r.erro)||'');return;}
 const dono=ls.get(K_DONO),verLocal=+ls.get(K_VER)||0;
 // outro aparelho salvou algo mais novo: traz e recarrega uma vez
 if((dono!==r.usuario||r.versao>verLocal)&&!ls.get(K_PEND)&&r.dados&&Object.keys(r.dados).length&&!sessionStorage.getItem('lendas_online_recarregou')){
  aplicar(r.dados);ls.set(K_VER,String(r.versao));ls.set(K_DONO,r.usuario);sessionStorage.setItem('lendas_online_recarregou','1');location.reload();return;}
 sessionStorage.removeItem('lendas_online_recarregou');
 ls.set(K_DONO,r.usuario);
 await ligarOnline(r.usuario,s.token);
}
O.iniciar=iniciar;O.abrirTela=abrirTela;
iniciar();
})();
