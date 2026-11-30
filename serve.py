#!/usr/bin/env python3
"""Servidor local con peticiones Range, para que el reproductor pueda saltar
y sincronizar la letra. Uso, desde esta carpeta:

    python3 serve.py
    python3 serve.py 8080
"""
from __future__ import annotations

import os
import sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler


class RangeRequestHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def _open(self):
        path = self.translate_path(self.path)
        try:
            return open(path, "rb"), os.fstat(os.stat(path).st_ino if False else path)
        except OSError:
            self.send_error(404, "File not found")
            return None, None

    def _parse_range(self, size):
        header = self.headers.get("Range")
        if not header or not header.startswith("bytes="):
            return None
        spec = header.split("=", 1)[1].split(",")[0].strip()
        start_s, _, end_s = spec.partition("-")
        try:
            if start_s:
                start = int(start_s)
                end = int(end_s) if end_s else size - 1
            else:
                start = max(size - int(end_s), 0)
                end = size - 1
        except ValueError:
            return "invalid"
        if start < 0 or start >= size or end < start:
            return "unsatisfiable"
        return start, min(end, size - 1)

    def send_head(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            for name in ("index.html", "index.htm"):
                candidate = os.path.join(path, name)
                if os.path.isfile(candidate):
                    path = candidate
                    break
            else:
                self.send_error(404, "File not found")
                return None
        try:
            f = open(path, "rb")
        except OSError:
            self.send_error(404, "File not found")
            return None
        fs = os.fstat(f.fileno())
        size = fs.st_size
        ctype = self.guess_type(path)
        rng = self._parse_range(size)
        if rng == "invalid":
            f.close()
            self.send_error(400, "Invalid Range")
            return None
        if rng == "unsatisfiable":
            f.close()
            self.send_error(416, "Range Not Satisfiable")
            return None
        if rng:
            start, end = rng
            self.send_response(206)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.send_header("Content-Length", str(end - start + 1))
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Last-Modified", self.date_time_string(fs.st_mtime))
            self.end_headers()
            self._range = (start, end)
            return f
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(size))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Last-Modified", self.date_time_string(fs.st_mtime))
        self.end_headers()
        self._range = None
        return f

    def do_GET(self):
        f = self.send_head()
        if not f:
            return
        try:
            rng = getattr(self, "_range", None)
            if rng:
                start, end = rng
                f.seek(start)
                remaining = end - start + 1
                while remaining > 0:
                    chunk = f.read(min(65536, remaining))
                    if not chunk:
                        break
                    try:
                        self.wfile.write(chunk)
                    except BrokenPipeError:
                        break
                    remaining -= len(chunk)
            else:
                self.copyfile(f, self.wfile)
        finally:
            f.close()

    def log_message(self, format, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), format % args))


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    server = ThreadingHTTPServer(("0.0.0.0", port), RangeRequestHandler)
    print(f"Sirviendo en http://localhost:{port}/  (Ctrl+C para salir)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print()
        server.server_close()


if __name__ == "__main__":
    main()
