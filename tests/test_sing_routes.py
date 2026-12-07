"""Singing and performing as the avatar (backend/voice): the tune a lyric gets, where a performed clip goes, and what the routes refuse."""
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
try:
    import numpy as np
except ImportError:
    np = None


class Output:
    def __init__(self): self.played, self.stopped = [], 0
    def play(self, pcm, rate): self.played.append((pcm, rate))
    def stop(self): self.stopped += 1


def app(engine=True):
    speaker, avatar = Output(), Output()
    operator = SimpleNamespace(avatar=avatar, engine=SimpleNamespace(outputs=[speaker, avatar]) if engine else None,
                               settings=SimpleNamespace(voice=SimpleNamespace(output_device=None)))
    return SimpleNamespace(operator=operator), speaker, avatar


class TuneTest(unittest.TestCase):
    def test_a_lyric_gets_one_note_a_syllable_ending_each_phrase_on_a_long_one(self):
        from voice import tune
        self.assertEqual(tune.syllables("Tiny little lights, glowing."), ["", "", "", ",", "", "."])     # by spelling, as the Studio did: "little" counts as one
        notes = tune.melody("Tiny little lights, glowing.")
        self.assertEqual(len(notes), 6)
        beat = 60 / 112
        self.assertEqual([n["dur"] for n in notes if n["dur"] == beat * 2], [beat * 2] * 2)      # "lights," and "glowing."
        self.assertEqual(notes, tune.melody("Tiny little lights, glowing."))                     # the same words, the same tune
        self.assertEqual(notes[1]["t"], notes[0]["dur"])


@unittest.skipUnless(np is not None, "numpy is not installed")
class PerformTest(unittest.TestCase):
    def test_the_speaker_hears_the_song_and_her_mouth_follows_her_voice_with_its_marks(self):
        from voice import perform
        screen, speaker, avatar = app()
        mix, alone = np.ones(4, np.float32), np.zeros(4, np.float32)
        perform.play(screen, mix, 24000, mouth=alone, marks=[[0, 0.1, "p"]])
        self.assertEqual(speaker.played[0][0].tolist(), mix.tolist())
        self.assertEqual((avatar.played[0][0].tolist(), avatar.played[0][0].marks, avatar.played[0][1]), (alone.tolist(), [[0, 0.1, "p"]], 24000))
        perform.play(screen, mix, 24000)                    # a new clip stops the one before
        self.assertEqual((speaker.stopped, avatar.stopped), (1, 1))
        self.assertEqual(avatar.played[1][0].tolist(), mix.tolist())
        perform.stop()

    def test_with_no_agent_there_is_nothing_to_perform_on(self):
        from voice import perform
        with self.assertRaises(RuntimeError):
            perform.play(SimpleNamespace(), np.zeros(1, np.float32), 24000)


@unittest.skipUnless(np is not None, "numpy is not installed")
class SingRoutesTest(unittest.TestCase):
    def post(self, path, body, screen=None):
        from voice import sing_routes
        return sing_routes.answer(screen or app()[0], "POST", path, body)

    def test_other_paths_are_not_its_routes(self):
        self.assertIsNone(self.post("/api/voice/say", {}))
        self.assertIsNone(self.post("/api/chat", {}))

    def test_a_song_needs_words_and_a_known_style(self):
        self.assertEqual(self.post("/api/voice/sing", {"voice": "kokoro:af_heart", "text": ""})[0], 400)
        self.assertEqual(self.post("/api/voice/sing", {"voice": "kokoro:af_heart", "text": "la", "style": "opera"})[0], 400)
        self.assertEqual(self.post("/api/voice/sing", {"voice": "kokoro:af_heart", "text": "la" * 400})[0], 400)

    def test_a_clip_sent_to_perform_reaches_the_avatar_and_bad_sound_is_refused(self):
        import base64
        from voice.voice_engine import to_wav
        screen, speaker, avatar = app()
        wav = base64.b64encode(to_wav(np.zeros(2400, np.float32), 24000)).decode()
        self.assertEqual(self.post("/api/voice/perform", {"wav": wav, "marks": [[0, 0.05, "f"]]}, screen), (200, {"seconds": 0.1}))
        self.assertEqual((len(speaker.played), avatar.played[0][0].marks), (1, [[0, 0.05, "f"]]))
        self.assertEqual(self.post("/api/voice/perform/stop", {}, screen), (200, {}))
        self.assertEqual(avatar.stopped, 1)
        self.assertEqual(self.post("/api/voice/perform", {"wav": "not a wav"}, screen)[0], 400)

    def test_the_lyra_singer_says_whether_it_is_installed_and_refuses_an_unknown_song(self):
        from voice import sing_routes
        status, about = sing_routes.answer(app()[0], "GET", "/api/voice/singer", {})
        self.assertEqual((status, sorted(about)), (200, ["available", "melodies", "voices", "why"]))
        self.assertEqual(self.post("/api/voice/singer/status", {"id": "nope"})[0], 400)


if __name__ == "__main__":
    unittest.main()
