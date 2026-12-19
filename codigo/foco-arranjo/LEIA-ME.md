# Navegação estilo Live 9 no Live 12

Objetivo: um atalho só que esconde os painéis e deixa o Arrangement ocupando a tela,
e o mesmo atalho traz tudo de volta.

## 1. O que o Live 12 já faz sozinho (Windows)

Fonte: manual do Live 12, cap. 42 (Keyboard Shortcuts).

| Ação | Atalho |
|---|---|
| Session ↔ Arrangement | Tab |
| Browser | Ctrl+Alt+B (ou Ctrl+Alt+5) |
| Clip View | Ctrl+Alt+3 |
| Device View | Ctrl+Alt+4 |
| Alternar Clip/Device | Shift+Tab ou F12 |
| Info View | Shift+? |
| Groove Pool | Ctrl+Alt+6 |
| Learn View (ajuda) | Ctrl+Alt+7 |
| Mixer no Arrangement | Ctrl+Alt+M |
| In/Out | Ctrl+Alt+I |
| Sends | Ctrl+Alt+S |
| Return Tracks | Ctrl+Alt+R |
| Overview | Ctrl+Alt+O |
| Vídeo | Ctrl+Alt+V |
| Tela cheia | F11 |
| Segunda janela | Ctrl+Shift+W |

O que falta: não existe comando "esconder tudo" nem modo foco, todos os atalhos
acima são toggles individuais, e o Live 12 não deixa remapear comandos do menu
(o Key Map, Ctrl+K, só mapeia teclas para controles/parâmetros). O Options.txt
também não tem opção de layout; a única citada no manual é `-DisableHotKeyLatching`.

## 2. A solução desta pasta

- `FocoArranjo/` é um Remote Script pequeno e separado do AbletonMCP (porta 9878).
  Ele usa a API do Live, que sabe se cada painel está aberto: guarda o layout atual,
  esconde Browser e Detail View (Clip + Device), mostra e foca o Arrangement.
  No segundo comando restaura exatamente o que estava aberto.
- `foco.py` manda o comando (`toggle`, `on`, `off`, `status`).
- `FocoArranjo.ahk` (AutoHotkey v2) liga isso a uma tecla, só com o Live em foco:
  - **Ctrl+Alt+F**: modo foco liga/desliga
  - **Ctrl+Alt+Shift+F**: o mesmo + tela cheia (F11)
  - Se o Remote Script não responder, manda Ctrl+Alt+B e Ctrl+Alt+3 como plano B.

Limite da API: Info View, Mixer/In-Out/Sends do Arrangement e Groove Pool não podem
ser lidos nem trocados por Remote Script. Feche-os uma vez com os atalhos nativos;
o Live lembra desse estado no set e o modo foco não reabre.

## 3. Instalação

1. Instale o AutoHotkey v2 (https://www.autohotkey.com ou `winget install AutoHotkey.AutoHotkey`).
2. Rode `instalar.ps1` (copia o Remote Script para
   `Documentos\Ableton\User Library\Remote Scripts\FocoArranjo` e cria um atalho
   do .ahk na pasta Inicializar do Windows). Pode rodar com o Live aberto.
3. **Salve seus sets** e reinicie o Live quando for conveniente (scripts novos só
   aparecem depois de reiniciar).
4. Settings (Ctrl+,) > Link, Tempo & MIDI > Control Surface: escolha **FocoArranjo**
   num slot livre, Input/Output = None. Deixe o AbletonMCP no slot dele.
5. Dê dois cliques em `FocoArranjo.ahk` (ou reinicie o Windows).
6. Teste: `python foco.py status` deve responder um JSON com `"ok": true`.

## 4. Alternativa com Max for Live

Um device M4L com `live.object` em `live_app view` pode chamar `show_view`/`hide_view`
igual ao Remote Script, mas precisa estar carregado em cada set (ou no template) e
continua sem acesso a uma tecla global. O Remote Script vale para todos os sets.
