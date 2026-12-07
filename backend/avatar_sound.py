"""GET /api/avatar/sound: what the avatar says aloud, handed out as it starts to play, so a screen can record her
with her voice. The backend plays her voice on this machine's sound card; none of it reaches a page otherwise.

A stream of frames in the shape of the Agent's own audio tap (docs/realtime_contract.md), which the pinned Agent
does not have yet: a 4-byte big-endian length, that many bytes of JSON, then `bytes` bytes of signed 16-bit
little-endian mono sound.

    {"type": "audio", "rate", "samples", "bytes"}    a chunk the speaker has just begun to play: lay it down now
    {"type": "cut", "bytes": 0}                      the speaker was stopped: drop what you hold
    {"type": "keepalive", "bytes": 0}                first, and every 5 s of quiet

It is a tee on the speaker every spoken thing goes through (replies, read-aloud, scenes, and the clips
voice/perform.py plays), put on when the first reader asks.

ponytail: jaeger_agent.core.audio.Speaker and Silent (their play and stop) are internal names of jaeger_agent, wrapped
here. Read GET /api/realtime/audio instead once the pinned Agent has it and voice/perform.py plays through
POST /api/speak; then delete this file. A runtime whose engine plays through some other output (not checked for
Omni) is silent here.
"""
import json
import queue
import struct

READERS = set()
WAITING = 256        # frames a reader may fall behind before it is let go
QUIET_S = 5.0


def frame(header, sound=None):
    body = b""
    if sound is not None:
        import numpy as np
        body = (np.clip(np.asarray(sound, dtype=np.float32).reshape(-1), -1, 1) * 32767).astype("<i2").tobytes()
    head = json.dumps({**header, "bytes": len(body)}).encode()
    return struct.pack(">I", len(head)) + head + body


def write(data):
    for reader in list(READERS):
        try:
            reader.put_nowait(data)
        except queue.Full:
            READERS.discard(reader)


def read(quiet_s=QUIET_S):
    reader, keepalive = queue.Queue(WAITING), frame({"type": "keepalive"})
    READERS.add(reader)
    try:
        yield keepalive
        while reader in READERS:
            try:
                yield reader.get(timeout=quiet_s)
            except queue.Empty:
                yield keepalive          # a reader who left is noticed when this cannot be written
    finally:
        READERS.discard(reader)


def tee(output):
    """Wrap an output class's play and stop once, so what it plays is also written to the readers."""
    if "_avatar_sound" in vars(output):
        return
    play, stop = output.play, output.stop

    def teed_play(self, chunk, rate):
        stops = getattr(self, "_stops", 0)
        play(self, chunk, rate)          # returns when this chunk starts: the one before it has been heard
        if READERS and getattr(self, "_stops", 0) == stops:      # not cut while it waited its turn
            write(frame({"type": "audio", "rate": int(rate), "samples": len(chunk)}, chunk))

    def teed_stop(self):
        stop(self)
        if READERS:
            write(frame({"type": "cut"}))

    output.play, output.stop, output._avatar_sound = teed_play, teed_stop, True


def install():
    import jaeger_agent.core.audio as audio
    for name in ("Speaker", "Silent"):           # Silent: a newer Agent's output when no sound card is to play it
        if hasattr(audio, name):
            tee(getattr(audio, name))


def answer(app, method, path, body):
    if (method, path) != ("GET", "/api/avatar/sound"):
        return None
    from jaeger_agent.ui.replies import Stream
    install()
    return 200, Stream(read())
