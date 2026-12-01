import unittest
from jaeger_avatar.catalog import ROOT, catalog
from jaeger_avatar.packs import load_pack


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
            self.assertEqual(rep['presentation']['render'], {'adapter': 'jaeger-head', 'preset': preset})
            self.assertEqual(rep['presentation']['defaults']['accent'], '#5b8fff')
            self.assertTrue(next(r for r in row['representations'] if r['id'] == key)['supported'])
