# Local test server that never caches, so a reload always shows the latest build.
# Run from this folder:  python3 dev-server.py   then open http://localhost:5198
import http.server, socketserver

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(('', 5198), NoCache) as s:
    s.serve_forever()
