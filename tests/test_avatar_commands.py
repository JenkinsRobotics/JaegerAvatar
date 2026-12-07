"""The avatar's command log (backend/avatar_commands.py): what is kept, who is named as asking, and the route."""
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
import avatar_commands as log

try:
    from jaeger_agent.ui.avatar import AvatarView
except ImportError:
    AvatarView = None


class Sound(list):
    marks, cues = [(0.1, 0.2, "p")], [{"at": 0.3, "call": {"emotion": "joy"}}]


class Body:
    def __init__(self):
        self.told, self.on_cue = [], lambda call: self.told.append(("cue", call))
        self.player = self

    def control(self, op, value=None, ttl_ms=0):
        self.told.append((op, value))
        return {"ok": op != "act", "error": "no such move" if op == "act" else ""}

    def play(self, *a, **k): self.told.append(("play",))
    def stop(self): pass


class LogTest(unittest.TestCase):
    def setUp(self):
        log.answer(None, "POST", "/api/avatar/commands/clear", {})

    def test_it_keeps_only_the_last_and_counts_all(self):
        before = log.answer(None, "GET", "/api/avatar/commands", {})[1]["total"]
        for n in range(log.KEPT + 5):
            log.note("emotion", str(n))
        got = log.answer(None, "GET", "/api/avatar/commands", {})[1]
        self.assertEqual(len(got["commands"]), log.KEPT)
        self.assertEqual(got["total"], before + log.KEPT + 5)
        self.assertEqual(got["commands"][-1]["value"], str(log.KEPT + 4))
        self.assertEqual(got["commands"][-1]["source"], "app")
        self.assertIsNone(log.answer(None, "GET", "/api/avatar", {}))

    @unittest.skipUnless(AvatarView, "jaeger_agent is not installed (run with .agent-venv/bin/python)")
    def test_the_agents_avatar_is_observed(self):
        log.install()
        log.install()                                   # twice is once
        view = AvatarView(SimpleNamespace(enabled=False, library_dir="", pack="", representation="", width=1, height=1))
        view.body = body = Body()
        view.snapshot()                                 # where a newly opened body's cues come under watch
        view.control("act", "wave")                     # a screen's button
        view.event("feeling", "joy")                    # the loop's event
        view.play(Sound([0.0] * 24000), 24000)          # a line handed to her mouth
        body.on_cue({"emotion": "joy"})                 # a move the line carries, at its moment
        rows = log.answer(None, "GET", "/api/avatar/commands", {})[1]["commands"]
        self.assertEqual([(r["kind"], r["value"], r["source"]) for r in rows],
                         [("act", "wave", "app"), ("emotion", "joy", "agent: feeling"), ("speech", None, "voice"),
                          ("cue", {"emotion": "joy"}, "speech cue")])
        self.assertEqual((rows[0]["ok"], rows[0]["error"]), (False, "no such move"))
        self.assertEqual((rows[2]["duration_s"], rows[2]["marks"], rows[2]["cues"]), (1.0, [[0.1, 0.2, "p"]], 1))
        self.assertEqual(body.told, [("act", "wave"), ("emotion", "joy"), ("play",), ("cue", {"emotion": "joy"})])     # and the avatar still got each


if __name__ == "__main__":
    unittest.main()
