// Montar Playlists - service worker
// 1) Clique no ícone abre a página principal (aba inteira, para aceitar arrastar e soltar).
// 2) Guarda o token da sessão do Spotify Web (open.spotify.com) para não precisar de Client ID.
// 3) Menu do botão direito: mandar texto selecionado ou link para a lista.

const APP = chrome.runtime.getURL('app.html');

async function openApp(extra) {
  if (extra) await chrome.storage.session.set({ pendingInput: extra });
  const tabs = await chrome.tabs.query({ url: APP + '*' });
  if (tabs.length) {
    await chrome.tabs.update(tabs[0].id, { active: true });
    await chrome.windows.update(tabs[0].windowId, { focused: true });
    if (extra) chrome.runtime.sendMessage({ type: 'pendingInput' }).catch(() => {});
  } else {
    await chrome.tabs.create({ url: APP });
  }
}

chrome.action.onClicked.addListener(() => openApp());

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'pl-text', title: 'Montar playlist com o texto selecionado', contexts: ['selection'] });
    chrome.contextMenus.create({ id: 'pl-link', title: 'Montar playlist a partir deste link', contexts: ['link'] });
    chrome.contextMenus.create({ id: 'pl-page', title: 'Montar playlist a partir desta página (playlist/álbum)', contexts: ['page'],
      documentUrlPatterns: ['https://open.spotify.com/*', 'https://www.youtube.com/*', 'https://music.youtube.com/*', 'https://soundcloud.com/*'] });
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === 'pl-text') openApp({ text: info.selectionText || '' });
  if (info.menuItemId === 'pl-link') openApp({ url: info.linkUrl });
  if (info.menuItemId === 'pl-page') openApp({ url: info.pageUrl });
});

// Token do player web do Spotify (só de pedidos feitos pela própria página open.spotify.com)
chrome.webRequest.onBeforeSendHeaders.addListener(
  (d) => {
    if (d.initiator !== 'https://open.spotify.com') return;
    const h = (d.requestHeaders || []).find((x) => x.name.toLowerCase() === 'authorization');
    if (h && /^Bearer\s+\S{40,}/.test(h.value)) {
      chrome.storage.session.set({ spWeb: { token: h.value.replace(/^Bearer\s+/, ''), at: Date.now() } });
    }
  },
  { urls: ['https://api.spotify.com/*', 'https://api-partner.spotify.com/*', 'https://*.spclient.spotify.com/*'] },
  ['requestHeaders', 'extraHeaders']
);
