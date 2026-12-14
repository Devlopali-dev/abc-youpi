import json
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import server


class ProgressionTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.http = server.make_server(0, Path(folder.name) / "test.db")
        threading.Thread(target=self.http.serve_forever, daemon=True).start()
        self.addCleanup(self.http.server_close)
        self.addCleanup(self.http.shutdown)
        self.base = f"http://127.0.0.1:{self.http.server_port}"

    def call(self, path, method="GET", data=None, headers=None):
        body = None if data is None else json.dumps(data).encode()
        request = Request(self.base + path, data=body, method=method,
                          headers=headers or {"Content-Type": "application/json"})
        with urlopen(request) as response:
            return response.status, response.read()

    def status(self, *args, **kwargs):
        try:
            return self.call(*args, **kwargs)[0]
        except HTTPError as error:
            return error.code

    def progress(self):
        return json.loads(self.call("/api/progress")[1])

    def test_record_summarize_reset(self):
        for kind in ("seen", "correct", "correct", "wrong"):
            self.assertEqual(self.status("/api/events", "POST", {"set": "letters", "symbol": "A", "kind": kind}), 201)
        self.assertEqual(self.progress(), {
            "days": 1, "items": [{"set": "letters", "symbol": "A", "seen": 1, "correct": 2, "wrong": 1}]})
        self.assertEqual(self.status("/api/progress", "DELETE"), 200)
        self.assertEqual(self.progress(), {"days": 0, "items": []})

    def test_rejects_bad_events(self):
        for event in ({"set": "letters", "symbol": "11", "kind": "seen"}, {"set": "x"}, []):
            self.assertEqual(self.status("/api/events", "POST", event), 400)
        form = {"Content-Type": "text/plain"}
        self.assertEqual(self.status("/api/events", "POST", {}, form), 404)

    def test_only_app_files_are_served(self):
        self.assertEqual(self.status("/app.js"), 200)
        for path in ("/server.py", "/data/progression.db", "/.claude/launch.json", "/../etc/hosts"):
            self.assertEqual(self.status(path), 404, path)
        self.assertEqual(self.status("/api/progress", headers={"Host": "evil.example"}), 403)


if __name__ == "__main__":
    unittest.main()
