// Leitura da lista de músicas e comparação de resultados (sem dependência do Chrome, testável no Node).

const MEDIA_EXT = /\.(mp3|m4a|aac|flac|wav|ogg|opus|wma|aiff?|alac|mp4|mkv|webm|mov|avi)$/i;

const NOISE = [
  /\((?:official|oficial)[^)]*\)/gi, /\[(?:official|oficial)[^\]]*\]/gi,
  /\((?:lyrics?|letra|legendado|tradução|traducao|audio|áudio|visualizer|clipe(?: oficial)?|video ?clipe|hd|hq|4k|mv)[^)]*\)/gi,
  /\[(?:lyrics?|letra|legendado|audio|áudio|visualizer|hd|hq|4k|mv)[^\]]*\]/gi,
  /\s\[[A-Za-z0-9_-]{11}\]/g,            // ID do YouTube que o yt-dlp põe no nome
  /\s\(\d{6,}\)$/g,                    // ID numérico do SoundCloud
  /\s*\|\s*.*$/g,                       // "Música | Canal"
];

export function cleanTitle(s) {
  let t = String(s || '').replace(/ /g, ' ');
  for (const re of NOISE) t = t.replace(re, ' ');
  t = t.replace(/\s+-\s+topic$/i, '').replace(/vevo$/i, '');
  t = t.replace(/[_]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  t = t.replace(/^[\s\-–—:.]+|[\s\-–—:.]+$/g, '');
  return t;
}

function baseName(p) {
  return String(p).split(/[\\/]/).pop().replace(MEDIA_EXT, '');
}

export function lineToItem(raw) {
  let s = String(raw || '').trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return null; // links vão para "puxar do link"
  s = s.replace(/^\s*(?:\d{1,4}\s*[.)\-–:]|\d{1,4}\s+(?=\D)|[-*•·]\s+)\s*/, ''); // numeração / marcador
  if (/[\\/]/.test(s) || MEDIA_EXT.test(s)) s = baseName(s);
  s = s.replace(/^\d{1,3}\s*[.\-_ ]\s*(?=\D)/, ''); // "01 - " de nome de arquivo
  s = cleanTitle(s);
  if (!s || s.length < 2) return null;
  let artist = '', title = s;
  const m = s.match(/^(.+?)\s+[-–—]\s+(.+)$/) || s.match(/^(.+?)\s*[–—]\s*(.+)$/);
  if (m) { artist = m[1].trim(); title = m[2].trim(); }
  return { raw: String(raw).trim(), artist, title, query: artist ? `${artist} ${title}` : title };
}

function splitCsvLine(line, sep) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (c === sep && !q) { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}

const ARTIST_COLS = /^(artist|artists|artista|artistas|artist name\(s\)|artist name|creator|uploader|channel|canal|autor)$/i;
const TITLE_COLS = /^(title|track|track name|name|nome|música|musica|faixa|song|título|titulo)$/i;

function tryCsv(lines) {
  const first = lines[0];
  const sep = [',', ';', '\t'].map((c) => [c, (first.match(new RegExp(c === '\t' ? '\t' : '\\' + c, 'g')) || []).length])
    .sort((a, b) => b[1] - a[1])[0];
  if (!sep || sep[1] < 1) return null;
  const head = splitCsvLine(first, sep[0]).map((h) => h.replace(/^"|"$/g, ''));
  const ti = head.findIndex((h) => TITLE_COLS.test(h));
  if (ti < 0) return null;
  const ai = head.findIndex((h) => ARTIST_COLS.test(h));
  const items = [];
  for (const l of lines.slice(1)) {
    const cols = splitCsvLine(l, sep[0]);
    const title = cleanTitle(cols[ti] || '');
    if (!title) continue;
    const artist = ai >= 0 ? cleanTitle((cols[ai] || '').split(/[,;&]/)[0]) : '';
    items.push({ raw: l.trim(), artist, title, query: artist ? `${artist} ${title}` : title });
  }
  return items;
}

export function parseText(text) {
  const lines = String(text || '').replace(/^﻿/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  if (lines.length > 1) {
    const csv = tryCsv(lines);
    if (csv) return csv;
  }
  const items = [];
  let extinf = null;
  for (const l of lines) {
    if (/^#EXTINF:/i.test(l)) { extinf = l.replace(/^#EXTINF:[^,]*,/i, ''); continue; }
    if (/^#/.test(l) || /^\[playlist\]$/i.test(l) || /^(numberofentries|version)=/i.test(l)) continue;
    let src = l;
    const pls = l.match(/^(?:file|title)\d+=(.*)$/i);
    if (pls) { if (/^file/i.test(l)) continue; src = pls[1]; }
    if (extinf) { src = extinf; extinf = null; }
    const it = lineToItem(src);
    if (it) items.push(it);
  }
  return items;
}

export function linksIn(text) {
  return (String(text || '').match(/https?:\/\/[^\s"'<>]+/g) || []);
}

export function dedupe(items) {
  const seen = new Set();
  return items.filter((i) => { const k = norm(i.query); if (seen.has(k)) return false; seen.add(k); return true; });
}

// ---------- comparação ----------
const STOP = new Set(['the', 'a', 'o', 'e', 'de', 'da', 'do', 'feat', 'ft', 'featuring', 'part', 'with', 'com', 'and', 'x', 'official', 'oficial', 'video', 'audio', 'lyrics', 'letra', 'clipe', 'hd', 'remastered', 'remaster', 'version', 'versao', 'mix', 'original']);
const BAD = ['cover', 'karaoke', 'remix', 'live', 'ao vivo', 'acustico', 'acoustic', '8d', 'slowed', 'sped up', 'nightcore', 'instrumental', 'reaction', 'tutorial', 'aula', 'cifra', 'playback', 'reverb', 'bass boosted', 'extended'];

export function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}
function tokens(s) { return norm(s).split(' ').filter((t) => t && !STOP.has(t)); }

export function score(item, cand) {
  const q = tokens(item.query);
  if (!q.length) return 0;
  const hay = norm(`${cand.artist || ''} ${cand.title || ''}`);
  const set = new Set(hay.split(' '));
  let hit = 0;
  for (const t of q) if (set.has(t)) hit++;
  let s = hit / q.length;
  const qn = norm(item.query);
  for (const b of BAD) if (hay.includes(b) && !qn.includes(b)) s -= 0.25;
  if (item.title && norm(cand.title).includes(norm(item.title))) s += 0.1;
  if (item.artist && norm(`${cand.artist} ${cand.title}`).includes(norm(item.artist))) s += 0.1;
  return Math.max(0, Math.min(1, s));
}

export function rank(item, cands) {
  return cands.map((c, i) => ({ ...c, score: score(item, c) - i * 0.01 }))
    .sort((a, b) => b.score - a.score);
}
