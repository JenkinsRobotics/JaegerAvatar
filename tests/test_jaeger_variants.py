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
                    'mascot_led': ('Jaeger Screen', 'led'), 'jaeger_rig': ('Jaeger Face', 'led')}
        row = next(p for p in catalog() if p['id'] == 'jaeger')
        for key, (name, preset) in expected.items():
            rep = pack['representations'][key]
            self.assertEqual(rep['name'], name)
            self.assertEqual(rep['presentation']['render'], {'adapter': 'jaeger-head', 'preset': preset, 'asset': 'rigs/mascot.json', 'performance_asset': 'assets/vector/classic.json'})
            self.assertEqual(rep['presentation']['defaults']['accent'], '#5b8fff')
            self.assertTrue(next(r for r in row['representations'] if r['id'] == key)['supported'])


    def test_pack_rig_owns_its_geometry_and_rejects_incomplete_shapes(self):
        rig = json.loads((ROOT / 'jaeger/rigs/mascot.json').read_text())
        check_face_rig(rig)
        broken = deepcopy(rig)
        del broken['mouth']['poses']['ou']
        with self.assertRaises(PackError): check_face_rig(broken)

    def test_expression_and_color_data_reject_invalid_presets(self):
        rig = json.loads((ROOT / 'jaeger/rigs/mascot.json').read_text())
        for section, name, field, value in [
            ('expressions','star_eyes','eye','missing'),
            ('expressions','star_eyes','duration_s',0),
            ('color_styles','color_rainbow','period_s',0),
            ('color_styles','color_rainbow','colors',['not-a-color']),
            ('color_styles','color_emotion','mix',2),
            ('color_styles','color_pink','color','url(remote)'),
        ]:
            broken = deepcopy(rig)
            broken[section][name][field] = value
            with self.subTest(section=section, name=name, field=field):
                with self.assertRaises(PackError): check_face_rig(broken)
        broken = deepcopy(rig)
        broken['eyes']['poses']['star'] = [0]
        with self.assertRaises(PackError): check_face_rig(broken)
        broken = deepcopy(rig)
        broken['paths']['shell'][0][1] = float('nan')
        with self.assertRaises(PackError): check_face_rig(broken)


class JaegerSquarePerformances(unittest.TestCase):
    def test_square_copy_has_all_mochi_performances_and_own_assets(self):
        import json
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        mochi = json.loads((root/'avatars/mochi/assets/vector/classic.json').read_text())
        jaeger = json.loads((root/'avatars/jaeger/assets/vector/classic.json').read_text())
        self.assertEqual(mochi['viewbox'], [360,234])
        self.assertEqual(jaeger['viewbox'], [360,360])
        self.assertEqual(set(mochi['clips']), set(jaeger['clips']))
        for name in mochi['clips']:
            self.assertEqual(mochi['clips'][name]['source'], jaeger['clips'][name]['source'])
            self.assertEqual(mochi['clips'][name]['duration_s'], jaeger['clips'][name]['duration_s'])
        rig = json.loads((root/'avatars/jaeger/rigs/mascot.json').read_text())
        self.assertGreater(rig['mouth']['centre'][1] - rig['eyes']['y'], 80)
        self.assertGreater(max(rig['eyes']['poses']['neutral'][1::2]), 35)

    def test_square_authoring_rebuild_is_reproducible(self):
        import subprocess
        from pathlib import Path
        subprocess.run(['node','scripts/build_vector_performances.mjs','--jaeger','--check'],cwd=Path(__file__).resolve().parents[1],check=True,capture_output=True)
