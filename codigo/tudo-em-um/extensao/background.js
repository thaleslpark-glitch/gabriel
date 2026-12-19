import * as T from './turbo-bg.js';
async function iniciar() {
  await T.aplicarBloqueio();
  chrome.alarms.create('verificar', { periodInMinutes: 1 });
  await T.atualizarBadge();
}
chrome.runtime.onInstalled.addListener(async () => {
  const atual = await chrome.storage.local.get(Object.keys(T.PADRAO));
  await chrome.storage.local.set({ ...T.PADRAO, ...atual });
  await iniciar();
});
chrome.runtime.onStartup.addListener(iniciar);
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'verificar') T.verificarAbas(); });
chrome.tabs.onUpdated.addListener((id, info) => { if ('discarded' in info || 'frozen' in info) T.atualizarBadge(); });
chrome.tabs.onActivated.addListener(({ tabId }) => T.trocouAba(tabId).then(T.atualizarBadge).catch(() => {}));
chrome.tabs.onRemoved.addListener(() => T.atualizarBadge());
chrome.commands.onCommand.addListener(cmd => {
  if (cmd === 'suspender-outras') T.suspenderOutras(true);
  if (cmd === 'modo-ableton') T.config().then(c => T.modoAbleton(!c.modoAbleton));
});
chrome.storage.onChanged.addListener(m => { if (m.bloquearRastreadores) T.aplicarBloqueio(); });
async function responder(m) {
  switch (m.cmd) {
    case 'suspenderOutras': return { n: await T.suspenderOutras(m.somenteJanela) };
    case 'fecharDuplicadas': return { n: await T.fecharDuplicadas(!!m.porJanela) };
    case 'painelAbas': return { abas: await T.painelAbas() };
    case 'congelarAba': return { ok: await T.congelarAba(m.tabId) };
    case 'descongelarAba': return { ok: await T.descongelarAba(m.tabId) };
    case 'descongelarTodas': return { n: await T.descongelarTodas() };
    case 'modoAbleton': return { n: await T.modoAbleton(!!m.ligado) };
    case 'alternarListaBranca': return { protegido: await T.alternarListaBranca(m.url) };
    default: return { erro: 'comando desconhecido' };
  }
}
chrome.runtime.onMessage.addListener((m, quem, enviar) => { responder(m).then(enviar, e => enviar({ erro: e.message })); return true; });
