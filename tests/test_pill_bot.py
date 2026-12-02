"""Nexus Pill-Bot is a separate portable pack, with bounded appearance data."""
import copy
import json
import unittest
from pathlib import Path

from jaeger_avatar.packs import PackError, check_capsule_rig, load_pack

PACK = Path(__file__).resolve().parents[1] / 'avatars/pill_bot'


class PillBotPackTests(unittest.TestCase):
    def test_independent_pack_and_source_integrity(self):
        pack = load_pack(PACK)
        self.assertEqual(pack['avatar'], 'pill_bot')
        self.assertEqual(set(pack['representations']), {'obsidian', 'pearl', 'ceramic', 'screen'})
        self.assertEqual(load_pack(PACK.parent / 'jaeger')['default_representation'], 'mascot_2d')
        for rep in pack['representations'].values():
            self.assertEqual(rep['presentation']['render']['adapter'], 'pillbot')

    def test_only_bounded_style_actions_are_allowed(self):
        rig = json.loads((PACK / 'rigs/capsule.json').read_text())
        check_capsule_rig(rig)
        for bad in ({'shell_width': -10}, {'eye_width': float('nan')}, {'mouth_y': True}):
            altered = copy.deepcopy(rig)
            altered['geometry'].update(bad)
            with self.assertRaises(PackError):
                check_capsule_rig(altered)
        for bad in ({'kind': 'execute', 'script': 'oops.js'}, {'kind': 'style', 'style': {'script': 'oops.js'}}, {'kind': 'clock', 'duration_ms': 0}):
            altered = copy.deepcopy(rig)
            altered['actions']['bad'] = bad
            with self.assertRaises(PackError):
                check_capsule_rig(altered)
