// Partes usadas pela central, pelo trabalhador e pelo servidor MCP.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function carregarConfig() {
  const arquivo = process.env.CRAZY_CONFIG || path.join(RAIZ, 'config.json');
  if (!fs.existsSync(arquivo)) {
    console.error(`[crazy] Não achei ${arquivo}. Copie config.exemplo.json para config.json e preencha.`);
    process.exit(1);
  }
  const cfg = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  if (!cfg.token || cfg.token.startsWith('TROQUE')) {
    console.error('[crazy] Defina um "token" de verdade no config.json (o mesmo nos dois PCs).');
    process.exit(1);
  }
  cfg.nomeAgente ||= 'Crazy Agent';
  cfg.gatilho = (cfg.gatilho || 'crazy').toLowerCase();
  return cfg;
}

export function resolverCaminho(p) {
  return path.isAbsolute(p) ? p : path.join(RAIZ, p);
}

export function agora() {
  return new Date().toLocaleString('pt-BR', { hour12: false });
}

export function log(origem, ...msg) {
  console.log(`[${agora()}] [${origem}]`, ...msg);
}

// Chamada HTTP à central, com o token.
export async function chamarCentral(cfg, metodo, rota, corpo, { timeoutMs = 30000 } = {}) {
  const base = (cfg.trabalhador?.urlCentral || `http://127.0.0.1:${cfg.central?.porta || 7777}`).replace(/\/$/, '');
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(base + rota, {
      method: metodo,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.token}` },
      body: corpo ? JSON.stringify(corpo) : undefined,
      signal: ctrl.signal,
    });
    if (r.status === 204) return null;
    const txt = await r.text();
    const dados = txt ? JSON.parse(txt) : null;
    if (!r.ok) throw new Error(`central respondeu ${r.status}: ${dados?.erro || txt}`);
    return dados;
  } finally {
    clearTimeout(t);
  }
}

export const esperar = (ms) => new Promise((res) => setTimeout(res, ms));
