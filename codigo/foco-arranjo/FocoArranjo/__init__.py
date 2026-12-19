# FocoArranjo - Remote Script para Ableton Live 12
# Esconde Browser e Detail View (Clip/Device) e deixa so o Arrangement na tela.
# Um segundo pedido restaura o que estava aberto antes.
#
# Escuta comandos de texto em 127.0.0.1:9878 (uma linha por conexao):
#   toggle   -> entra/sai do modo foco
#   on       -> entra no modo foco
#   off      -> restaura o layout salvo
#   status   -> mostra o que esta visivel
# Responde uma linha JSON.
#
# Tudo roda na thread principal do Live (update_display, ~10x por segundo),
# entao nao ha risco de mexer na API fora da thread certa.
from __future__ import absolute_import, print_function, unicode_literals

import json
import socket

from _Framework.ControlSurface import ControlSurface

HOST = "127.0.0.1"
PORT = 9878
# Paineis que a API do Live deixa esconder/mostrar com estado conhecido.
PAINEIS = ("Browser", "Detail")


def create_instance(c_instance):
    return FocoArranjo(c_instance)


class FocoArranjo(ControlSurface):
    def __init__(self, c_instance):
        ControlSurface.__init__(self, c_instance)
        self._salvo = None  # layout antes do foco; None = fora do modo foco
        self._server = None
        try:
            self._server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            self._server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            self._server.bind((HOST, PORT))
            self._server.listen(4)
            self._server.setblocking(False)
            self.log_message("FocoArranjo ouvindo em %s:%d" % (HOST, PORT))
        except Exception as e:
            self.log_message("FocoArranjo: nao abriu a porta %d: %s" % (PORT, e))
            self._server = None

    # ---- layout ---------------------------------------------------------
    def _view(self):
        return self.application().view

    def _estado(self):
        v = self._view()
        estado = dict((p, bool(v.is_view_visible(p))) for p in PAINEIS)
        estado["Arranger"] = bool(v.is_view_visible("Arranger"))
        estado["foco"] = self._salvo is not None
        return estado

    def _entrar(self):
        v = self._view()
        if self._salvo is None:
            self._salvo = self._estado()
        v.show_view("Arranger")
        v.focus_view("Arranger")
        for p in PAINEIS:
            if v.is_view_visible(p):
                v.hide_view(p)

    def _sair(self):
        v = self._view()
        salvo = self._salvo
        self._salvo = None
        if salvo is None:
            return
        if not salvo.get("Arranger", True):
            v.show_view("Session")
        for p in PAINEIS:
            if salvo.get(p):
                v.show_view(p)

    def _executar(self, cmd):
        cmd = (cmd or "").strip().lower()
        if cmd == "toggle":
            if self._salvo is None:
                self._entrar()
            else:
                self._sair()
        elif cmd == "on":
            self._entrar()
        elif cmd == "off":
            self._sair()
        elif cmd != "status":
            return {"ok": False, "erro": "comando desconhecido: " + cmd}
        r = self._estado()
        r["ok"] = True
        return r

    # ---- socket (nao bloqueante, na thread principal) --------------------
    def update_display(self):
        ControlSurface.update_display(self)
        if self._server is None:
            return
        for _ in range(4):
            try:
                conn, _addr = self._server.accept()
            except (BlockingIOError, socket.error):
                return
            try:
                conn.settimeout(0.5)
                dados = conn.recv(256).decode("utf-8", "ignore")
                try:
                    resposta = self._executar(dados)
                except Exception as e:
                    resposta = {"ok": False, "erro": str(e)}
                conn.sendall((json.dumps(resposta) + "\n").encode("utf-8"))
            except Exception as e:
                self.log_message("FocoArranjo: erro na conexao: %s" % e)
            finally:
                try:
                    conn.close()
                except Exception:
                    pass

    def disconnect(self):
        if self._server is not None:
            try:
                self._server.close()
            except Exception:
                pass
            self._server = None
        ControlSurface.disconnect(self)
