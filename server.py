#!/usr/bin/env python3
"""Sert l'application et enregistre la progression dans SQLite (bibliothèque standard uniquement)."""
import json
import sqlite3
import string
import sys
from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DB_PATH = ROOT / "data" / "progression.db"
# Liste blanche : la base et les autres fichiers du dossier ne sont jamais servis.
STATIC = {"/", "/index.html", "/app.js", "/style.css", "/tokens.css", "/components.css"}
SYMBOLS = {"letters": set(string.ascii_uppercase), "numbers": {str(n) for n in range(11)}}
KINDS = {"seen", "correct", "wrong"}


def connect(path):
    db = sqlite3.connect(path)
    db.execute(
        """CREATE TABLE IF NOT EXISTS events (
             id INTEGER PRIMARY KEY,
             set_name TEXT NOT NULL,
             symbol TEXT NOT NULL,
             kind TEXT NOT NULL,
             created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"""
    )
    return db


def record(path, set_name, symbol, kind):
    if set_name not in SYMBOLS or symbol not in SYMBOLS[set_name] or kind not in KINDS:
        raise ValueError("événement invalide")
    with closing(connect(path)) as db, db:
        db.execute("INSERT INTO events (set_name, symbol, kind) VALUES (?, ?, ?)", (set_name, symbol, kind))


def summary(path):
    with closing(connect(path)) as db:
        rows = db.execute(
            """SELECT set_name, symbol, SUM(kind = 'seen'), SUM(kind = 'correct'), SUM(kind = 'wrong')
               FROM events GROUP BY set_name, symbol"""
        ).fetchall()
        days = db.execute("SELECT COUNT(DISTINCT date(created_at, 'localtime')) FROM events").fetchone()[0]
    return {
        "days": days,
        "items": [dict(zip(("set", "symbol", "seen", "correct", "wrong"), row)) for row in rows],
    }


def reset(path):
    with closing(connect(path)) as db, db:
        db.execute("DELETE FROM events")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, db_path, **kwargs):
        self.db_path = db_path
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def local_host(self):
        # Refuse un nom de domaine étranger qui pointerait vers cette machine (DNS rebinding).
        host = self.headers.get("Host", "").rsplit(":", 1)[0]
        if host in ("localhost", "127.0.0.1"):
            return True
        self.send_error(403)
        return False

    def reply(self, status, payload):
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not self.local_host():
            return
        path = self.path.split("?")[0]
        if path == "/api/progress":
            self.reply(200, summary(self.db_path))
        elif path in STATIC:
            super().do_GET()
        else:
            self.send_error(404)

    def do_HEAD(self):
        self.send_error(405)

    def do_POST(self):
        if not self.local_host():
            return
        # Exiger du JSON bloque les formulaires envoyés depuis un autre site.
        if self.path != "/api/events" or self.headers.get("Content-Type") != "application/json":
            return self.send_error(404)
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 < length <= 1000:
                raise ValueError("taille invalide")
            event = json.loads(self.rfile.read(length))
            record(self.db_path, event["set"], event["symbol"], event["kind"])
        except (ValueError, KeyError, TypeError):
            return self.reply(400, {"error": "événement invalide"})
        self.reply(201, {"ok": True})

    def do_DELETE(self):
        if not self.local_host():
            return
        if self.path != "/api/progress":
            return self.send_error(404)
        reset(self.db_path)
        self.reply(200, {"ok": True})


def make_server(port, db_path=DB_PATH):
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)
    return ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, db_path=db_path))


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8123
    print(f"Application : http://localhost:{port}  (Ctrl+C pour arrêter)")
    try:
        make_server(port).serve_forever()
    except KeyboardInterrupt:
        pass
