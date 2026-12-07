"""Where the agent's replies are spoken (backend/voice/agent_voice.py), with a stand-in voice module and no model."""
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from voice import agent_voice, listening  # noqa: E402


class Module:
    sample_rate, compute = 24000, 'test'

    def synth(self, text, **options):
        yield ('module', text, options)


class RoutedVoiceTest(unittest.TestCase):
    def said(self, opened, *args, made=None, **options):
        with mock.patch.object(agent_voice, 'routed', return_value=made) as routed:
            return list(agent_voice.RoutedVoice(Module(), opened).synth(*args, **options)), routed

    def test_a_plain_name_is_the_modules_own_voice(self):
        out, routed = self.said(None, 'hi')
        self.assertEqual(out, [('module', 'hi', {})]); routed.assert_not_called()

    def test_a_line_in_another_module_voice_names_it(self):
        self.assertEqual(self.said(None, 'hi', voice='bm_george')[0], [('module', 'hi', {'voice': 'bm_george'})])

    def test_a_system_voice_speaks_the_line_with_its_feeling(self):
        out, routed = self.said('chatterbox:default', 'hi', feeling='joy', made='samples')
        self.assertEqual(out, ['samples']); routed.assert_called_once_with('chatterbox:default', 'hi', 'joy')

    def test_the_module_speaks_when_the_system_cannot(self):
        self.assertEqual(self.said('clone:gone', 'hi', feeling='joy', rate=1.0)[0], [('module', 'hi', {'rate': 1.0})])

    def test_it_has_the_voice_slots_shape(self):
        voice = agent_voice.RoutedVoice(Module(), None)
        self.assertEqual((voice.sample_rate, voice.compute, voice.sounds), (24000, 'test', None))


class ListeningTest(unittest.TestCase):
    def test_turn_taking_always_runs_and_the_open_microphone_modes_need_the_echo_canceller(self):
        with mock.patch('importlib.util.find_spec', return_value=None):
            found = listening.modes('structured')
        self.assertEqual(found['mode'], 'structured')
        self.assertEqual([(m['id'], m['ready']) for m in found['modes']], [('plain', True), ('structured', True), ('quasi', False), ('full', False)])
        self.assertTrue(all(m['why'] for m in found['modes'] if not m['ready']))
        with mock.patch('importlib.util.find_spec', return_value=object()):
            self.assertTrue(all(m['ready'] for m in listening.modes('full')['modes']))


if __name__ == '__main__':
    unittest.main()
