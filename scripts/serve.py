#!/usr/bin/env python3
"""Static file server with HTTP Range support (needed for audio seeking).

Usage: python3 scripts/serve.py [port]
"""

from __future__ import annotations

import mimetypes
import os
import re
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

mimetypes.add_type("text/vtt", ".vtt")
mimetypes.add_type("audio/mp4", ".m4a")
mimetypes.add_type("application/json", ".json")

RANGE_RE = re.compile(r"^bytes=(\d*)-(\d*)$")


class RangeHandler(SimpleHTTPRequestHandler):
    range_start: int | None = None
    range_end: int | None = None

    def send_head(self):
        self.range_start = None
        self.range_end = None
        path = self.translate_path(self.path)
        if os.path.isdir(path) or not self.headers.get("Range"):
            return super().send_head()

        match = RANGE_RE.match(self.headers["Range"].strip())
        if not match:
            return super().send_head()

        try:
            file = open(path, "rb")
        except OSError:
            self.send_error(404, "File not found")
            return None

        size = os.fstat(file.fileno()).st_size
        start_raw, end_raw = match.groups()
        if start_raw:
            start = int(start_raw)
            end = int(end_raw) if end_raw else size - 1
        elif end_raw:  # suffix range: last N bytes
            start = max(size - int(end_raw), 0)
            end = size - 1
        else:
            file.close()
            return super().send_head()

        end = min(end, size - 1)
        if start > end or start >= size:
            file.close()
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.end_headers()
            return None

        self.range_start, self.range_end = start, end
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Last-Modified", self.date_time_string(os.fstat(file.fileno()).st_mtime))
        self.end_headers()
        file.seek(start)
        return file

    def copyfile(self, source, outputfile):
        try:
            if self.range_start is None or self.range_end is None:
                return super().copyfile(source, outputfile)
            remaining = self.range_end - self.range_start + 1
            while remaining > 0:
                chunk = source.read(min(64 * 1024, remaining))
                if not chunk:
                    break
                outputfile.write(chunk)
                remaining -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            # The browser closed the audio stream (pause/seek); nothing to do.
            pass

    def end_headers(self):
        if self.range_start is None:
            self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def log_message(self, fmt, *args):
        if args and str(args[1]).startswith(("2", "3")):
            return
        super().log_message(fmt, *args)


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    handler = partial(RangeHandler, directory=root)
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
    print(f"Serving {root}")
    print(f"  Studio:    http://127.0.0.1:{port}/studio/")
    print(f"  Prototype: http://127.0.0.1:{port}/exploratory-audio/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
