"""The avatar's background choice (backend/avatar_background.py): one value every screen reads, and what it refuses."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
import avatar_background  # noqa: E402


class Background(unittest.TestCase):
    def setUp(self):
        avatar_background.chosen = "room"

    def test_it_is_read_set_and_refused(self):
        ask = lambda method, body=None: avatar_background.answer(None, method, "/api/avatar/background", body or {"?": {}})  # noqa: E731
        self.assertEqual(ask("GET"), (200, {"background": "room"}))
        self.assertEqual(ask("POST", {"background": "green"}), (200, {"background": "green"}))
        self.assertEqual(ask("GET"), (200, {"background": "green"}))
        self.assertEqual(ask("POST", {"background": "clear"})[0], 400)     # clear is keyed from green by the screen
        self.assertEqual(ask("GET"), (200, {"background": "green"}))
        self.assertIsNone(avatar_background.answer(None, "GET", "/api/avatar", {}))


if __name__ == "__main__":
    unittest.main()
