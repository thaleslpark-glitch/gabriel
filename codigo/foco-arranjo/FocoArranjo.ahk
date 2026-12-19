; FocoArranjo.ahk  (AutoHotkey v2)
; Atalhos de "modo foco" para o Ableton Live 12, estilo Live 9.
; So funcionam com a janela do Live em primeiro plano.
;
;   Ctrl+Alt+F        esconde Browser + Clip/Device View e foca no Arrangement
;                     (aperte de novo para restaurar o que estava aberto)
;   Ctrl+Alt+Shift+F  igual ao de cima + liga/desliga tela cheia (F11)
;
; Precisa do Remote Script "FocoArranjo" ativo no Live (veja LEIA-ME.md).
; Se ele nao responder, o script manda Ctrl+Alt+B e Ctrl+Alt+3 como plano B
; (sao toggles "cegos": se algo ja estava fechado, ele abre).
#Requires AutoHotkey v2.0
#SingleInstance Force

PYTHONW := EnvGet("LOCALAPPDATA") "\Python\bin\pythonw.exe"
if !FileExist(PYTHONW)
    PYTHONW := "pythonw.exe"
FOCO_PY := A_ScriptDir "\foco.py"

#HotIf WinActive("ahk_exe Ableton Live 12 Suite.exe") || WinActive("ahk_exe Ableton Live 12 Standard.exe") || WinActive("ahk_exe Ableton Live 12 Intro.exe")

^!f:: AlternarFoco()

^!+f:: {
    AlternarFoco()
    Send "{F11}"
}

#HotIf

AlternarFoco() {
    codigo := RunWait('"' PYTHONW '" "' FOCO_PY '" toggle', A_ScriptDir, "Hide")
    if (codigo != 0) {
        ; Plano B sem o Remote Script: toggles nativos do Live 12.
        Send "^!b"   ; Browser
        Send "^!3"   ; Clip View
        ToolTip "FocoArranjo nao respondeu: usei os atalhos nativos (toggle)"
        SetTimer () => ToolTip(), -2500
    }
}
