"""Singing, and performing a clip as the avatar, for any screen.

    POST /api/voice/sing {voice, text, style, perform?}    {wav, sample_rate, seconds, made_ms, style, performed}
    POST /api/voice/perform {wav, marks?}                  {seconds}: any clip, played as the avatar (perform.py)
    POST /api/voice/perform/stop                           {}
    GET  /api/voice/singer                                 {available, why, melodies, voices}: the JaegerLyra singer
    POST /api/voice/singer/start {lyrics, voice, melody, tempo, transpose, reference}   {id, status}
    POST /api/voice/singer/status {id}                     {status, phase | duration, notice}
    POST /api/voice/singer/audio {id, perform?}            {wav, performed}
    POST /api/voice/singer/stop {id}                       {}

`style` is how it is sung:
    tune   the line spoken in any voice, each syllable moved onto a note (singing.py; the tune is tune.py's)
    beat   a Kokoro voice of this backend speaking on the beat over a music box (song.py); needs Kokoro on MLX
    sung   the same, half-sung
`perform: true` also plays it as the avatar. /api/voice/say takes `perform` too (routes.py).
"""
import base64
import time

LONGEST_LYRIC = 600
STYLES = ("tune", "beat", "sung")


def clip(app, body, heard, rate, mouth=None, marks=(), **more):
    """The reply for a clip that was made: the sound, and whether it was also performed."""
    from .voice_engine import to_wav
    performed = body.get("perform") is True
    if performed:
        from . import perform
        perform.play(app, heard, rate, mouth, marks)
    return 200, {"wav": base64.b64encode(to_wav(heard, rate)).decode(), "sample_rate": rate,
                 "seconds": round(len(heard) / rate, 2), "performed": performed, **more}


def spoken(engine, voice, text):
    """(samples, rate) of the line in any voice, a little slow so each syllable has room to hold a note."""
    if voice.startswith("module:"):
        from .routes import by_module
        return by_module(voice[7:], text)[:2]
    if voice.startswith("kokoro:"):
        engine.start()
    if not engine.ready_for(voice):
        raise RuntimeError("That voice is still loading. Try again in a moment.")
    return engine.speak(voice, text, None, 0.92), engine.sr


def sing(app, engine, body):
    voice, text, style = str(body.get("voice") or ""), str(body.get("text") or "").strip(), body.get("style") or "tune"
    if not text or len(text) > LONGEST_LYRIC or style not in STYLES:
        raise ValueError(f"A song is 1 to {LONGEST_LYRIC} characters, sung as one of: {', '.join(STYLES)}.")
    began = time.monotonic()
    if style == "tune":
        from . import singing, tune
        samples, rate = spoken(engine, voice, text)
        heard, shift, onsets = singing.sing(samples, rate, tune.melody(text))
        return clip(app, body, heard, rate, style=style, made_ms=round((time.monotonic() - began) * 1000),
                    shift=shift, onsets=[round(t, 3) for t in onsets])
    engine.start()
    if not engine.ready_for(voice):
        raise RuntimeError("That voice is still loading. Try again in a moment.")
    mix, alone, beats = engine.song(voice, text[:300], sung=style == "sung")
    return clip(app, body, mix, engine.sr, mouth=alone, style=style, made_ms=round((time.monotonic() - began) * 1000), beats=beats)


def singer(app, path, body):
    from . import lyra_singer as lyra
    from .voice_engine import from_wav
    if path == "/api/voice/singer":
        return 200, {"available": lyra.available(), "why": "" if lyra.available() else f"It needs JaegerLyra at {lyra.LYRA}.",
                     "melodies": lyra.MELODIES, "voices": list(lyra.VOICES)}
    key = str(body.get("id") or "")
    if path == "/api/voice/singer/start":
        kind, _, name = str(body.get("voice") or "").partition(":")
        return 200, lyra.start(lyra.request_of(body, name if kind in ("kokoro", "module") else ""))
    if path == "/api/voice/singer/stop":
        lyra.stop(key)
        return 200, {}
    if path == "/api/voice/singer/status":
        return 200, lyra.status(key)
    if path == "/api/voice/singer/audio":
        return clip(app, body, *from_wav(lyra.audio(key)))
    return None


def answer(app, method, path, body):
    if not path.startswith(("/api/voice/sing", "/api/voice/perform")):
        return None
    try:
        if path.startswith("/api/voice/singer"):
            return singer(app, path, body) if method == "POST" or path == "/api/voice/singer" else None
        if method != "POST":
            return None
        from . import perform
        from .voice_engine import engine, from_wav
        if path == "/api/voice/sing":
            return sing(app, engine, body)
        if path == "/api/voice/perform":
            from .routes import sound
            samples, rate = from_wav(sound(body))
            marks = body.get("marks") if isinstance(body.get("marks"), list) else ()
            perform.play(app, samples, rate, marks=marks)
            return 200, {"seconds": round(len(samples) / rate, 2)}
        if path == "/api/voice/perform/stop":
            perform.stop()
            return 200, {}
    except (ValueError, EOFError, OSError) as exc:      # a bad request, an unknown song, or a file that is not a WAV
        return 400, {"error": str(exc) or "That is not a WAV file."}
    except RuntimeError as exc:                          # no agent, or a model that is missing or still loading
        return 503, {"error": str(exc)}
    return None
