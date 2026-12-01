"""The pack workshop: packs as the animation module's reader sees them, checked editing, and the bench.

It needs the animation module and Jaeger Agent, which live in the agent's environment (.agent-venv, Python 3.11 or
3.12). Run there:  .agent-venv/bin/python -m unittest tests.test_workshop
"""
import importlib.util
import json
import shutil
import tempfile
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HAVE = all(importlib.util.find_spec(name) for name in ("jaeger_animation", "jaeger_agent"))


@unittest.skipUnless(HAVE, "NOT RUN: the workshop's tests need the agent's environment (.agent-venv/bin/python -m unittest tests.test_workshop)")
class WorkshopTest(unittest.TestCase):
    def setUp(self):
        from jaeger_avatar.workshop.server import Workshop
        self.root = Path(tempfile.mkdtemp()).resolve(); self.addCleanup(shutil.rmtree, self.root, True)
        for pack in ("orbs", "emotes"):
            shutil.copytree(ROOT / "avatars" / pack, self.root / "avatars" / pack)
        self.shop = Workshop(self.root).start(); self.addCleanup(self.shop.stop)
        self.yaml = self.root / "avatars/orbs/avatar.yaml"

    def call(self, path, body=None, **headers):
        request = urllib.request.Request(self.shop.url.rstrip("/") + path, data=None if body is None else json.dumps(body).encode(),
                                         method="GET" if body is None else "POST", headers=headers)
        try:
            with urllib.request.urlopen(request, timeout=20) as reply:
                return reply.status, json.loads(reply.read())
        except urllib.error.HTTPError as error:
            return error.code, json.loads(error.read())

    def test_the_catalog_lists_each_pack_and_names_a_broken_one(self):
        (self.root / "avatars/broken").mkdir(); (self.root / "avatars/broken/avatar.yaml").write_text("schema: nothing\n")
        status, packs = self.call("/packs")
        self.assertEqual((status, [p["id"] for p in packs]), (200, ["broken", "emotes", "orbs"]))
        self.assertTrue(packs[0]["problem"]); self.assertEqual(packs[0]["looks"], [])
        orbs = packs[2]
        self.assertEqual((orbs["problem"], orbs["default_look"]), ("", "mochi"))
        self.assertTrue(all(look["body"] for look in orbs["looks"]))

    def test_one_pack_opened_up(self):
        status, pack = self.call("/packs/orbs")
        self.assertEqual(status, 200)
        self.assertEqual(pack["yaml"], self.yaml.read_text())
        self.assertEqual(pack["sources_problem"], "")
        self.assertIn("avatar.yaml", [f["path"] for f in pack["files"]])
        self.assertEqual(pack["bytes"], sum(f["bytes"] for f in pack["files"]))

    def test_how_each_look_works_is_read_from_the_pack(self):
        looks = {l["key"]: l for l in self.call("/packs/orbs")[1]["looks"]}
        mochi = looks["mochi"]
        self.assertEqual((mochi["drawn_by"], mochi["adapter"], mochi["asset"]), ("the clip players", "math", "orbs.py"))
        self.assertIn("breathing", mochi["expressions"])
        rig = next(l for l in looks.values() if l["format"] == "avatar/rig-v1")
        self.assertEqual((rig["drawn_by"], rig["expressions"]), ("the renderer page", []))

    def test_a_packs_own_files_are_handed_out_and_nothing_else(self):
        with urllib.request.urlopen(self.shop.url + "packs/orbs/file?path=avatar.yaml", timeout=10) as reply:
            self.assertEqual(reply.read(), self.yaml.read_bytes())
        files = self.call("/packs/orbs")[1]["files"]
        self.assertTrue(any(f["kind"] == "script" and f["played"] for f in files))
        for bad in ("../emotes/avatar.yaml", "/etc/passwd", "nothing.png", "", "sources"):
            self.assertEqual(self.call(f"/packs/orbs/file?path={bad}")[0], 400, bad)

    def test_one_file_of_a_pack_plays_on_the_bench(self):
        gif = next(f["path"] for f in self.call("/packs/emotes")[1]["files"] if f["played"] and f["kind"] == "picture")
        status, row = self.call("/bench", {"look": f"asset:avatars/emotes/{gif}", "size": 64})
        self.assertEqual((status, row["status"]), (200, ""))

    def test_a_pack_is_named_by_its_id_never_a_path(self):
        for name in ("..", "nobody", "ORBS", "orbs%2F..", ".%2e"):
            self.assertEqual(self.call(f"/packs/{name}")[0], 400, name)

    def test_check_asks_the_reader_and_changes_nothing(self):
        before = self.yaml.read_bytes()
        self.assertEqual(self.call("/packs/orbs/check", {"text": self.yaml.read_text()}), (200, {"problem": ""}))
        status, answer = self.call("/packs/orbs/check", {"text": "schema: something/else\n"})
        self.assertEqual(status, 200); self.assertIn("avatar/v1", answer["problem"])
        self.assertEqual(self.call("/packs/orbs/check", {"text": "not: [closed"})[1]["problem"] != "", True)
        self.assertEqual(self.yaml.read_bytes(), before)

    def test_save_keeps_only_what_the_reader_accepts(self):
        before = self.yaml.read_text()
        better = before.replace("name: Orbs", "name: Orbs Two", 1)
        self.assertNotEqual(better, before)
        status, pack = self.call("/packs/orbs/save", {"text": better})
        self.assertEqual((status, pack["name"]), (200, "Orbs Two"))
        self.assertEqual(self.yaml.read_text(), better)
        self.assertEqual((self.root / ".jaeger-avatar/backup/orbs.avatar.yaml").read_text(), before)     # the file as it was
        for bad in ("schema: nope\n", better.replace("avatar: orbs", "avatar: someone_else", 1), better.replace("orbs.py", "gone.py"), None, "x" * 500_000):
            status, answer = self.call("/packs/orbs/save", {"text": bad})
            self.assertEqual(status, 400, bad if bad is None else bad[:30]); self.assertTrue(answer["error"])
            self.assertEqual(self.yaml.read_text(), better)

    def test_the_bench_opens_looks_as_bodies_and_commands_them(self):
        status, first = self.call("/bench", {"look": "orbs", "size": 64})
        self.assertEqual((status, first["look"], first["size"]), (200, "orbs", 64))
        self.assertIn("/view/index.html?token=", first["viewer"])                              # the animation module's own stream viewer
        self.call("/bench", {"look": "emotes", "size": 64})
        self.assertEqual(self.call(f"/bench/{first['id']}/control", {"op": "emotion", "value": "working"}), (200, {"ok": True}))
        status, each = self.call("/bench/all", {"op": "emotion", "value": "working"})
        self.assertEqual(status, 200); self.assertEqual(len(each), 2)
        self.assertEqual([r["ok"] for r in each.values()].count(True) >= 1, True)              # each look answers for itself
        self.assertEqual(self.call(f"/bench/{first['id']}/control", {"op": "format_disk"})[0], 400)
        self.assertEqual(self.call("/bench", {"look": "../orbs"})[0], 400)
        self.assertEqual(self.call(f"/bench/{first['id']}/close", {}), (200, {}))
        self.assertEqual(len(self.call("/bench")[1]), 1)

    def test_a_look_on_the_bench_is_really_drawn_by_the_engine(self):
        from jaeger_animation.avatar.stream import parse
        _, row = self.call("/bench", {"look": "orbs", "size": 32})
        stream = row["viewer"].replace("/view/index.html", "/stream")
        with urllib.request.urlopen(stream, timeout=20) as reader:
            deadline = time.monotonic() + 15
            while time.monotonic() < deadline:
                w, h, _n = parse(reader.read(8)); pixels = reader.read(w * h * 3)
                if w and any(pixels):
                    break
            else:
                self.fail("no picture from the engine")
        self.assertEqual((w, h), (32, 32))

    def test_only_the_workshops_own_page_may_call_it(self):
        own = self.shop.url.rstrip("/")
        self.assertEqual(self.call("/packs", None, Origin=own)[0], 200)
        self.assertEqual(self.call("/packs/orbs/save", {"text": "x"}, Origin="https://evil.example")[0], 403)
        self.assertEqual(self.call("/bench", {"look": "orbs"}, Host="evil.example")[0], 403)
        self.assertEqual(self.call("/nowhere", {})[0], 404)

    def test_the_page_and_the_studio_theme_are_served(self):
        for path, has in (("/", "Jaeger Avatar · Packs"), ("/theme.css", ".demo-page"), ("/aether-tokens.css", "--aether-"), ("/main.js", "mountAppShell"),
                          ("/app-shell/app-shell.js", "mountAppShell"), ("/tabs/preview.js", "previewTab")):
            with urllib.request.urlopen(self.shop.url.rstrip("/") + path, timeout=10) as reply:
                self.assertIn(has, reply.read().decode(), path)


@unittest.skipUnless(HAVE, "NOT RUN: needs the agent's environment")
class PushPacksTest(unittest.TestCase):
    """Packs are developed here and sent to Jaeger Agent, which ships the official ones."""
    def setUp(self):
        import importlib.util as u
        spec = u.spec_from_file_location("push_packs", ROOT / "scripts/push_packs.py"); self.push = u.module_from_spec(spec); spec.loader.exec_module(self.push)
        self.dir = Path(tempfile.mkdtemp()).resolve(); self.addCleanup(shutil.rmtree, self.dir, True)
        self.here, self.there = self.dir / "here", self.dir / "official"
        for pack in ("orbs", "emotes"):
            shutil.copytree(ROOT / "avatars" / pack, self.here / pack)
        shutil.copytree(ROOT / "avatars/orbs", self.there / "orbs"); (self.there / "only_official").mkdir()

    def test_it_says_what_differs_and_writes_only_when_told(self):
        self.assertEqual(self.push.compare(self.here, self.there), ({"emotes": "new", "orbs": "same"}, ["only_official"]))
        (self.here / "orbs/avatar.yaml").write_text((self.here / "orbs/avatar.yaml").read_text().replace("name: Orbs", "name: Orbs Two", 1))
        self.assertEqual(self.push.compare(self.here, self.there)[0]["orbs"], "changed")
        self.push.push(self.here, self.there, ["orbs", "emotes"])
        self.assertEqual(self.push.compare(self.here, self.there), ({"emotes": "same", "orbs": "same"}, ["only_official"]))
        self.assertTrue((self.there / "only_official").is_dir())                    # what only Jaeger Agent has is left alone
        self.assertEqual(sorted(p.name for p in self.there.iterdir()), ["emotes", "only_official", "orbs"])

    def test_a_pack_the_reader_refuses_is_named_and_never_sent(self):
        (self.here / "emotes/avatar.yaml").write_text("schema: nope\n")
        self.assertTrue(self.push.compare(self.here, self.there)[0]["emotes"].startswith("refused"))


class NoPipelineOfItsOwnTest(unittest.TestCase):
    def test_the_workshop_draws_nothing_itself(self):
        """Its pages hold no renderer: no canvas drawing, no three.js, no rig. A look is shown as the engine's stream viewer."""
        for page in (p for p in (ROOT / "jaeger_avatar/workshop/web").rglob("*") if p.is_file()):
            text = page.read_text()
            for banned in ("getContext(", "three", "WebGLRenderer", "requestAnimationFrame", "render-", "rig.js"):
                self.assertNotIn(banned, text, f"{page.name} has {banned}")
        for module in (ROOT / "jaeger_avatar/workshop").glob("*.py"):
            self.assertNotIn("import yaml", module.read_text(), f"{module.name} parses packs itself")


if __name__ == "__main__":
    unittest.main()
