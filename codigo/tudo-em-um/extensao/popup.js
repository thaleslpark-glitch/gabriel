const $ = id => document.getElementById(id);
let iniciado = false;
const enviar = msg => chrome.runtime.sendMessage(msg);
let abaAtual = null;

async function initTurbo(tab) {
  if (iniciado) return;
  iniciado = true;
  abaAtual = tab;
  ligar();
  await carregarConfig();
  await carregarNumeros();
}

function dominio(url) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } }
function aviso(txt) { $("aviso").textContent = txt; }

async function carregarNumeros() {
  const abas = await chrome.tabs.query({});
  $("nAbas").textContent = abas.length;
  const { congeladas = [] } = await chrome.storage.session.get("congeladas");
  $("nSuspensas").textContent = abas.filter(t => !t.active && (t.frozen || congeladas.includes(t.id))).length;
  try {
    const m = await chrome.system.memory.getInfo();
    const usado = 1 - m.availableCapacity / m.capacity;
    const gb = x => (x / 1024 ** 3).toFixed(1).replace(".", ",");
    $("barraMem").style.width = Math.round(usado * 100) + "%";
    $("barraMem").classList.toggle("alta", usado > 0.85);
    $("txtMem").textContent = `Memória do PC: ${gb(m.capacity - m.availableCapacity)} de ${gb(m.capacity)} GB em uso (${Math.round(usado * 100)}%)`;
  } catch {}
}

async function carregarConfig() {
  const c = await chrome.storage.local.get(null);
  for (const k of ["suspenderAtivo", "protegerSom", "protegerFixadas", "bloquearRastreadores", "emergenciaRam"]) $(k).checked = !!c[k];
  $("minutosCongelar").value = String(c.minutosCongelar || 3);
  $("total").textContent = c.totalSuspensas || 0;
  const pausado = (c.pausadoAte || 0) > Date.now();
  $("btPausar").textContent = pausado
    ? `▶ Retomar (pausado até ${new Date(c.pausadoAte).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })})`
    : "⏸ Pausar congelamento por 1 hora";
  $("btPausar").classList.toggle("ativo", pausado);

  $("btAbleton").textContent = c.modoAbleton ? "🎛 Modo Ableton: LIGADO" : "🎛 Modo Ableton: desligado";
  $("btAbleton").classList.toggle("ativo", !!c.modoAbleton);

  const lista = c.listaBranca || [];
  listar("listaBranca", lista);
  listar("sitesMusica", c.sitesMusica || []);
  const d = /^https?:/.test(abaAtual?.url || "") ? dominio(abaAtual.url) : "";
  const protegido = d && lista.some(i => d === i || d.endsWith("." + i));
  $("btSite").textContent = protegido ? `🛡️ ${d} nunca é congelado (clique para tirar)` : `🛡️ Nunca congelar ${d || "este site"}`;
  $("btSite").classList.toggle("ativo", !!protegido);
  $("btSite").disabled = !d;
}

// Lista de sites com ✕ para tirar (a chave é a mesma do storage)
function listar(chave, lista) {
  $(chave).replaceChildren(...lista.map(d => {
    const li = document.createElement("li"); li.textContent = d;
    const x = document.createElement("button"); x.textContent = "✕"; x.title = "Remover " + d;
    x.onclick = async () => { await chrome.storage.local.set({ [chave]: lista.filter(i => i !== d) }); carregarConfig(); };
    li.append(x); return li;
  }));
}
function ligarForm(form, campo, chave) {
  $(form).onsubmit = async e => {
    e.preventDefault();
    let v = $(campo).value.trim().toLowerCase();
    v = dominio(v.includes("://") ? v : "https://" + v);
    if (!v) return aviso("Escreva um site, por exemplo beatport.com.");
    const { [chave]: lista = [] } = await chrome.storage.local.get(chave);
    if (!lista.includes(v)) await chrome.storage.local.set({ [chave]: [...lista, v] });
    $(campo).value = "";
    carregarConfig();
  };
}

const tempo = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h`;
async function carregarPainel() {
  const { abas = [] } = (await enviar({ cmd: "painelAbas" })) || {};
  $("listaAbas").replaceChildren(...abas.map(linhaAba));
}
function linhaAba(a) {
  const li = document.createElement("li"); li.className = a.estado === "congelada" ? "fria" : "";
  const nome = document.createElement("button"); nome.className = "link nome"; nome.textContent = a.titulo; nome.title = a.titulo + "\n" + a.dominio;
  nome.onclick = async () => { await chrome.tabs.update(a.id, { active: true }); await chrome.windows.update(a.windowId, { focused: true }); };
  const est = document.createElement("span"); est.className = "muted";
  est.textContent = (a.som ? "🔊 " : "") + a.estado + (a.estado === "acordada" && a.minutos ? ` há ${tempo(a.minutos)}` : "");
  if (a.motivo && a.estado === "acordada") est.title = "Não congela sozinha: " + a.motivo;
  const bt = document.createElement("button"); bt.className = "icon";
  const fria = a.estado === "congelada";
  bt.textContent = fria ? "☀️" : "❄️"; bt.title = fria ? "Descongelar" : "Congelar agora"; bt.disabled = !fria && a.estado !== "acordada";
  bt.onclick = async () => {
    const { ok } = await enviar({ cmd: fria ? "descongelarAba" : "congelarAba", tabId: a.id });
    if (!ok) aviso("O Chrome não deixou mudar esta aba (DevTools aberto nela ou página protegida).");
    carregarPainel(); carregarNumeros();
  };
  const x = document.createElement("button"); x.className = "icon"; x.textContent = "✕"; x.title = "Fechar a aba"; x.disabled = a.ativa;
  x.onclick = async () => { await chrome.tabs.remove(a.id); carregarPainel(); carregarNumeros(); };
  li.append(nome, est, bt, x);
  return li;
}

function ligar() {
for (const k of ["suspenderAtivo", "protegerSom", "protegerFixadas", "bloquearRastreadores", "emergenciaRam"]) {
  $(k).addEventListener("change", e => chrome.storage.local.set({ [k]: e.target.checked }));
}
$("minutosCongelar").addEventListener("change", e => chrome.storage.local.set({ minutosCongelar: Number(e.target.value) }));

$("btSuspender").onclick = async () => {
  const { n } = await enviar({ cmd: "suspenderOutras", somenteJanela: false });
  aviso(n ? `${n} aba(s) congelada(s). Ao clicar, voltam no mesmo ponto, sem recarregar.` : "Nenhuma aba para congelar (as com som ou protegidas ficam).");
  carregarNumeros();
};
for (const [id, porJanela] of [["btDupJanela", true], ["btDuplicadas", false]]) $(id).onclick = async () => {
  const { n } = await enviar({ cmd: "fecharDuplicadas", porJanela });
  aviso(n ? `${n} aba(s) duplicada(s) fechada(s).` : "Nenhuma aba duplicada.");
  carregarNumeros();
};
$("btSite").onclick = async () => {
  const { protegido } = await enviar({ cmd: "alternarListaBranca", url: abaAtual.url });
  aviso(protegido ? "Este site não será mais congelado." : "Este site voltou a poder ser congelado.");
  carregarConfig();
};
$("btPausar").onclick = async () => {
  const { pausadoAte = 0 } = await chrome.storage.local.get("pausadoAte");
  await chrome.storage.local.set({ pausadoAte: pausadoAte > Date.now() ? 0 : Date.now() + 3600 * 1000 });
  carregarConfig();
};
ligarForm("formSite", "novoSite", "listaBranca");
ligarForm("formMusica", "novoMusica", "sitesMusica");
$("painelMem").addEventListener("toggle", () => { if ($("painelMem").open) carregarPainel(); });
$("btDescongelar").onclick = async () => {
  const { modoAbleton } = await chrome.storage.local.get("modoAbleton");
  if (modoAbleton) await enviar({ cmd: "modoAbleton", ligado: false });
  const { n } = await enviar({ cmd: "descongelarTodas" });
  aviso((n ? `${n} aba(s) descongelada(s).` : "Nenhuma aba congelada.") + (modoAbleton ? " Modo Ableton desligado." : ""));
  carregarConfig(); carregarNumeros(); if ($("painelMem").open) carregarPainel();
};
$("btAbleton").onclick = async () => {
  const { modoAbleton } = await chrome.storage.local.get("modoAbleton");
  const { n } = await enviar({ cmd: "modoAbleton", ligado: !modoAbleton });
  aviso(modoAbleton ? "Modo Ableton desligado: voltam as regras normais." : `Modo Ableton ligado: ${n} aba(s) congelada(s). Ficam as de música, as com som e a lista de nunca congelar.`);
  carregarConfig(); carregarNumeros(); if ($("painelMem").open) carregarPainel();
};
$("btEconomia").onclick = () => chrome.tabs.create({ url: "chrome://settings/performance" });

}

chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => initTurbo(tab));
