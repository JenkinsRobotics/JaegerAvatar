"""The backend's voice routes (backend/voice/routes.py): what is refused, and mouth poses from a sound. No model is loaded."""
import base64
import io
import math
import struct
import sys
import unittest
import wave
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from voice import routes  # noqa: E402


def wav(seconds=1.0, rate=16000, level=0.4):
    out = io.BytesIO()
    with wave.open(out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
        w.writeframes(b''.join(struct.pack('<h', int(level * 32767 * math.sin(i / 8))) for i in range(int(seconds * rate))))
    return base64.b64encode(out.getvalue()).decode()


class VoiceRoutesTest(unittest.TestCase):
    def post(self, path, body):
        return routes.answer(None, 'POST', path, body)

    def test_other_paths_are_not_its_own(self):
        self.assertIsNone(routes.answer(None, 'GET', '/api/avatar', {}))
        self.assertIsNone(routes.answer(None, 'POST', '/api/voice/nothing', {}))

    def test_a_voice_is_not_added_without_consent(self):
        for consent in (False, None, 'yes', 1):
            self.assertEqual(self.post('/api/voice/clones', {'name': 'x', 'consent': consent, 'wav': wav(4)})[0], 403)

    def test_a_sample_that_is_not_a_wav_too_short_or_silent_is_refused_with_a_sentence(self):
        for body in ({'wav': 'not base64!'}, {'wav': ''}, {'wav': base64.b64encode(b'hello').decode()}, {'wav': wav(1)}, {'wav': wav(4, level=0)}):
            code, data = self.post('/api/voice/clones', {'name': 'x', 'consent': True, **body})
            self.assertEqual(code, 400, body); self.assertTrue(data['error'])

    def test_a_line_is_one_to_six_hundred_characters(self):
        for text in ('', '   ', 'a' * 601):
            self.assertEqual(self.post('/api/voice/say', {'voice': 'kokoro:af_heart', 'text': text})[0], 400)

    def test_only_added_voices_are_deleted(self):
        for voice in ('kokoro:af_heart', 'clone:../../etc', 'clone:nothere', ''):
            self.assertEqual(self.post('/api/voice/clones/delete', {'voice': voice})[0], 400, voice)

    def test_lip_sync_gives_mouth_poses_forty_times_a_second(self):
        code, data = self.post('/api/voice/lip-sync', {'wav': wav(1)})
        self.assertEqual(code, 200)
        self.assertEqual(len(data['frames']), 41)
        self.assertGreater(max(f['jaw'] for f in data['frames']), 0.5)
        self.assertEqual(data['frames'][-1]['jaw'], 0)


if __name__ == '__main__':
    unittest.main()
