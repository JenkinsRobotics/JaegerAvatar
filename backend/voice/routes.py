"""The voices, for any screen. Everything is made on this machine (voice_engine.py); added voices never leave it.

    GET  /api/voice/voices                           {voices: [{id, name, kind, system}], kokoro, clone, error}
    GET  /api/voice/modes                            {mode, modes: [{id, name, about, ready, why}]}: how the agent listens (listening.py)
    POST /api/voice/say {voice, text, emotion?, speed?, perform?}   {wav, sample_rate, seconds, made_ms, peak, marks}
    POST /api/voice/clones {name, consent, wav}      {id}: a voice added from a sample, only with consent
    POST /api/voice/clones/delete {voice}            {}
    POST /api/voice/lip-sync {wav}                   {frames}: mouth poses from the sound alone (kin_lipsync.py)

`wav` is mono 16-bit WAV as base64. `kokoro` and `clone` say whether each model is off, loading or ready: the first
GET starts Kokoro, the first use of Chatterbox or an added voice starts that model (a download of about 3.2 GB once).
`marks` are lip closures, [start, end, "p" or "f"] in seconds, where the voice knows them.

A voice id names its system: module:<name> is the installed Jaeger voice module, kokoro:<name> this backend's Kokoro,
chatterbox:default Chatterbox, clone:<id> an added voice. Any of them can speak the agent's replies (agent_voice.py):
the agent's voice setting is the id, or the bare name for the module.
"""
import base64
import binascii
import time

LONGEST_LINE = 600      # characters: a line to hear, not a chapter
SYSTEMS = {"chatterbox": "Chatterbox", "kokoro": "Kokoro (this backend)", "clone": "Added voices (Chatterbox)", "module": "Kokoro (Jaeger voice module)"}


def listed(engine):
    from .voice_engine import KOKORO_VOICES
    voices = engine.list() + [{"id": "module:" + k, "name": n, "kind": "built-in"} for k, n in KOKORO_VOICES.items()]
    return [{**v, "system": SYSTEMS[v["id"].split(":")[0]]} for v in voices]


def by_module(name, text):
    """(samples, rate, when the making began) for a line in the installed voice module's voice."""
    import numpy as np
    from .agent_voice import module_voice
    from .voice_engine import KOKORO_VOICES
    if name not in KOKORO_VOICES:
        raise ValueError("no such voice")
    voice, began = module_voice(), time.monotonic()      # opening the module is not part of making the line
    chunks = [np.asarray(c, dtype=np.float32).reshape(-1) for c in voice.by_module(text, name)]
    return (np.concatenate(chunks) if chunks else np.zeros(1, np.float32)), voice.sample_rate, began


def sound(body):
    try:
        data = base64.b64decode(body.get("wav") or "", validate=True)
    except (binascii.Error, TypeError, ValueError):
        raise ValueError("The sound has to be a WAV file as base64.")
    if not data:
        raise ValueError("No sound was sent.")
    return data


def say(app, engine, body):
    from .voice_engine import to_wav
    voice, text = str(body.get("voice") or ""), str(body.get("text") or "").strip()
    if not text or len(text) > LONGEST_LINE:
        raise ValueError(f"A line to say is 1 to {LONGEST_LINE} characters.")
    marks, began = [], time.monotonic()
    if voice.startswith("module:"):
        samples, rate, began = by_module(voice[7:], text)
    else:
        if voice.startswith("kokoro:"):
            engine.start()
        if not engine.ready_for(voice):
            return 503, {"error": "That voice is still loading. Try again in a moment."}
        began = time.monotonic()
        samples, rate = engine.speak(voice, text, body.get("emotion"), float(body.get("speed") or 1), marks=marks), engine.sr
    made = round((time.monotonic() - began) * 1000)
    if body.get("perform") is True:              # also played as the avatar: her speaker, her mouth
        from . import perform
        perform.play(app, samples, rate, marks=marks)
    return 200, {"wav": base64.b64encode(to_wav(samples, rate)).decode(), "sample_rate": rate,
                 "seconds": round(len(samples) / rate, 2), "made_ms": made,
                 "peak": round(float(abs(samples).max()), 3) if len(samples) else 0, "marks": marks}


def answer(app, method, path, body):
    if not path.startswith("/api/voice/"):
        return None
    from .voice_engine import SAMPLE_LIMIT, engine, from_wav      # numpy and the models' code: only once a voice is asked for
    try:
        if (method, path) == ("GET", "/api/voice/voices"):
            engine.start()
            return 200, {"voices": listed(engine), "kokoro": engine.status, "clone": engine.clone_status, "error": engine.error}
        if (method, path) == ("GET", "/api/voice/modes"):
            from .listening import modes
            operator = getattr(app, "operator", None)
            return 200, modes(operator.settings.voice.audio_mode if operator else "")
        if method != "POST":
            return None
        if path == "/api/voice/say":
            return say(app, engine, body)
        if path == "/api/voice/clones":
            data = sound(body)
            if len(data) > SAMPLE_LIMIT:
                raise ValueError("The sample is longer than a minute.")
            return 200, {"id": engine.add_clone(str(body.get("name") or ""), data, body.get("consent") is True)}
        if path == "/api/voice/clones/delete":
            engine.delete_clone(str(body.get("voice") or ""))
            return 200, {}
        if path == "/api/voice/lip-sync":
            from .kin_lipsync import analyze
            return 200, {"frames": analyze(*from_wav(sound(body)))}
    except PermissionError:
        return 403, {"error": "A voice is only added with the consent of the person it belongs to."}
    except (ValueError, EOFError) as exc:       # a bad request, or a file that is not a WAV
        return 400, {"error": str(exc) or "That is not a WAV file."}
    except RuntimeError as exc:                 # the model is missing or took too long
        return 503, {"error": str(exc)}
    return None
