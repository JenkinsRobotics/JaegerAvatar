"""The avatar's voice for a recording (backend/avatar_sound.py): what the speaker plays reaches a reader, once."""
import json
import struct
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
try:
    import numpy as np
except ImportError:
    np = None


def parts(data):
    n = struct.unpack(">I", data[:4])[0]
    return json.loads(data[4:4 + n]), data[4 + n:]


@unittest.skipIf(np is None, "numpy is not installed")
class AvatarSoundTest(unittest.TestCase):
    def test_what_the_speaker_plays_and_a_stop_reach_a_reader_and_nobody_after_it_left(self):
        import avatar_sound

        class Speaker:
            played = stopped = 0
            def play(self, chunk, rate): Speaker.played += 1
            def stop(self): Speaker.stopped += 1

        avatar_sound.tee(Speaker)
        avatar_sound.tee(Speaker)                        # a second reader does not wrap it twice
        speaker = Speaker()
        speaker.play(np.zeros(4, np.float32), 24000)     # nobody reads: played, nothing kept
        reader = avatar_sound.read(quiet_s=0.01)
        self.assertEqual(parts(next(reader))[0], {"type": "keepalive", "bytes": 0})
        speaker.play(np.array([0, 0.5, -1, 2], np.float32), 24000)
        speaker.stop()
        head, sound = parts(next(reader))
        self.assertEqual(head, {"type": "audio", "rate": 24000, "samples": 4, "bytes": 8})
        self.assertEqual(struct.unpack("<4h", sound), (0, 16383, -32767, 32767))
        self.assertEqual(parts(next(reader))[0]["type"], "cut")
        self.assertEqual(parts(next(reader))[0]["type"], "keepalive")     # quiet
        self.assertEqual((Speaker.played, Speaker.stopped), (2, 1))
        reader.close()
        self.assertEqual(avatar_sound.READERS, set())


if __name__ == "__main__":
    unittest.main()
