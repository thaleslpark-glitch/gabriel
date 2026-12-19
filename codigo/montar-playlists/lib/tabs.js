// Roda funções dentro de uma aba do site (YouTube/SoundCloud), usando a sessão já logada.

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function waitComplete(tabId, timeout = 30000) {
  return new Promise((resolve) => {
    const t = setTimeout(done, timeout);
    function done() { clearTimeout(t); chrome.tabs.onUpdated.removeListener(fn); resolve(); }
    function fn(id, info) { if (id === tabId && info.status === 'complete') done(); }
    chrome.tabs.onUpdated.addListener(fn);
    chrome.tabs.get(tabId).then((tab) => { if (tab.status === 'complete') done(); }).catch(done);
  });
}

const cache = {};

// Acha uma aba aberta do site ou abre uma em segundo plano.
const pending = {};
export function siteTab(pattern, openUrl, ready) {
  if (!pending[pattern]) pending[pattern] = findTab(pattern, openUrl, ready).finally(() => { delete pending[pattern]; });
  return pending[pattern];
}

async function findTab(pattern, openUrl, ready) {
  if (cache[pattern]) {
    try { const t = await chrome.tabs.get(cache[pattern]); if (t && t.url && t.url.startsWith(openUrl.slice(0, 20))) return t.id; } catch (e) {}
  }
  let [tab] = await chrome.tabs.query({ url: pattern, status: 'complete' });
  if (!tab) [tab] = await chrome.tabs.query({ url: pattern });
  if (!tab) tab = await chrome.tabs.create({ url: openUrl, active: false, pinned: false });
  await waitComplete(tab.id);
  // espera a página ficar pronta (ex.: ytcfg do YouTube)
  for (let i = 0; i < 40; i++) {
    const ok = await run(tab.id, ready).catch(() => false);
    if (ok) break;
    await sleep(500);
  }
  cache[pattern] = tab.id;
  return tab.id;
}

export async function run(tabId, func, ...args) {
  let res;
  try {
    [res] = await chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', func, args });
  } catch (e) {
    if (/error page|Cannot access|No tab with id/i.test(e.message)) {
      for (const k in cache) if (cache[k] === tabId) delete cache[k];
      throw new Error('A aba do site não carregou (sem internet ou página de erro). Abra o site no Chrome, confira se carregou e tente de novo.');
    }
    throw e;
  }
  const v = res && res.result;
  if (v && v.__error) throw new Error(v.__error);
  return v;
}
