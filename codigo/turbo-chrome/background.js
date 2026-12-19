// Turbo Chrome — service worker
const PADRAO = {
  suspenderAtivo: true,
  minutos: 30,
  protegerSom: true,
  protegerFixadas: true,
  bloquearRastreadores: true,
  pausadoAte: 0,
  listaBranca: ["open.spotify.com", "music.youtube.com", "soundcloud.com", "meet.google.com"],
  totalSuspensas: 0
};

async function config() {
  const c = await chrome.storage.local.get(PADRAO);
  return { ...PADRAO, ...c };
}

function dominio(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
}

function protegidoPorLista(url, lista) {
  const d = dominio(url);
  return lista.some(item => d === item || d.endsWith("." + item));
}

// Diz se a aba pode ser suspensa e, se não puder, por quê
function motivoParaNaoSuspender(tab, c) {
  if (tab.active) return "aba em uso";
  if (tab.discarded) return "já suspensa";
  if (!/^https?:/.test(tab.url || "")) return "página do Chrome";
  if (c.protegerSom && tab.audible) return "tocando som";
  if (c.protegerFixadas && tab.pinned) return "aba fixada";
  if (tab.autoDiscardable === false) return "o site pediu para não suspender";
  if (protegidoPorLista(tab.url, c.listaBranca)) return "site na lista de nunca suspender";
  return null;
}

async function suspender(tab) {
  try {
    const r = await chrome.tabs.discard(tab.id);
    if (r) {
      const { totalSuspensas = 0 } = await chrome.storage.local.get("totalSuspensas");
      await chrome.storage.local.set({ totalSuspensas: totalSuspensas + 1 });
      return true;
    }
  } catch (e) { /* aba fechada ou não pode ser descartada */ }
  return false;
}

async function verificarAbas() {
  const c = await config();
  await atualizarBadge();
  if (!c.suspenderAtivo || Date.now() < c.pausadoAte) return;
  const limite = c.minutos * 60 * 1000;
  const abas = await chrome.tabs.query({});
  for (const tab of abas) {
    if (motivoParaNaoSuspender(tab, c)) continue;
    if (tab.status === "loading") continue;
    const ultimo = tab.lastAccessed || Date.now();
    if (Date.now() - ultimo >= limite) await suspender(tab);
  }
  await atualizarBadge();
}

async function suspenderOutras(somenteJanela) {
  const c = await config();
  const filtro = somenteJanela ? { currentWindow: true } : {};
  const abas = await chrome.tabs.query(filtro);
  let n = 0;
  for (const tab of abas) {
    if (!motivoParaNaoSuspender(tab, c) && await suspender(tab)) n++;
  }
  await atualizarBadge();
  return n;
}

function normalizarUrl(url) {
  try { const u = new URL(url); u.hash = ""; return u.href; } catch { return url; }
}

async function fecharDuplicadas() {
  const abas = await chrome.tabs.query({});
  const grupos = new Map();
  for (const t of abas) {
    if (!/^https?:/.test(t.url || "")) continue;
    const k = normalizarUrl(t.url);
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

async function atualizarBadge() {
  const abas = await chrome.tabs.query({});
  const n = abas.filter(t => t.discarded).length;
  await chrome.action.setBadgeBackgroundColor({ color: "#2e7d32" });
  await chrome.action.setBadgeText({ text: n ? String(n) : "" });
}

async function aplicarBloqueio() {
  const c = await config();
  await chrome.declarativeNetRequest.updateEnabledRulesets(
    c.bloquearRastreadores ? { enableRulesetIds: ["rastreadores"] } : { disableRulesetIds: ["rastreadores"] }
  );
}

async function alternarListaBranca(url) {
  const d = dominio(url);
  if (!d) return null;
  const c = await config();
  let lista = c.listaBranca;
  const protegido = lista.includes(d);
  lista = protegido ? lista.filter(x => x !== d) : [...lista, d];
  await chrome.storage.local.set({ listaBranca: lista });
  return !protegido;
}

function criarMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "suspender-esta", title: "Suspender esta aba", contexts: ["page", "action"] });
    chrome.contextMenus.create({ id: "suspender-outras", title: "Suspender as outras abas desta janela", contexts: ["page", "action"] });
    chrome.contextMenus.create({ id: "nunca-suspender", title: "Nunca suspender este site (liga/desliga)", contexts: ["page", "action"] });
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  const atual = await chrome.storage.local.get(null);
  await chrome.storage.local.set({ ...PADRAO, ...atual });
  criarMenus();
  await aplicarBloqueio();
  chrome.alarms.create("verificar", { periodInMinutes: 1 });
  atualizarBadge();
});

chrome.runtime.onStartup.addListener(async () => {
  criarMenus();
  await aplicarBloqueio();
  chrome.alarms.create("verificar", { periodInMinutes: 1 });
  atualizarBadge();
});

chrome.alarms.onAlarm.addListener(a => { if (a.name === "verificar") verificarAbas(); });

chrome.tabs.onUpdated.addListener((id, info) => { if ("discarded" in info) atualizarBadge(); });
chrome.tabs.onRemoved.addListener(() => atualizarBadge());

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "suspender-esta" && tab) {
    // não dá para descartar a aba ativa: muda para outra antes
    const outras = await chrome.tabs.query({ windowId: tab.windowId });
    const destino = outras.filter(t => t.id !== tab.id).sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))[0];
    if (destino) { await chrome.tabs.update(destino.id, { active: true }); }
    else { await chrome.tabs.create({ windowId: tab.windowId }); }
    await suspender(tab);
    atualizarBadge();
  } else if (info.menuItemId === "suspender-outras") {
    await suspenderOutras(true);
  } else if (info.menuItemId === "nunca-suspender" && tab) {
    await alternarListaBranca(tab.url);
  }
});

chrome.commands.onCommand.addListener(cmd => { if (cmd === "suspender-outras") suspenderOutras(true); });

chrome.storage.onChanged.addListener(changes => {
  if (changes.bloquearRastreadores) aplicarBloqueio();
});

chrome.runtime.onMessage.addListener((msg, sender, responder) => {
  (async () => {
    switch (msg.cmd) {
      case "suspenderOutras": return responder({ n: await suspenderOutras(msg.somenteJanela) });
      case "fecharDuplicadas": return responder({ n: await fecharDuplicadas() });
      case "alternarListaBranca": return responder({ protegido: await alternarListaBranca(msg.url) });
      case "limparCache":
        await chrome.browsingData.remove({ since: 0 }, { cache: true });
        return responder({ ok: true });
      case "motivo": {
        const c = await config();
        const tab = await chrome.tabs.get(msg.tabId);
        return responder({ motivo: motivoParaNaoSuspender({ ...tab, active: false }, c) });
      }
      default: return responder({ erro: "comando desconhecido" });
    }
  })();
  return true;
});
