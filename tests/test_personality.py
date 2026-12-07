"""Her personality dials (backend/personality.py): dials to manner, the turned values kept apart from the pack, and how
the manner reaches the agent. No model is loaded. Needs jaeger_agent: run with .agent-venv/bin/python."""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
try:
    import personality  # noqa: E402
except ModuleNotFoundError as missing:     # the agent's environment only (.agent-venv)
    raise unittest.SkipTest(str(missing))

PACK = """
name: Test
default_profile: main
profiles:
  main:
    character:
      name: Tess
      traits:
        expression: {warmth: 0.9, humor: 0.5, formality: 0.1, charm: 0.9, sarcasm: oops}
"""


class PersonalityTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        root = Path(self.dir.name)
        (root / 'packs/test').mkdir(parents=True)
        (root / 'packs/test/avatar.yaml').write_text(PACK)
        self.pack_before = (root / 'packs/test/avatar.yaml').read_bytes()
        avatar = SimpleNamespace(library_dir=str(root / 'packs'), pack='test', profile='', apply_persona=True)
        self.started = 0
        self.operator = SimpleNamespace(root=root / 'state', settings=SimpleNamespace(avatar=avatar, voice=SimpleNamespace(enabled=True)),
                                        engine=SimpleNamespace(manner=''), runtime=object(), start=self.start)
        (root / 'state').mkdir()
        self.app = SimpleNamespace(operator=self.operator)

    def tearDown(self):
        self.dir.cleanup()

    def start(self):
        self.started += 1

    def ask(self, body=None):
        return personality.answer(self.app, 'GET' if body is None else 'POST', '/api/personality', body or {})

    def test_other_paths_are_not_its_own(self):
        self.assertIsNone(personality.answer(self.app, 'GET', '/api/avatar', {}))

    def test_the_dials_are_the_packs_own_and_only_those_with_a_manner(self):
        code, data = self.ask()
        self.assertEqual(code, 200)
        self.assertEqual({d['name']: (d['own'], d['value']) for d in data['dials']}, {'warmth': (0.9, 0.9), 'humor': (0.5, 0.5), 'formality': (0.1, 0.1)})
        self.assertEqual(data['manner'], f"{personality.MANNER['warmth'][1]} {personality.MANNER['formality'][0]}")   # the middle says nothing

    def test_a_turned_dial_changes_her_manner_is_kept_in_the_state_folder_and_never_in_the_pack(self):
        code, data = self.ask({'dial': 'warmth', 'value': 0.05})
        self.assertEqual(code, 200)
        self.assertIn(personality.MANNER['warmth'][0], data['manner'])
        self.assertEqual(self.operator.engine.manner, data['manner'])                  # said from her next reply on
        self.assertEqual(self.started, 0)                                              # and nothing restarts
        self.assertEqual(json.loads((self.operator.root / 'personality.json').read_text()), {'test/main': {'warmth': 0.05}})
        self.assertEqual((Path(self.dir.name) / 'packs/test/avatar.yaml').read_bytes(), self.pack_before)
        code, data = self.ask({'dial': 'warmth', 'value': None})                       # the pack's own value back
        self.assertEqual(data['dials'][0]['value'], 0.9)
        self.assertEqual(json.loads((self.operator.root / 'personality.json').read_text()), {})

    def test_a_dial_the_pack_does_not_have_or_a_value_that_is_no_number_is_refused(self):
        for body in ({'dial': 'aggression', 'value': 0.9}, {'dial': 'charm', 'value': 0.1}, {'dial': 'warmth', 'value': 'high'}, {'dial': 'warmth', 'value': True}):
            self.assertEqual(self.ask(body)[0], 400, body)
        self.assertFalse((self.operator.root / 'personality.json').exists())

    def test_without_the_voice_engine_the_runtime_is_started_again(self):
        self.operator.engine = None
        self.ask({'dial': 'humor', 'value': 1})
        self.assertEqual(self.started, 1)

    def test_nothing_is_told_while_the_agent_is_not_playing_the_character(self):
        self.operator.settings.avatar.apply_persona = False
        code, data = self.ask({'dial': 'humor', 'value': 1})
        self.assertEqual((code, data['applied'], self.operator.engine.manner, self.started), (200, False, '', 0))

    def test_at_start_the_prompt_or_each_turn_carries_the_turned_manner_never_both(self):
        from jaeger_agent.ui import avatar_selection, operator_runtime
        before, seen = (operator_runtime._start_runtime, avatar_selection.manner), []
        operator_runtime._start_runtime = lambda self, **options: seen.append(avatar_selection.manner({}))
        try:
            personality.install()
            self.ask({'dial': 'humor', 'value': 1})
            how = self.ask()[1]['manner']
            self.operator.engine.manner = ''
            operator_runtime._start_runtime(self.operator)                             # voice on: each turn, not the prompt
            self.assertEqual((seen[-1], self.operator.engine.manner), ('', how))
            self.operator.engine = None
            operator_runtime._start_runtime(self.operator, with_voice=False)           # no voice engine: the prompt
            self.assertEqual(seen[-1], how)
            self.assertIs(avatar_selection.manner, before[1])                          # the Agent's own again afterwards
        finally:
            operator_runtime._start_runtime, avatar_selection.manner = before


if __name__ == '__main__':
    unittest.main()
