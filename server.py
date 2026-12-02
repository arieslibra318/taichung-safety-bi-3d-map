import os
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent


class SafetyMapHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".glb": "model/gltf-binary",
    }

    def log_message(self, format, *args):
        pass

    def do_GET(self):
        clean_path = self.path.split("?", 1)[0]
        if (
            clean_path in ("/.env", "/scripts", "/server.py")
            or clean_path.startswith("/scripts/")
            or clean_path.startswith("/data/raw/")
        ):
            self.send_error(HTTPStatus.FORBIDDEN, "Forbidden")
            return
        super().do_GET()


class DedicatedHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True


def main():
    port = int(os.environ.get("PORT", "8769"))
    handler = partial(SafetyMapHandler, directory=str(BASE_DIR))
    server = DedicatedHTTPServer(("127.0.0.1", port), handler)
    print(f"Taichung Safety BI 3D Map server running on http://127.0.0.1:{port}/", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
