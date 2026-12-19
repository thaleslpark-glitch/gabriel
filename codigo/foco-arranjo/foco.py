"""Manda um comando para o Remote Script FocoArranjo (porta 9878).

Uso: python foco.py [toggle|on|off|status]
Sai com codigo 0 se o Live respondeu, 2 se nao conseguiu falar com ele.
"""
import json
import socket
import sys

cmd = sys.argv[1] if len(sys.argv) > 1 else "toggle"
try:
    with socket.create_connection(("127.0.0.1", 9878), timeout=1.5) as s:
        s.settimeout(1.5)
        s.sendall((cmd + "\n").encode("utf-8"))
        resposta = s.makefile("r", encoding="utf-8").readline()
except OSError as e:
    print("FocoArranjo nao respondeu:", e)
    sys.exit(2)

print(resposta.strip())
try:
    sys.exit(0 if json.loads(resposta).get("ok") else 1)
except ValueError:
    sys.exit(1)
