// Turbo (parte do Tudo em Um): congela abas paradas, bloqueia rastreadores, fecha duplicadas.
//
// CONGELAR (padrão) x DESCARTAR:
// - Descartar (chrome.tabs.discard, o que o Chrome faz na "Economia de memória") joga a página fora: ao voltar, ela recarrega.
// - Congelar (Page.setWebLifecycleState "frozen") para todo o JavaScript, timers e rede da aba, mas a página fica na memória
//   do jeito que estava. Quando você clica na aba ela volta na hora, no mesmo ponto, sem recarregar
//   (o próprio Chrome descongela a aba ao ficar visível; testado no Chrome 159).
// Descartar só acontece numa emergência de RAM (memória quase acabando), e nunca em abas da lista de proteção nem com som.
export const PADRAO = {
  suspenderAtivo: false,       // congelar sozinho: a pessoa liga se quiser
  minutos: 30,                 // (antigo) minutos para descartar; não é mais usado
  minutosCongelar: 3,
  protegerSom: true,
  protegerFixadas: false,      // congelar não perde nada, então fixadas também podem
  bloquearRastreadores: true,
  emergenciaRam: false,        // com a RAM quase no fim, descarta a aba congelada mais antiga
  pausadoAte: 0,
  listaBranca: ["open.spotify.com", "music.youtube.com", "soundcloud.com", "meet.google.com", "web.whatsapp.com"],
  modoAbleton: false,          // congela tudo menos as abas de música, sem esperar
  sitesMusica: ["open.spotify.com", "music.youtube.com", "soundcloud.com", "bandcamp.com", "beatport.com", "mixcloud.com", "tidal.com", "deezer.com"],
  totalSuspensas: 0,
  versaoTurbo: 2
};
const EMERGENCIA = 0.06; // fração da RAM livre abaixo da qual descarta

export async function config() {
  const c = await chrome.storage.local.get(PADRAO);
  return { ...PADRAO, ...c };
}

export function dominio(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
}

function protegidoPorLista(url, lista) {
  const d = dominio(url);
  return lista.some(item => d === item || d.endsWith("." + item));
}

// Diz se a aba pode ser congelada e, se não puder, por quê
export function motivoParaNaoSuspender(tab, c) {
  if (tab.active) return "aba em uso";
  if (tab.discarded) return "descartada (vai recarregar ao abrir)";
  if (tab.frozen) return "já congelada";
  if (!/^https?:/.test(tab.url || "")) return "página do Chrome";
  if ((c.protegerSom || c.modoAbleton) && tab.audible) return "tocando som";
  if (c.modoAbleton && protegidoPorLista(tab.url, c.sitesMusica || PADRAO.sitesMusica)) return "site de música (modo Ableton)";
  if (c.protegerFixadas && !c.modoAbleton && tab.pinned) return "aba fixada";
  if (protegidoPorLista(tab.url, c.listaBranca)) return "site na lista de nunca congelar";
  return null;
}

// Abas congeladas por nós. O Chrome não marca tab.frozen nesse caso; a aba descongela sozinha quando fica visível.
async function congeladas() { const { congeladas = [] } = await chrome.storage.session.get("congeladas"); return new Set(congeladas); }
async function gravarCongeladas(s) { await chrome.storage.session.set({ congeladas: [...s] }); }
// Chamado ao trocar de aba: a nova descongela sozinha; a anterior começa a contar o tempo escondida.
export async function trocouAba(tabId, anterior) {
  const s = await congeladas(); if (s.delete(tabId)) await gravarCongeladas(s);
  const { ocultas = {} } = await chrome.storage.session.get("ocultas"); const agora = Date.now();
  ocultas[tabId] = agora; if (anterior != null) ocultas[anterior] = agora;
  await chrome.storage.session.set({ ocultas });
}
async function abasComEstado(filtro = {}) {
  const abas = await chrome.tabs.query(filtro); const s = await congeladas(); let mudou = false;
  if (!filtro.currentWindow) { const vivas = new Set(abas.map(t => t.id)); for (const id of s) if (!vivas.has(id)) { s.delete(id); mudou = true; } }
  for (const t of abas) {
    if ((t.active || t.discarded) && s.has(t.id)) { s.delete(t.id); mudou = true; }
    if (s.has(t.id)) t.frozen = true;
  }
  if (mudou) await gravarCongeladas(s);
  // Desde quando cada aba está escondida (a ativa é "agora"). Aba nova na lista começa a contar agora.
  const { ocultas = {} } = await chrome.storage.session.get("ocultas"); const agora = Date.now(), novo = {};
  for (const t of abas) { novo[t.id] = t.active ? agora : (ocultas[t.id] || agora); t.ocultaDesde = novo[t.id]; }
  if (filtro.currentWindow) Object.assign(ocultas, novo); 
  await chrome.storage.session.set({ ocultas: filtro.currentWindow ? ocultas : novo });
  return abas;
}

// Congela pelo protocolo de depuração: liga, congela e solta em seguida (a aba continua congelada).
async function congelarIds(ids) {
  let n = 0; const ok = [];
  for (const tabId of ids) {
    const alvo = { tabId };
    try {
      await chrome.debugger.attach(alvo, "1.3");
      try { await chrome.debugger.sendCommand(alvo, "Page.setWebLifecycleState", { state: "frozen" }); n++; ok.push(tabId); }
      finally { await chrome.debugger.detach(alvo).catch(() => {}); }
    } catch (e) { /* aba fechada, DevTools aberto nela ou página protegida */ }
  }
  if (ok.length) { const s = await congeladas(); ok.forEach(id => s.add(id)); await gravarCongeladas(s); }
  if (n) {
    const { totalSuspensas = 0 } = await chrome.storage.local.get("totalSuspensas");
    await chrome.storage.local.set({ totalSuspensas: totalSuspensas + n });
  }
  return n;
}

// Acorda sem abrir a aba. Recomeça a contagem, senão a próxima passada (1 min) congelaria tudo de novo.
async function descongelarIds(ids) {
  const ok = [];
  for (const tabId of ids) {
    const alvo = { tabId };
    try {
      await chrome.debugger.attach(alvo, "1.3");
      try { await chrome.debugger.sendCommand(alvo, "Page.setWebLifecycleState", { state: "active" }); ok.push(tabId); }
      finally { await chrome.debugger.detach(alvo).catch(() => {}); }
    } catch (e) { /* aba fechada ou DevTools aberto nela */ }
  }
  if (ok.length) {
    const s = await congeladas(); ok.forEach(id => s.delete(id)); await gravarCongeladas(s);
    const { ocultas = {} } = await chrome.storage.session.get("ocultas");
    for (const id of ok) ocultas[id] = Date.now();
    await chrome.storage.session.set({ ocultas });
  }
  return ok.length;
}

// Congelar ou acordar uma aba pelo painel. O pedido na mão vale mesmo para site protegido; só não vale
// para a aba aberta na tela, página do Chrome, descartada ou aba que a extensão está usando.
export async function congelarAba(tabId) {
  const t = await chrome.tabs.get(tabId);
  if (t.active || t.discarded || !/^https?:/.test(t.url || "")) return false;
  const ok = (await congelarIds([tabId])) > 0; await atualizarBadge(); return ok;
}
export async function descongelarAba(tabId) { const n = await descongelarIds([tabId]); await atualizarBadge(); return n > 0; }
export async function descongelarTodas() {
  const abas = await abasComEstado();
  const n = await descongelarIds(abas.filter(t => t.frozen && !t.discarded).map(t => t.id));
  await atualizarBadge(); return n;
}

// Modo Ableton: ligar já congela tudo (menos música e a lista de nunca congelar); desligar volta às regras normais.
export async function modoAbleton(ligado) {
  await chrome.storage.local.set(ligado ? { modoAbleton: true, pausadoAte: 0 } : { modoAbleton: false });
  return ligado ? suspenderOutras(false) : 0;
}

export async function painelAbas() {
  const c = await config();
  const abas = await abasComEstado();
  const agora = Date.now();
  const linhas = abas.map(t => {
    return {
      id: t.id, windowId: t.windowId, titulo: t.title || t.url || "", dominio: dominio(t.url), icone: t.favIconUrl || "",
      ativa: !!t.active, som: !!t.audible,
      estado: t.discarded ? "descartada" : t.active ? "na tela" : t.frozen ? "congelada" : "acordada",
      motivo: motivoParaNaoSuspender(t, c), minutos: t.active ? 0 : Math.floor((agora - t.ocultaDesde) / 60000)
    };
  });
  return linhas.sort((a, b) => b.minutos - a.minutos);
}

export async function suspender(tab) { return (await congelarIds([tab.id])) > 0; }

// Último recurso, só com a RAM quase no fim: descarta a aba congelada usada há mais tempo.
async function emergencia(c, abas) {
  if (!c.emergenciaRam) return;
  let m; try { m = await chrome.system.memory.getInfo(); } catch { return; }
  if (m.availableCapacity / m.capacity > EMERGENCIA) return;
  const alvo = abas
    .filter(t => !t.active && !t.discarded && !t.audible && !t.pinned && /^https?:/.test(t.url || "") && !protegidoPorLista(t.url, c.listaBranca))
    .sort((a, b) => (!!b.frozen - !!a.frozen) || ((a.lastAccessed || 0) - (b.lastAccessed || 0)))[0];
  if (alvo) { try { await chrome.tabs.discard(alvo.id); } catch {} }
}

export async function verificarAbas() {
  const c = await config();
  const abas = await abasComEstado();
  await emergencia(c, abas);
  if ((c.suspenderAtivo || c.modoAbleton) && Date.now() >= c.pausadoAte) {
    const limite = c.modoAbleton ? 0 : (c.minutosCongelar || 3) * 60 * 1000;
    const ids = abas.filter(t => !motivoParaNaoSuspender(t, c) && t.status !== "loading" && Date.now() - t.ocultaDesde >= limite).map(t => t.id);
    if (ids.length) await congelarIds(ids);
  }
  await atualizarBadge();
}

export async function suspenderOutras(somenteJanela) {
  const c = await config();
  const filtro = somenteJanela ? { currentWindow: true } : {};
  const abas = await abasComEstado(filtro);
  const n = await congelarIds(abas.filter(t => !motivoParaNaoSuspender(t, c)).map(t => t.id));
  await atualizarBadge();
  return n;
}

function normalizarUrl(url) {
  try { const u = new URL(url); u.hash = ""; return u.href; } catch { return url; }
}

// porJanela: a mesma página aberta em duas janelas continua nas duas; só fecha as repetidas dentro de cada janela.
export async function fecharDuplicadas(porJanela = false) {
  const abas = await chrome.tabs.query({});
  const grupos = new Map();
  for (const t of abas) {
    if (!/^https?:/.test(t.url || "")) continue;
    const k = (porJanela ? t.windowId + " " : "") + normalizarUrl(t.url);
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(t);
  }
  const fechar = [];
  for (const lista of grupos.values()) {
    if (lista.length < 2) continue;
    // fica a aba ativa, senão a fixada, senão a usada mais recentemente
    lista.sort((a, b) => (b.active - a.active) || (b.pinned - a.pinned) || (b.audible - a.audible) || ((b.lastAccessed || 0) - (a.lastAccessed || 0)));
    for (const t of lista.slice(1)) if (!t.pinned && !t.audible) fechar.push(t.id);
  }
  if (fechar.length) await chrome.tabs.remove(fechar);
  return fechar.length;
}

export async function atualizarBadge() {
  const abas = await abasComEstado();
  const n = abas.filter(t => t.frozen && !t.active).length;
  await chrome.action.setBadgeBackgroundColor({ color: "#1565c0" });
  await chrome.action.setBadgeText({ text: n ? String(n) : "" });
}

export async function aplicarBloqueio() {
  const c = await config();
  await chrome.declarativeNetRequest.updateEnabledRulesets(
    c.bloquearRastreadores ? { enableRulesetIds: ["rastreadores"] } : { disableRulesetIds: ["rastreadores"] }
  );
}

export async function alternarListaBranca(url) {
  const d = dominio(url);
  if (!d) return null;
  const c = await config();
  let lista = c.listaBranca;
  const protegido = lista.includes(d);
  lista = protegido ? lista.filter(x => x !== d) : [...lista, d];
  await chrome.storage.local.set({ listaBranca: lista });
  return !protegido;
}
