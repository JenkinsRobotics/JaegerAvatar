"""The workshop's loopback server.

    GET  /packs                         every pack: its looks, or what is wrong with it
    GET  /packs/<id>                    one pack: how each look works, who it is, its files, avatar.yaml, whether its sources match
    GET  /packs/<id>/file?path=         one of its files, as it is (a picture or a clip for the page to show)
    POST /packs/<id>/check {text}       {problem}: '' when the reader accepts this avatar.yaml
    POST /packs/<id>/save  {text}       replaces avatar.yaml, only with a version the reader accepts
    GET  /bench                         the looks on the bench
    POST /bench {look, size}            put a look on the bench (a body opened by the animation module)
    POST /bench/<id>/control {op, value}   /bench/<id>/close   /bench/all {op, value}

Only the workshop's own page may call it (Jaeger Agent's guard): it can change pack files.
"""
import json
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qsl, urlparse

from jaeger_agent.ui import guard
from jaeger_agent.ui.players import PlayerError
from jaeger_animation.avatar.packs import PackError

from . import editing, packs_view
from .bench import Bench

WEB = Path(__file__).resolve().parent / "web"
THEME = Path(__file__).resolve().parents[2] / "ui/studio"      # the Studio look: theme.css and the tokens it is built on
SHARED = {"/theme.css": "theme.css", "/aether-tokens.css": "aether-tokens.css"}


class Workshop:
    def __init__(self, root, port=0, most=5):     # four to compare, and the one in the preview window
        self.root = Path(root).resolve()
        self.catalog, self.state = self.root / "avatars", self.root / ".jaeger-avatar"
        self.bench = Bench(self.root, most=most)
        self.http = ThreadingHTTPServer(("127.0.0.1", port), handler(self))
        self.http.daemon_threads = True

    @property
    def url(self):
        return f"http://127.0.0.1:{self.http.server_port}/"

    def start(self):
        threading.Thread(target=self.http.serve_forever, daemon=True, name="pack-workshop").start()
        return self

    def stop(self):
        self.http.shutdown(); self.http.server_close()
        self.bench.close_all()

    def answer(self, method, path, body):
        """(status, data) for one request, or None for a path that is not a route."""
        parts = path.strip("/").split("/")
        if parts[0] == "packs":
            if method == "GET" and len(parts) == 3 and parts[2] == "file":
                return 200, packs_view.file_of(self.catalog, parts[1], body.get("path", ""))
            if method == "GET":
                return (200, packs_view.catalog(self.catalog)) if len(parts) == 1 else (200, packs_view.detail(self.catalog, parts[1]))
            if len(parts) == 3 and parts[2] == "check":
                return 200, {"problem": editing.check(self.catalog, parts[1], body.get("text"), self.state / "backup")}
            if len(parts) == 3 and parts[2] == "save":
                editing.save(self.catalog, parts[1], body.get("text"), self.state / "backup")
                return 200, packs_view.detail(self.catalog, parts[1])
        if parts[0] == "bench":
            if len(parts) == 1:
                return (200, self.bench.list()) if method == "GET" else (200, self.bench.open(body.get("look"), body.get("size", 256)))
            if method == "POST" and parts[1:] == ["all"]:
                return 200, self.bench.all_(body.get("op"), body.get("value"))
            if method == "POST" and len(parts) == 3 and parts[2] == "control":
                return 200, self.bench.control(parts[1], body.get("op"), body.get("value"))
            if method == "POST" and len(parts) == 3 and parts[2] == "close":
                self.bench.close(parts[1])
                return 200, {}
        return None


def handler(shop):
    class Handler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(WEB), **kwargs)

        def log_message(self, *args):
            pass

        def json(self, code, data):
            body = json.dumps(data).encode()
            self.send_response(code); self.send_header("Content-Type", "application/json"); self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)

        def route(self, method, body):
            why = guard.refused(self.headers, shop.http.server_port)
            if why:
                return self.json(403, {"error": why})
            path = self.path.split("?", 1)[0]
            try:
                found = shop.answer(method, path, body)
            except PlayerError as exc:
                return self.json(exc.code, {"error": str(exc)})
            except (PackError, ValueError) as exc:        # PackError is a ValueError: a pack or a request that cannot be met
                return self.json(400, {"error": str(exc)})
            if found and isinstance(found[1], Path):       # a pack's own file
                self.path = "/"; self.translate_path = lambda _path: str(found[1])
                return super().do_GET()
            if found:
                return self.json(*found)
            if method == "POST":
                return self.json(404, {"error": "No such route"})
            if path in SHARED:                             # the shell is this folder's own copy of NexusUI's (web/app-shell)
                self.path = "/" + SHARED[path]; self.directory = str(THEME)
            super().do_GET()

        def do_GET(self):
            self.route("GET", dict(parse_qsl(urlparse(self.path).query)))

        def do_POST(self):
            try:
                length = int(self.headers.get("Content-Length") or 0)
                if not 0 <= length <= guard.LARGEST_POST:
                    return self.json(413, {"error": "That is more than the workshop takes in one request"})
                body = json.loads(self.rfile.read(length) or b"{}")
                if not isinstance(body, dict):
                    raise ValueError
            except ValueError:
                return self.json(400, {"error": "Not a JSON object"})
            self.route("POST", body)

    return Handler
