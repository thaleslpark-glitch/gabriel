#!/usr/bin/env python3
"""Compara uma playlist do Spotify (CSV exportado pelo Exportify) com as músicas que já estão no PC.

Gera, ao lado do CSV:
  relatorio - <playlist>.html   o que você já tem, outra versão, talvez tenha e o que falta (com links de compra)
  faltando - <playlist>.csv     só o que falta, com os links (abre no Excel)

Não baixa nada: só lê nomes e tags dos arquivos de áudio.

Uso:
  python comparar_playlist.py "C:\\...\\minha playlist.csv"
  python comparar_playlist.py playlist.csv --pastas "F:\\Músicas" "D:\\DJ"   (outras pastas)
  python comparar_playlist.py playlist.csv --sem-tags                        (só pelo nome do arquivo, mais rápido)
  python comparar_playlist.py --teste                                        (confere as regras de comparação)
"""
import argparse
import csv
import html
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import urllib.parse
import webbrowser
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from difflib import SequenceMatcher
from pathlib import Path

AQUI = Path(__file__).resolve().parent
EXTENSOES = {'.mp3', '.wav', '.flac', '.aif', '.aiff', '.m4a', '.ogg', '.opus', '.wma', '.aac'}
PASTAS_PADRAO = [Path(r'F:\Músicas'), Path.home() / 'Music' / 'Baixar Audio']
IGNORAR_PASTAS = re.compile(r'[\\/](build|_deps|juce-src|node_modules|\.git)([\\/]|$)', re.I)
PASTA_MASHUP = re.compile(r'mash-?ups?', re.I)   # dentro dela nem todo nome diz "mashup"
FFPROBE = Path(os.environ.get('LOCALAPPDATA', '')) / 'BaixarAudio' / 'bin' / 'ffprobe.exe'
CACHE = AQUI / 'cache-tags.json'
SET_MINUTOS = 15            # arquivo mais longo que isso é set/mix, não faixa

PALAVRAS_VAZIAS = {'the', 'a', 'an', 'and', 'n', 'of', 'to', 'in', 'on', 'for', 'with', 'x', 'vs', 'feat', 'ft',
                   'featuring', 'de', 'da', 'do', 'e', 'la', 'le', 'el', 'y'}
GENERICAS = {'original', 'extended', 'radio', 'club', 'edit', 'mix', 'version', 'versao', 'remaster', 'remastered',
             'single', 'album', 'explicit', 'clean', 'mixed', 'main', 'full', 'length', 'short', 'long'}
LIXO = {'official', 'video', 'audio', 'lyric', 'lyrics', 'visualizer', 'hd', 'hq', '4k', '1080p', '720p', 'kbps',
        '320kbps', '256kbps', '192kbps', '128kbps', 'klickaud', 'free', 'download', 'premiere', 'out', 'now'}
ALTERNATIVAS = {'remix', 'rmx', 'rework', 'bootleg', 'flip', 'vip', 'dub', 'refix', 'remake', 'cover', 'mashup',
                'acapella', 'acappella', 'instrumental', 'reprise', 'live'}

LIXO_FRASES = re.compile(r'[\[(]?\b(official\s+(music\s+)?(video|audio|visualizer)|lyrics?\s+video|lyrics|visualizer'
                         r'|hd|hq|4k|\d{3,4}p|\d{3}\s*kbps|klickaud|free\s+download|out\s+now)\b[\])]?', re.I)
SITES = re.compile(r'^\s*[\w-]+\.(?:cc|com|net|is|io|to|me|org|app|ws)\s*-\s*', re.I)
BPM_TOM = re.compile(r'\s*-\s*\d{2,3}(?:[.,]\d+)?\s*bpm\b.*$|\s*-\s*\d{2,3}\s*-\s*\d{1,2}\s*[ab]\s*$', re.I)
FAIXA_NUM = re.compile(r'^\s*\d{1,3}\s*[-_.)]\s*')
EXCLUIR = re.compile(r'\b(dj\s*set|dj\s*mix|mixtape|live\s*set|mashup|podcast|episode|essential\s*mix)\b', re.I)


# ------------------------------------------------------------------ texto

def sem_acento(s):
    return ''.join(c for c in unicodedata.normalize('NFKD', s) if not unicodedata.combining(c))


def normalizar(s):
    s = sem_acento(s or '').lower().replace('⧸', '/').replace('&', ' and ').replace('$', 's')
    s = re.sub(r"['’`´]", '', s)
    s = re.sub(r'[^a-z0-9]+', ' ', s)
    return ' '.join(s.split())


def palavras(s):
    return set(normalizar(s).split())


def significativas(ws):
    sig = {w for w in ws if w not in PALAVRAS_VAZIAS}
    return sig or set(ws)


# ------------------------------------------------------------------ playlist

@dataclass
class Faixa:
    n: int
    nome: str                 # como veio do Spotify
    artistas: list
    album: str = ''
    dur: float = 0.0          # segundos
    link: str = ''
    base: str = ''            # título sem a versão
    versao: str = ''          # "Keemerah Remix", "Extended Mix"...
    alt: bool = False         # remix, VIP, dub...: outra gravação
    nomes_versao: set = field(default_factory=set)   # quem fez o remix
    selo: str = ''            # gravadora (coluna "Record Label" do Exportify)


def separar_versao(titulo):
    """'Move With Me - Keemerah Remix' -> ('Move With Me', 'Keemerah Remix', []); '(feat. X)' sai do título."""
    feat_re = r'[\(\[]\s*(?:feat\.?|ft\.?|featuring|with)\s+([^\)\]]+)[\)\]]'
    feat = [f.strip() for f in re.findall(feat_re, titulo, re.I)]
    t = re.sub(feat_re, ' ', titulo, flags=re.I)
    partes = [p.strip() for p in re.split(r'\s+[-–—]\s+', t) if p.strip()]
    base = partes[0] if partes else t.strip()
    versoes = partes[1:] + re.findall(r'[\(\[]([^\)\]]+)[\)\]]', base)
    base = re.sub(r'[\(\[][^\)\]]*[\)\]]', ' ', base)
    return ' '.join(base.split()), ' '.join(' '.join(versoes).split()), feat


def analisar_versao(versao):
    """(é outra gravação?, nomes de quem fez). 'FTampa Mix' -> (True, {'ftampa'}); 'Extended Mix' -> (False, set())."""
    ws = palavras(versao)
    nomes = {w for w in ws - GENERICAS - ALTERNATIVAS - LIXO - PALAVRAS_VAZIAS if not w.isdigit()}
    alt = bool(ws & ALTERNATIVAS) or (bool(nomes) and bool(ws & {'mix', 'edit'}))
    return alt, nomes


def nova_faixa(n, nome, artistas, album='', dur=0.0, link='', selo=''):
    base, versao, feat = separar_versao(nome)
    f = Faixa(n, nome, [a for a in artistas + feat if a.strip()], album, dur, link, base or nome, versao, selo=selo)
    f.alt, f.nomes_versao = analisar_versao(versao)
    return f


def _cabecalho(c):
    return ' '.join(sem_acento(c).lower().split())


def _segundos(valor, em_ms):
    v = (valor or '').strip()
    if not v:
        return 0.0
    if ':' in v:
        p = [float(x) for x in v.split(':') if x.strip().replace('.', '', 1).isdigit()]
        return sum(x * 60 ** i for i, x in enumerate(reversed(p)))
    try:
        x = float(v.replace(',', '.'))
    except ValueError:
        return 0.0
    return x / 1000.0 if (em_ms or x > 10000) else x


def _link(valor):
    v = (valor or '').strip()
    m = re.match(r'spotify:track:(\w+)$', v)
    if m:
        return 'https://open.spotify.com/track/' + m.group(1)
    if v.startswith('http'):
        return v
    if re.fullmatch(r'[0-9A-Za-z]{22}', v):
        return 'https://open.spotify.com/track/' + v
    return ''


def ler_playlist(caminho):
    bruto = Path(caminho).read_bytes()
    texto = None
    for enc in ('utf-8-sig', 'cp1252', 'latin-1'):
        try:
            texto = bruto.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    linhas = [l for l in texto.splitlines() if l.strip()]
    if not linhas:
        return [], 'vazio'

    # O Sniffer só escolhe o separador; as aspas são sempre " (Excel, Exportify). Se ele escolhesse as aspas,
    # o apóstrofo de "Ghosts 'n' Stuff" virava aspas e partia "deadmau5,Rob Swire" no meio.
    try:
        sep = csv.Sniffer().sniff('\n'.join(linhas[:20]), delimiters=',;\t').delimiter
    except csv.Error:
        sep = ','
    tabela = list(csv.reader(linhas, delimiter=sep))
    if len(tabela[0]) == 1 and ',' in linhas[0]:
        tabela = list(csv.reader(linhas))
    cab = [_cabecalho(c) for c in tabela[0]]

    def col(*nomes):
        for nome in nomes:
            if nome in cab:
                return cab.index(nome)
        return -1

    i_nome = col('track name', 'track title', 'song name', 'name', 'title', 'track', 'song', 'nome', 'faixa', 'musica')
    i_art = col('artist name(s)', 'artist names', 'artist name', 'artists', 'artist', 'artista', 'artistas')
    i_alb = col('album name', 'album', 'album title')
    # "Tempo" no Exportify é o BPM, não a duração
    i_dur = col('duration (ms)', 'track duration (ms)', 'duration_ms', 'duration ms', 'duration', 'duracao', 'length')
    i_uri = col('track uri', 'spotify uri', 'uri', 'spotify id', 'track id', 'id', 'url', 'spotify url', 'link')
    i_selo = col('record label', 'label', 'gravadora', 'selo')

    faixas = []
    if i_nome >= 0:
        em_ms = i_dur >= 0 and 'ms' in cab[i_dur]
        for linha in tabela[1:]:
            pega = lambda i: linha[i].strip() if 0 <= i < len(linha) else ''
            nome = pega(i_nome)
            if not nome:
                continue
            artistas = [a.strip() for a in re.split(r'\s*[,;]\s*', pega(i_art)) if a.strip()]
            faixas.append(nova_faixa(len(faixas) + 1, nome, artistas, pega(i_alb), _segundos(pega(i_dur), em_ms),
                                     _link(pega(i_uri)), pega(i_selo)))
        return faixas, 'planilha (colunas: ' + ', '.join(c for c in tabela[0] if c.strip())[:160] + ')'

    # lista simples, uma faixa por linha: "Artista - Faixa"
    for l in linhas:
        l = l.strip().strip('"')
        if not l or l.startswith('http'):
            continue
        partes = re.split(r'\s+[-–—]\s+', l, maxsplit=1)
        if len(partes) == 2:
            faixas.append(nova_faixa(len(faixas) + 1, partes[1], [partes[0]]))
        else:
            faixas.append(nova_faixa(len(faixas) + 1, l, []))
    return faixas, 'lista simples (Artista - Faixa)'


# ------------------------------------------------------------------ arquivos no PC

@dataclass
class Arquivo:
    caminho: str
    nome_limpo: str
    artista: str
    titulo: str
    ws: set
    tem_artista: bool
    dur: float = 0.0


def limpar_nome(stem):
    s = stem.replace('⧸', '/')
    s = FAIXA_NUM.sub('', s)
    s = s.replace('_', ' ')
    s = BPM_TOM.sub('', s)
    s = SITES.sub('', s)
    s = LIXO_FRASES.sub(' ', s)
    s = re.sub(r'[\[(]\s*[\])]', ' ', s)
    return ' '.join(s.split()).strip(' -')


def separar_artista(nome):
    partes = re.split(r'\s+[-–—]\s+', nome, maxsplit=1)
    if len(partes) == 2 and partes[0].strip() and partes[1].strip():
        return partes[0].strip(), partes[1].strip()
    return '', nome


def novo_arquivo(caminho, tag_artista='', tag_titulo='', dur=0.0):
    nome = limpar_nome(Path(caminho).stem)
    artista, titulo = separar_artista(nome)
    ws = palavras(nome) | palavras(tag_artista) | palavras(tag_titulo)
    return Arquivo(str(caminho), nome, tag_artista or artista, tag_titulo or titulo, ws,
                   bool(tag_artista or artista), dur)


def listar_audio(pastas):
    achados = []
    for pasta in pastas:
        pasta = Path(pasta)
        if not pasta.exists():
            print(f'  (pasta não existe: {pasta})')
            continue
        for raiz, dirs, arquivos in os.walk(pasta):
            dirs[:] = [d for d in dirs if not IGNORAR_PASTAS.search(os.sep + d + os.sep) and not PASTA_MASHUP.search(d)]
            for a in arquivos:
                if os.path.splitext(a)[1].lower() in EXTENSOES:
                    achados.append(os.path.join(raiz, a))
    return achados


def _ffprobe(caminho):
    cmd = [str(FFPROBE), '-v', 'quiet', '-print_format', 'json', '-show_entries',
           'format=duration:format_tags=artist,title,album_artist:stream_tags=artist,title', caminho]
    try:
        r = subprocess.run(cmd, capture_output=True, timeout=30,
                           creationflags=getattr(subprocess, 'BELOW_NORMAL_PRIORITY_CLASS', 0)
                           | getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        j = json.loads(r.stdout.decode('utf-8', 'replace') or '{}')
    except (subprocess.SubprocessError, ValueError, OSError):
        return {'artist': '', 'title': '', 'dur': 0.0}
    fmt = j.get('format') or {}
    tags = {k.lower(): v for k, v in (fmt.get('tags') or {}).items()}
    for st in j.get('streams') or []:
        for k, v in (st.get('tags') or {}).items():
            tags.setdefault(k.lower(), v)
    try:
        dur = float(fmt.get('duration') or 0)
    except ValueError:
        dur = 0.0
    return {'artist': tags.get('artist') or tags.get('album_artist') or '', 'title': tags.get('title') or '', 'dur': dur}


def ler_arquivos(pastas, usar_tags=True):
    caminhos = listar_audio(pastas)
    print(f'  {len(caminhos)} arquivos de áudio nas pastas')
    cache = {}
    if usar_tags and CACHE.exists():
        try:
            cache = json.loads(CACHE.read_text(encoding='utf-8'))
        except ValueError:
            cache = {}
    usar_tags = usar_tags and FFPROBE.exists()
    if not FFPROBE.exists():
        print(f'  (ffprobe não encontrado em {FFPROBE}: comparo só pelos nomes)')

    info = {}
    faltam = []
    for c in caminhos:
        try:
            st = os.stat(c)
        except OSError:
            continue
        chave = f'{st.st_size}|{int(st.st_mtime)}'
        if usar_tags and cache.get(c, {}).get('chave') == chave:
            info[c] = cache[c]
        elif usar_tags:
            faltam.append((c, chave))
        else:
            info[c] = {'artist': '', 'title': '', 'dur': 0.0}

    if faltam:
        print(f'  lendo tags de {len(faltam)} arquivos (só desta vez; fica guardado)...')
        t0 = time.time()
        with ThreadPoolExecutor(max_workers=3) as ex:
            for i, ((c, chave), r) in enumerate(zip(faltam, ex.map(lambda x: _ffprobe(x[0]), faltam)), 1):
                r['chave'] = chave
                info[c] = cache[c] = r
                if i % 250 == 0:
                    print(f'    {i}/{len(faltam)} ({time.time() - t0:.0f} s)')
        CACHE.write_text(json.dumps(cache, ensure_ascii=False), encoding='utf-8')

    arquivos, ignorados = [], 0
    for c in caminhos:
        r = info.get(c)
        if r is None:
            continue
        nome = Path(c).stem
        if r.get('dur', 0) > SET_MINUTOS * 60 or EXCLUIR.search(nome.replace('_', ' ')):
            ignorados += 1
            continue
        arquivos.append(novo_arquivo(c, r.get('artist', ''), r.get('title', ''), r.get('dur', 0.0)))
    print(f'  {len(arquivos)} faixas para comparar ({ignorados} sets, mixes e mashups ignorados)')
    return arquivos


# ------------------------------------------------------------------ comparação

ORDEM = {'tem': 3, 'outra': 2, 'talvez': 1}
PREVIA = {'preview', 'snippet', 'teaser'}


def e_outra_versao(a, titulo_ws):
    """O arquivo é remix/VIP/dub...? Olha cada parêntese/colchete separado (o selo "[Alien Records]" não é versão)
    e, fora deles, só palavras explícitas como Remix e VIP (a tag de artista às vezes traz o selo)."""
    grupos = [g for g in re.findall(r'[\(\[]([^\)\]]+)[\)\]]', a.nome_limpo + ' ' + a.titulo)
              if not re.match(r'\s*(feat\.?|ft\.?|featuring|with)\s', g, re.I)]
    if any(analisar_versao(g)[0] for g in grupos):
        return True
    return bool((a.ws - titulo_ws) & ALTERNATIVAS)


def comparar(f, a):
    """('tem' | 'outra' | 'talvez', pontos) ou None."""
    tit = significativas(palavras(f.base))
    if not tit:
        return None
    cobertura = len(tit & a.ws) / len(tit)
    parecido = SequenceMatcher(None, normalizar(f.base), normalizar(a.titulo or a.nome_limpo)).ratio()
    if cobertura < 1.0 and (len(tit) < 4 or cobertura < 0.75 or parecido < 0.8):
        return None

    art_ws = [significativas(palavras(x)) for x in f.artistas if normalizar(x)]
    # só vale como prova de artista o que não é palavra do título ("SOFI" em "Sofi Needs a Ladder")
    titulo_ws = palavras(f.base)
    artista_ok = any((w - titulo_ws) and (w - titulo_ws) <= a.ws for w in art_ws)
    if f.alt:
        versao_ok = f.nomes_versao <= a.ws if f.nomes_versao else bool(a.ws & ALTERNATIVAS)
    else:
        versao_ok = not e_outra_versao(a, titulo_ws)
    previa = bool((a.ws & PREVIA) - titulo_ws)

    pontos = cobertura + 0.5 * artista_ok + 0.3 * versao_ok + 0.2 * parecido
    if artista_ok and versao_ok and not previa:
        return 'tem', pontos
    if artista_ok:
        return 'outra', pontos
    if not a.tem_artista and parecido >= 0.75:
        return 'talvez', pontos
    return None


def cruzar(faixas, arquivos):
    indice = defaultdict(list)
    for i, a in enumerate(arquivos):
        for w in a.ws:
            indice[w].append(i)
    resultado = []
    for f in faixas:
        tit = significativas(palavras(f.base))
        raras = sorted(tit, key=lambda w: len(indice.get(w, ())))[:2]
        candidatos = set()
        for w in raras:
            candidatos.update(indice.get(w, ()))
        melhor = None
        for i in candidatos:
            r = comparar(f, arquivos[i])
            if r and (melhor is None or (ORDEM[r[0]], r[1]) > (ORDEM[melhor[0]], melhor[1])):
                melhor = (r[0], r[1], arquivos[i])
        resultado.append((f, melhor[0] if melhor else 'falta', melhor[2] if melhor else None))
    return resultado


# ------------------------------------------------------------------ saída

def links_compra(f):
    q = ' '.join(' '.join([f.artistas[0] if f.artistas else '', f.base, f.versao if f.alt else '']).split())
    e = urllib.parse.quote_plus(q)
    return {'Beatport': f'https://www.beatport.com/search?q={e}',
            'Bandcamp': f'https://bandcamp.com/search?q={e}&item_type=t',
            'Traxsource': f'https://www.traxsource.com/search?term={e}'}


def mmss(seg):
    return f'{int(seg) // 60}:{int(seg) % 60:02d}' if seg else ''


def gerar_csv(caminho, resultado):
    with open(caminho, 'w', encoding='utf-8-sig', newline='') as fh:
        w = csv.writer(fh, delimiter=';')
        w.writerow(['#', 'Artista', 'Faixa', 'Álbum', 'Duração', 'Beatport', 'Bandcamp', 'Traxsource', 'Spotify'])
        for f, cls, _ in resultado:
            if cls == 'falta':
                l = links_compra(f)
                w.writerow([f.n, ', '.join(f.artistas), f.nome, f.album, mmss(f.dur),
                            l['Beatport'], l['Bandcamp'], l['Traxsource'], f.link])


def gerar_html(caminho, titulo, resultado, n_arquivos):
    e = html.escape
    grupos = {k: [r for r in resultado if r[1] == k] for k in ('falta', 'talvez', 'outra', 'tem')}

    def faixa_html(f):
        nome = f'<b>{e(f.nome)}</b><br><span class="art">{e(", ".join(f.artistas))}</span>'
        return f'<a href="{e(f.link)}" target="_blank">{nome}</a>' if f.link else nome

    def arquivo_html(a):
        url = 'file:///' + urllib.parse.quote(a.caminho.replace('\\', '/'), safe='/:')
        return f'<a class="arq" href="{e(url)}">{e(a.caminho)}</a>'

    linhas_falta = ''.join(
        f'<tr><td>{f.n}</td><td>{faixa_html(f)}</td><td>{mmss(f.dur)}</td><td class="lojas">'
        + ' '.join(f'<a href="{e(u)}" target="_blank">{k}</a>' for k, u in links_compra(f).items())
        + '</td></tr>' for f, _, _ in grupos['falta'])

    def tabela_local(lista, obs):
        return ''.join(
            f'<tr><td>{f.n}</td><td>{faixa_html(f)}</td><td>{arquivo_html(a)}</td>'
            f'<td>{mmss(f.dur)}{" / " + mmss(a.dur) if a.dur else ""}</td><td class="obs">{e(obs(f, a))}</td></tr>'
            for f, _, a in lista)

    def obs_tem(f, a):
        if f.dur and a.dur and a.dur - f.dur > 45:
            return 'seu arquivo é mais longo (extended?)'
        if f.dur and a.dur and f.dur - a.dur > 45:
            return 'seu arquivo é mais curto (radio edit?)'
        return ''

    def obs_outra(f, a):
        if (a.ws & PREVIA) - palavras(f.base):
            return 'o seu arquivo é só uma prévia (preview)'
        return ('o Spotify tem: ' + f.versao) if f.alt else 'a playlist tem a original; o seu arquivo parece remix/edit'

    texto_falta = '\n'.join(f'{", ".join(f.artistas)} - {f.nome}' for f, _, _ in grupos['falta'])
    total = len(resultado)
    resumo = (f'<div class="cards">'
              f'<div class="card falta"><b>{len(grupos["falta"])}</b>faltam</div>'
              f'<div class="card talvez"><b>{len(grupos["talvez"])}</b>talvez já tenha</div>'
              f'<div class="card outra"><b>{len(grupos["outra"])}</b>outra versão</div>'
              f'<div class="card tem"><b>{len(grupos["tem"])}</b>já tem</div></div>')

    doc = f'''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>{e(titulo)}: o que falta</title>
<style>
body {{ background:#16171b; color:#e8e6e3; font:14px/1.45 "Segoe UI",system-ui,sans-serif; margin:0; padding:24px 32px; }}
h1 {{ font-size:22px; margin:0 0 4px; }} h2 {{ font-size:17px; margin:32px 0 8px; color:#ff9a3c; }}
.sub {{ color:#9a9ba3; margin-bottom:18px; }}
.cards {{ display:flex; gap:12px; flex-wrap:wrap; }}
.card {{ background:#22242b; border-radius:10px; padding:12px 18px; min-width:120px; color:#b9bac2; }}
.card b {{ display:block; font-size:26px; color:#fff; }}
.card.falta b {{ color:#ff9a3c; }} .card.tem b {{ color:#5fd38d; }} .card.outra b {{ color:#7fb2ff; }} .card.talvez b {{ color:#e6d25a; }}
table {{ border-collapse:collapse; width:100%; }}
td {{ border-bottom:1px solid #2a2c34; padding:7px 8px; vertical-align:top; }}
td:first-child {{ color:#70717a; width:34px; text-align:right; }}
a {{ color:#e8e6e3; text-decoration:none; }} a:hover {{ color:#ff9a3c; }}
.art {{ color:#9a9ba3; }} .arq {{ color:#9fb7d9; font-size:12px; word-break:break-all; }} .obs {{ color:#9a9ba3; font-size:12px; }}
.lojas a {{ display:inline-block; background:#2a2c34; border-radius:6px; padding:3px 9px; margin:2px 4px 2px 0; font-size:12px; }}
.lojas a:hover {{ background:#ff9a3c; color:#16171b; }}
details {{ margin-top:10px; }} textarea {{ width:100%; height:180px; background:#22242b; color:#e8e6e3; border:0; border-radius:8px; padding:10px; }}
</style></head><body>
<h1>{e(titulo)}</h1>
<div class="sub">{total} faixas na playlist · {n_arquivos} músicas no PC · gerado em {time.strftime('%d/%m/%Y %H:%M')}</div>
{resumo}
<h2>Falta ({len(grupos['falta'])})</h2>
<div class="sub">Links de busca nas lojas: confira a versão (original, extended, remix) antes de comprar.</div>
<table>{linhas_falta}</table>
<details><summary>Lista em texto (Artista - Faixa) para copiar</summary><textarea readonly>{e(texto_falta)}</textarea></details>
<h2>Talvez já tenha ({len(grupos['talvez'])})</h2>
<div class="sub">O nome bate, mas o arquivo não diz o artista. Confira ouvindo.</div>
<table>{tabela_local(grupos['talvez'], lambda f, a: 'arquivo sem artista no nome/tags')}</table>
<h2>Outra versão ({len(grupos['outra'])})</h2>
<table>{tabela_local(grupos['outra'], obs_outra)}</table>
<h2>Já tem ({len(grupos['tem'])})</h2>
<table>{tabela_local(grupos['tem'], obs_tem)}</table>
</body></html>'''
    Path(caminho).write_text(doc, encoding='utf-8')


# ------------------------------------------------------------------ testes das regras

def teste():
    ok = falhas = 0

    def check(cond, msg):
        nonlocal ok, falhas
        print(('  ok    ' if cond else '  FALHA ') + msg)
        ok += bool(cond)
        falhas += not cond

    check(limpar_nome('tomp3.cc - Lucky Date  Hos and Discos Space Laces Remix HD_320kbps - 128bpm 6A')
          == 'Lucky Date Hos and Discos Space Laces Remix', 'limpa site, HD, kbps e BPM/tom do nome')
    check(limpar_nome('Future Frog - The Vampire (Original Mix) - 128bpm 6A') == 'Future Frog - The Vampire (Original Mix)',
          'tira só o " - 128bpm 6A" do fim')
    check(limpar_nome('Magic Box - If You... [Official Video] - 130bpm 12B') == 'Magic Box - If You...', 'tira [Official Video]')
    check(limpar_nome('01 - Feed Me - One Click Headshot') == 'Feed Me - One Click Headshot', 'tira número da faixa')
    check(separar_versao('Move With Me - Keemerah Remix') == ('Move With Me', 'Keemerah Remix', []), 'separa a versão do Spotify')
    check(separar_versao('Summer Jam (feat. Someone) - Radio Edit') == ('Summer Jam', 'Radio Edit', ['Someone']), 'feat. vira artista')
    check(analisar_versao('FTampa Mix') == (True, {'ftampa'}), '"FTampa Mix" é remix do FTampa')
    check(analisar_versao('Extended Mix') == (False, set()), '"Extended Mix" é a mesma música')
    check(analisar_versao('2012 Remaster') == (False, set()), '"2012 Remaster" é a mesma música')

    def cls(f, a):
        r = comparar(f, a)
        return r[0] if r else None

    vamp = nova_faixa(1, 'The Vampire - Original Mix', ['Future Frog'])
    check(cls(vamp, novo_arquivo(r'F:\x\Future Frog - The Vampire (Original Mix) - 128bpm 6A.flac')) == 'tem', 'original = original')
    check(cls(vamp, novo_arquivo(r'F:\x\Future Frog - The Vampire (Extended Mix).mp3')) == 'tem', 'radio/extended contam como a mesma')
    move = nova_faixa(2, 'Move With Me - Keemerah Remix', ['Utku S.', 'Keemerah'])
    arq_move = novo_arquivo(r'F:\x\Utku S. - Move With Me Keemerah Remix Extended Filter Edit - 130bpm 7A.wav')
    check(cls(move, arq_move) == 'tem', 'remix pedido = remix no PC')
    check(cls(nova_faixa(3, 'Move With Me', ['Utku S.']), arq_move) == 'outra', 'original pedida, remix no PC = outra versão')
    rush = nova_faixa(4, 'Rush - FTampa Remix', ['Soundpusher', 'FTampa'])
    check(cls(rush, novo_arquivo(r'F:\x\Soundpusher - Rush (FTampa Mix) - 128bpm 2A.mp3')) == 'tem', '"Remix" x "Mix" do mesmo remixer')
    jam = nova_faixa(5, 'Summer Jam', ['Tiësto'])
    check(cls(jam, novo_arquivo(r'F:\x\DJ Tiesto - Summer Jam (Remix) - 130bpm 9A.wav')) == 'outra', 'acento e remix sem nome')
    sofi = nova_faixa(6, 'Sofi Needs a Ladder', ['deadmau5', 'SOFI'])
    check(cls(sofi, novo_arquivo(r'F:\x\Sofi Needs A Ladder - 128bpm 5A.mp3')) == 'talvez', 'arquivo sem artista = talvez')
    check(cls(sofi, novo_arquivo(r'F:\x\Sofi Needs A Ladder.mp3', 'deadmau5', 'Sofi Needs A Ladder')) == 'tem', 'artista vem da tag')
    alive = nova_faixa(7, 'Alive', ['Krewella'])
    check(cls(alive, novo_arquivo(r'F:\x\Empire of the Sun - Alive.mp3')) is None, 'mesmo título, outro artista = não tem')
    check(cls(nova_faixa(8, 'Keep Moving - Original Mix', ['Bruno Barudi']),
              novo_arquivo(r'F:\x\Bruno Barudi  Keep Moving Original Mix - 128bpm 5A.wav')) == 'tem', 'nome sem " - " entre artista e faixa')
    check(EXCLUIR.search('Mashup 2 - Sofi Needs A Ladder x Grand Theft Ecstasy') is not None, 'mashup não conta como ter a faixa')
    check(cls(vamp, novo_arquivo(r'F:\x\Future Frog - The Vampire (Original Mix) - 128bpm 6A.flac', 'Alien Records',
                                 'Future Frog - The Vampire (Original Mix)')) == 'tem', 'selo na tag de artista não vira remix')
    check(cls(vamp, novo_arquivo(r'F:\x\Future Frog - The Vampire (Original Mix) [Alien Records].mp3')) == 'tem',
          'selo entre colchetes não vira remix')
    check(cls(move, novo_arquivo(r'F:\x\Utku S. - Move With Me (Keemerah Remix) _PREVIEW_ - 130bpm 7A.mp3')) == 'outra',
          'prévia (preview) não conta como ter a faixa')
    check(cls(nova_faixa(9, 'Rush', ['Soundpusher']), novo_arquivo(r'F:\x\Soundpusher - Rush (FTampa Mix).mp3')) == 'outra',
          'original pedida, "(FTampa Mix)" no PC = outra versão')
    ghosts = nova_faixa(10, "Ghosts 'n' Stuff", ['deadmau5', 'Rob Swire'])
    check(cls(ghosts, novo_arquivo(r'F:\x\deadmau5 - Ghosts and Stuff.mp3')) == 'tem', "'n' e and contam igual")
    import tempfile
    with tempfile.TemporaryDirectory() as tmp:
        p = Path(tmp) / 'exportify-antigo.csv'
        p.write_text('"Track URI","Track Name","Artist URI(s)","Artist Name(s)","Album Name","Track Duration (ms)","Tempo"\n'
                     '"spotify:track:4uLU6hMCjMI75M1A2tKUQC","Ghosts \'n\' Stuff","x","deadmau5,Rob Swire",'
                     '"For Lack of a Better Name","328000","128.0"\n', encoding='utf-8')
        fx, _ = ler_playlist(p)
        check(len(fx) == 1 and fx[0].dur == 328.0 and fx[0].artistas == ['deadmau5', 'Rob Swire'],
              'CSV com "Track Duration (ms)" e "Tempo" (BPM): a duração vem da coluna certa')
        p2 = Path(tmp) / 'exportify-novo.csv'
        p2.write_text('"Track URI","Track Name","Album Name","Artist Name(s)","Release Date","Duration (ms)",'
                      '"Popularity","Explicit","Added By","Added At","Genres","Record Label"\n'
                      '"spotify:track:0aaaaaaaaaaaaaaaaaaaaa","The Vampire - Original Mix","The Vampire","Future Frog",'
                      '"2015","412000","10","false","x","2020","electro house","Alien Records"\n', encoding='utf-8')
        fx, _ = ler_playlist(p2)
        check(len(fx) == 1 and fx[0].selo == 'Alien Records' and fx[0].dur == 412.0, 'CSV com "Record Label": guarda o selo')
        p3 = Path(tmp) / 'sem-aspas.csv'
        p3.write_text('Track URI,Track Name,Album Name,Artist Name(s),Duration (ms)\n'
                      ',Ghosts \'n\' Stuff,For Lack of a Better Name,"deadmau5,Rob Swire",328000\n', encoding='utf-8')
        fx, _ = ler_playlist(p3)
        check(len(fx) == 1 and fx[0].artistas == ['deadmau5', 'Rob Swire'] and fx[0].dur == 328.0,
              "apóstrofo no nome (\"Ghosts 'n' Stuff\") não vira aspas do CSV")
        (Path(tmp) / 'mashups').mkdir()
        (Path(tmp) / 'mashups' / 'Mix - Move With Me x Bring Back Boogie - 130bpm.mp3').write_bytes(b'')
        (Path(tmp) / 'Utku S. - Move With Me Keemerah Remix.wav').write_bytes(b'')
        achados = [Path(c).name for c in listar_audio([Path(tmp)])]
        check(achados == ['Utku S. - Move With Me Keemerah Remix.wav'], 'pasta de mashups fica de fora')
    check(_segundos('330000', True) == 330.0 and _segundos('5:30', False) == 330.0, 'duração em ms e em m:ss')
    check(_link('spotify:track:4uLU6hMCjMI75M1A2tKUQC') == 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
          'link do Spotify a partir do Track URI')

    print(f'\n{ok} ok, {falhas} falhas')
    return 0 if falhas == 0 else 1


# ------------------------------------------------------------------ principal

def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except AttributeError:
        pass
    ap = argparse.ArgumentParser(description='Compara uma playlist exportada do Spotify com as músicas do PC.')
    ap.add_argument('playlist', nargs='?', help='CSV do Exportify (ou lista "Artista - Faixa", uma por linha)')
    ap.add_argument('--pastas', nargs='+', help='pastas de música (padrão: F:\\Músicas e Música\\Baixar Audio)')
    ap.add_argument('--sem-tags', action='store_true', help='compara só pelos nomes dos arquivos')
    ap.add_argument('--saida', help='pasta do relatório (padrão: a pasta do CSV)')
    ap.add_argument('--nao-abrir', action='store_true', help='não abre o relatório no navegador')
    ap.add_argument('--teste', action='store_true', help='confere as regras de comparação')
    args = ap.parse_args()

    if args.teste:
        return teste()
    if not args.playlist:
        ap.print_help()
        return 2

    csv_path = Path(args.playlist)
    faixas, formato = ler_playlist(csv_path)
    print(f'Playlist: {len(faixas)} faixas, lida como {formato}')
    if not faixas:
        print('Nenhuma faixa encontrada no arquivo.')
        return 1

    print('Músicas no PC:')
    arquivos = ler_arquivos([Path(p) for p in (args.pastas or PASTAS_PADRAO)], usar_tags=not args.sem_tags)
    resultado = cruzar(faixas, arquivos)

    saida = Path(args.saida) if args.saida else csv_path.parent
    saida.mkdir(parents=True, exist_ok=True)
    rel = saida / f'relatorio - {csv_path.stem}.html'
    fal = saida / f'faltando - {csv_path.stem}.csv'
    gerar_html(rel, csv_path.stem, resultado, len(arquivos))
    gerar_csv(fal, resultado)

    conta = defaultdict(int)
    for _, cls, _ in resultado:
        conta[cls] += 1
    print(f'\nJá tem: {conta["tem"]} · outra versão: {conta["outra"]} · talvez: {conta["talvez"]} · faltam: {conta["falta"]}')
    print(f'Relatório: {rel}')
    print(f'Lista do que falta: {fal}')
    if not args.nao_abrir:
        webbrowser.open(rel.as_uri())
    return 0


if __name__ == '__main__':
    sys.exit(main())
