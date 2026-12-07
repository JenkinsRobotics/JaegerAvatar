"""Loading a .vrm or .glb as a pack (backend/model_pack.py, backend/pack_import.py): into a temporary library."""
import base64
import json
import struct
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
import model_pack
import pack_import
from jaeger_avatar.packs import load_pack, validate_catalog


def glb(scene, extra=b"\0" * 8):
    """A binary glTF 2 with this JSON part and a small binary part."""
    text = json.dumps(scene).encode()
    text += b" " * (-len(text) % 4)
    parts = struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(extra), b"BIN\0") + extra
    return struct.pack("<4sII", b"glTF", 2, 12 + len(parts)) + parts


VRM = glb({"asset": {"version": "2.0"}, "nodes": [{}], "meshes": [{}], "skins": [{}], "extensions": {"VRMC_vrm": {}}})


class ModelPackTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.library = Path(self.tmp.name) / "library"
        self.library.mkdir()
        self.app = SimpleNamespace(face=SimpleNamespace(AVATARS=self.library), settings={"player": {"avatar": ""}})
        pack_import.engine_check = load_pack            # this repository's validator stands in for the engine's
        self.addCleanup(pack_import.drop)

    def send(self, data, file="Mika Two.vrm", step=7):
        """Announce the file, then send it in small pieces: the last reply, or the first refusal."""
        post = lambda body: pack_import.answer(self.app, "POST", "/api/packs/import", body)
        code, reply = post({"file": file, "size": len(data)})
        upload = reply.get("upload")
        for at in range(0, len(data), step):
            if code != 200:
                break
            code, reply = post({"upload": upload, "data": base64.b64encode(data[at:at + step]).decode()})
        return code, reply

    def test_a_model_becomes_a_valid_pack_and_is_removed(self):
        code, reply = self.send(VRM)
        self.assertEqual((code, reply["pack"], reply["look"]), (200, "imported_mika_two", "model"))
        folder = self.library / "imported_mika_two"
        self.assertEqual((folder / "assets/model.vrm").read_bytes(), VRM)
        self.assertEqual([p["avatar"] for p in validate_catalog(self.library)], ["imported_mika_two"])
        render = load_pack(folder)["representations"]["model"]["presentation"]["render"]
        self.assertEqual((render["adapter"], render["asset"]), ("nori-vrm", "model.vrm"))
        self.assertEqual(self.send(VRM)[1]["pack"], "imported_mika_two_2")           # the same name again is a second pack
        listed = pack_import.answer(self.app, "GET", "/api/packs/imported", {})[1]["packs"]
        self.assertEqual(listed, ["imported_mika_two", "imported_mika_two_2"])
        self.app.settings["player"]["avatar"] = "imported_mika_two/model"
        remove = lambda pack: pack_import.answer(self.app, "POST", "/api/packs/import/remove", {"pack": pack})
        self.assertEqual(remove("imported_mika_two")[0], 409)                         # worn: not removed
        self.assertEqual(remove("imported_mika_two_2"), (200, {}))
        self.assertFalse((self.library / "imported_mika_two_2").exists())

    def test_only_an_imported_pack_can_be_removed(self):
        other = self.library / "imported_by_hand"
        other.mkdir()
        (other / "avatar.yaml").write_text("schema: avatar/v1\n")
        for pack in ("imported_by_hand", "../library", "vita", "", None):
            code, _ = pack_import.answer(self.app, "POST", "/api/packs/import/remove", {"pack": pack})
            self.assertEqual(code, 422, pack)
        self.assertTrue(other.exists())

    def test_what_is_not_a_model_is_refused_and_leaves_nothing(self):
        cut = VRM[:-4]
        no_character = glb({"nodes": [{}], "meshes": [{}]})
        for data, file in ((b"PK\x03\x04" + b"\0" * 40, "a.vrm"), (cut, "a.vrm"), (no_character, "a.vrm"), (no_character, "a.glb"), (VRM, "a.exe")):
            code, reply = self.send(data, file)
            self.assertEqual(code, 422, (file, reply))
        code, _ = pack_import.answer(self.app, "POST", "/api/packs/import", {"file": "a.vrm", "size": model_pack.LARGEST_MODEL + 1})
        self.assertEqual(code, 422)
        code, reply = pack_import.answer(self.app, "POST", "/api/packs/import", {"file": "a.vrm", "size": len(VRM)})
        more = base64.b64encode(VRM + b"more").decode()                               # more than was announced
        self.assertEqual(pack_import.answer(self.app, "POST", "/api/packs/import", {"upload": reply["upload"], "data": more})[0], 422)
        self.assertEqual(list(self.library.iterdir()), [])
        self.assertEqual(pack_import.upload, {})


if __name__ == "__main__":
    unittest.main()
