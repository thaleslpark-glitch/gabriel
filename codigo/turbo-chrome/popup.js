const $ = id => document.getElementById(id);
const enviar = msg => chrome.runtime.sendMessage(msg);
let abaAtual = null;

function dominio(url) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } }
function aviso(txt) { $("aviso").textContent = txt; }

async function carregarNumeros() {
  const abas = await chrome.tabs.query({});
  $("nAbas").textContent = abas.length;
  $("nSuspensas").textContent = abas.filter(t => t.discarded).length;
  try {
    const r = await chrome.declarativeNetRequest.getMatchedRules({ tabId: abaAtual.id });
    $("nBloq").textContent = r.rulesMatchedInfo.length;
  } catch { $("nBloq").textContent = "–"; }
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
  for (const k of ["suspenderAtivo", "protegerSom", "protegerFixadas", "bloquearRastreadores"]) $(k).checked = !!c[k];
  $("minutos").value = String(c.minutos || 30);
  $("total").textContent = c.totalSuspensas || 0;
  const pausado = (c.pausadoAte || 0) > Date.now();
  $("btPausar").textContent = pausado
    ? `▶ Retomar (pausado até ${new Date(c.pausadoAte).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })})`
    : "⏸ Pausar suspensão por 1 hora";
  $("btPausar").classList.toggle("ativo", pausado);

  const lista = c.listaBranca || [];
  $("listaBranca").innerHTML = "";
  for (const d of lista) {
    const li = document.createElement("li");
    li.textContent = d;
    const x = document.createElement("button");
    x.textContent = "✕"; x.title = "Remover";
    x.onclick = async () => { await chrome.storage.local.set({ listaBranca: lista.filter(i => i !== d) }); carregarConfig(); };
    li.appendChild(x);
    $("listaBranca").appendChild(li);
  }
  const d = /^https?:/.test(abaAtual?.url || "") ? dominio(abaAtual.url) : "";
  const protegido = d && lista.some(i => d === i || d.endsWith("." + i));
  $("btSite").textContent = protegido ? `🛡️ ${d} nunca é suspenso (clique para tirar)` : `🛡️ Nunca suspender ${d || "este site"}`;
  $("btSite").classList.toggle("ativo", !!protegido);
  $("btSite").disabled = !d;
}

for (const k of ["suspenderAtivo", "protegerSom", "protegerFixadas", "bloquearRastreadores"]) {
  $(k).addEventListener("change", e => chrome.storage.local.set({ [k]: e.target.checked }));
}
$("minutos").addEventListener("change", e => chrome.storage.local.set({ minutos: Number(e.target.value) }));

$("btSuspender").onclick = async () => {
  const { n } = await enviar({ cmd: "suspenderOutras", somenteJanela: false });
  aviso(n ? `${n} aba(s) suspensa(s). Elas voltam quando você clicar nelas.` : "Nenhuma aba para suspender (as com som, fixadas ou protegidas ficam).");
  carregarNumeros();
};
$("btDuplicadas").onclick = async () => {
  const { n } = await enviar({ cmd: "fecharDuplicadas" });
  aviso(n ? `${n} aba(s) duplicada(s) fechada(s).` : "Nenhuma aba duplicada.");
  carregarNumeros();
};
$("btSite").onclick = async () => {
  const { protegido } = await enviar({ cmd: "alternarListaBranca", url: abaAtual.url });
  aviso(protegido ? "Este site não será mais suspenso." : "Este site voltou a poder ser suspenso.");
  carregarConfig();
};
$("btPausar").onclick = async () => {
  const { pausadoAte = 0 } = await chrome.storage.local.get("pausadoAte");
  await chrome.storage.local.set({ pausadoAte: pausadoAte > Date.now() ? 0 : Date.now() + 3600 * 1000 });
  carregarConfig();
};
$("formSite").onsubmit = async e => {
  e.preventDefault();
  let v = $("novoSite").value.trim().toLowerCase();
  v = dominio(v.includes("://") ? v : "https://" + v);
  if (!v) return;
  const { listaBranca = [] } = await chrome.storage.local.get("listaBranca");
  if (!listaBranca.includes(v)) await chrome.storage.local.set({ listaBranca: [...listaBranca, v] });
  $("novoSite").value = "";
  carregarConfig();
};
$("btCache").onclick = async () => {
  $("btCache").disabled = true;
  await enviar({ cmd: "limparCache" });
  $("btCache").disabled = false;
  aviso("Cache limpo.");
};
$("btEconomia").onclick = () => chrome.tabs.create({ url: "chrome://settings/performance" });

(async () => {
  [abaAtual] = await chrome.tabs.query({ active: true, currentWindow: true });
  await carregarConfig();
  await carregarNumeros();
})();
