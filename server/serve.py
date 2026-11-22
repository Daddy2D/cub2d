#!/usr/bin/env python3
"""Local static server for the standalone CUBORO build.

Listens on 127.0.0.1 only, so the app is available on this laptop without a
network. The port must stay fixed: browser data is tied to the origin.
"""
import http.server
import os
import socketserver
import sys
import threading
import webbrowser
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(os.path.realpath(sys.argv[1] if len(sys.argv) > 1 else "dist"))
HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8080"))
URL = "http://%s:%d/" % (HOST, PORT)

MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".map": "application/json; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
}


class Handler(http.server.BaseHTTPRequestHandler):
    server_version = "CUBORO/1.0"

    def log_message(self, fmt, *args):
        pass

    def _send(self, body, content_type, cache, head=False):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if not head:
            self.wfile.write(body)

    def _not_found(self, head=False):
        body = b"Not found"
        self.send_response(404)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if not head:
            self.wfile.write(body)

    def _serve(self, head=False):
        path = unquote(urlparse(self.path).path)
        if path == "/__cuboro_health":
            self._send(b"ok", "text/plain; charset=utf-8", "no-store", head)
            return

        rel = path.lstrip("/") or "index.html"
        candidate = Path(os.path.realpath(str(ROOT / rel)))
        if os.path.commonpath([str(ROOT), str(candidate)]) != str(ROOT):
            self._not_found(head)
            return
        if candidate.is_dir():
            candidate = candidate / "index.html"
        if not candidate.is_file():
            if "." in os.path.basename(rel):
                self._not_found(head)
                return
            candidate = ROOT / "index.html"

        try:
            body = candidate.read_bytes()
        except OSError:
            self._not_found(head)
            return

        suffix = candidate.suffix.lower()
        content_type = MIME.get(suffix, "application/octet-stream")
        cache = "public, max-age=31536000, immutable" if "/assets/" in path else "no-cache"
        self._send(body, content_type, cache, head)

    def do_GET(self):
        self._serve(False)

    def do_HEAD(self):
        self._serve(True)


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def main():
    try:
        httpd = Server((HOST, PORT), Handler)
    except OSError as error:
        print("Не удалось занять %s: %s" % (URL, error), file=sys.stderr)
        print("Закройте другую копию CUBORO или освободите порт %d." % PORT, file=sys.stderr)
        return 1

    print("CUBORO: %s" % URL)
    if os.environ.get("OPEN", "1") != "0":
        threading.Timer(0.4, lambda: webbrowser.open(URL)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
