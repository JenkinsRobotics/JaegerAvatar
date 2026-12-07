"""./run.sh --omni: the first start writes Omni's settings and keeps the avatar that was on stage."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
import omni_settings


class OmniSettingsTest(unittest.TestCase):
    def test_the_first_start_takes_omnis_model_and_keeps_the_avatar(self):
        root = Path(tempfile.mkdtemp())
        (root / "agent").mkdir()
        (root / "agent/operator.json").write_text(json.dumps(
            {"avatar": {"pack": "vita"}, "voice": {"voice": "af_bella", "hearing": "base.en"}}))
        self.assertTrue(omni_settings.seed(root / "omni"))
        made = json.loads((root / "omni/operator.json").read_text())
        self.assertEqual(made["avatar"], {"pack": "vita"})
        self.assertEqual((made["voice"]["voice"], made["voice"]["hearing"]), ("af_bella", "large-v3-turbo"))
        self.assertEqual(made["agent"]["provider"], "omni-mlx")

    def test_settings_already_there_are_left_alone_and_no_standard_state_is_fine(self):
        root = Path(tempfile.mkdtemp())
        self.assertTrue(omni_settings.seed(root / "omni"))
        (root / "omni/operator.json").write_text("{}")
        self.assertFalse(omni_settings.seed(root / "omni"))
        self.assertEqual((root / "omni/operator.json").read_text(), "{}")


if __name__ == "__main__":
    unittest.main()
