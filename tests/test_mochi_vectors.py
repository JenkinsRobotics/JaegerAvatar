import hashlib
import copy
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

from jaeger_avatar.packs import check_vector_clip, load_pack, PackError

ROOT = Path(__file__).resolve().parents[1]
ASSET = ROOT / 'avatars/mochi/assets/vector/classic.json'


class MochiVectors(unittest.TestCase):
    def test_rebuild_is_deterministic_and_studio_copies_match(self):
        subprocess.run(['node', 'scripts/build_vector_performances.mjs', '--check'], cwd=ROOT, check=True, capture_output=True)

    def test_originals_and_identity_are_preserved(self):
        mochi = load_pack(ROOT / 'avatars/mochi', verify_sources=True)
        jaeger = load_pack(ROOT / 'avatars/jaeger', verify_sources=True)
        self.assertEqual(mochi['avatar'], 'mochi')
        self.assertEqual(mochi['default_representation'], 'mochi')
        self.assertNotIn('classic_vector', jaeger['representations'])
        data = json.loads(ASSET.read_text())
        self.assertEqual(len(data['clips']), 10)
        pairs = json.loads((ASSET.parent / 'pairs.json').read_text())
        self.assertEqual(len(pairs['pairs']), 10)
        self.assertEqual(pairs['vector_sha256'], hashlib.sha256(ASSET.read_bytes()).hexdigest())
        for pair in pairs['pairs']:
            self.assertIn(pair['vector_clip'], data['clips'])
            self.assertEqual(pair['video_sha256'], hashlib.sha256((ROOT / 'avatars/mochi' / pair['video']).read_bytes()).hexdigest())
        self.assertEqual(set(data['clips']), set(mochi['representations']['classic_vector']['presentation']['controls']['actions']))
        for clip in data['clips'].values():
            self.assertTrue((ROOT / 'avatars/mochi/assets/classic' / (clip['source'] + '.mp4')).is_file())

    def test_asset_refuses_executable_ops_broken_frames_and_state_leaks(self):
        original = json.loads(ASSET.read_text())
        changes = [lambda d: d['commands'].append(['drawImage', 'remote.png']),
                   lambda d: d['drawings'].append([len(d['commands'])]),
                   lambda d: d['drawings'].append([d['commands'].index(['restore'])]),
                   lambda d: d['clips']['pong']['frames'].append(-1)]
        with tempfile.TemporaryDirectory() as temp:
            p = Path(temp) / 'clip.json'
            for change in changes:
                data = copy.deepcopy(original)
                change(data)
                p.write_text(json.dumps(data))
                with self.assertRaises(PackError):
                    check_vector_clip(p)
