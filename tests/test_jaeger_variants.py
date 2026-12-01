import unittest
import json
from copy import deepcopy
from jaeger_avatar.catalog import ROOT, catalog
from jaeger_avatar.packs import load_pack, check_face_rig, PackError


class JaegerVariants(unittest.TestCase):
    def test_rebranded_views_preserve_source_assets_and_share_identity(self):
        pack = load_pack(ROOT / 'jaeger', verify_sources=True)
        self.assertIn('mochi', pack['representations'])
        expected = {'mascot_2d': ('Jaeger 2D', '2d'), 'mascot_3d': ('Jaeger 3D', '3d'),
                    'mascot_led': ('Jaeger Screen', 'led')}
        row = next(p for p in catalog() if p['id'] == 'jaeger')
        for key, (name, preset) in expected.items():
            rep = pack['representations'][key]
            self.assertEqual(rep['name'], name)
            self.assertEqual(rep['presentation']['render'], {'adapter': 'jaeger-head', 'preset': preset, 'asset': 'rigs/mascot.json'})
            self.assertEqual(rep['presentation']['defaults']['accent'], '#5b8fff')
            self.assertTrue(next(r for r in row['representations'] if r['id'] == key)['supported'])


    def test_pack_rig_owns_its_geometry_and_rejects_incomplete_shapes(self):
        rig = json.loads((ROOT / 'jaeger/rigs/mascot.json').read_text())
        check_face_rig(rig)
        broken = deepcopy(rig)
        del broken['mouth']['poses']['ou']
        with self.assertRaises(PackError): check_face_rig(broken)
        broken = deepcopy(rig)
        broken['paths']['shell'][0][1] = float('nan')
        with self.assertRaises(PackError): check_face_rig(broken)
