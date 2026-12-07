"""Where the agent's replies are spoken. The agent opens its voice through the `tts` slot: open_voice(voice, language)
gives a part with synth(text), sample_rate and compute. install() puts a router in front of that slot, so the voice
named in Settings decides which system speaks:

    af_heart                 a plain name: the installed Jaeger voice module (Kokoro), as before
    kokoro:af_heart          this backend's Kokoro (voice_engine.py)
    chatterbox:default       Chatterbox
    clone:<id>               a voice someone added

The module stays loaded beside the chosen system and speaks the line whenever that system is still loading or fails,
so the agent is never silent.

ponytail: parts.open_part is an internal name of jaeger_agent, wrapped here because a project cannot yet put its own
module in a slot the agent opens. RoutedVoice already has the slot's shape, so it can become a real voice module.
"""
import threading

MODULE_LOCK = threading.Lock()      # one line at a time through the module, whoever asks (the agent, or a line to hear)
opened = {"voice": None}            # the router the agent last opened


class RoutedVoice:
    def __init__(self, module, voice):
        self.module, self.voice = module, voice      # voice: the routed system's voice, or None for the module's own

    @property
    def sample_rate(self):
        return getattr(self.module, "sample_rate", 24000)

    @property
    def compute(self):
        return getattr(self.module, "compute", "unknown")

    @property
    def sounds(self):
        return getattr(self.module, "sounds", None)

    def by_module(self, text, voice=None, **options):
        with MODULE_LOCK:
            yield from self.module.synth(text, **({"voice": voice} if voice else {}), **options)

    def synth(self, text, *, voice=None, feeling="", **options):
        voice = voice or self.voice
        if voice and ":" in voice:
            made = routed(voice, text, feeling)
            # ponytail: both systems make 24 kHz today; resample here if one ever does not.
            if made is not None and self.sample_rate == 24000:
                yield made
                return
            voice = None        # not ready, failed or interrupted: the module's own voice says the line
        yield from self.by_module(text, voice, **options)


def routed(voice, text, feeling):
    """The line in one of this backend's voices as float32 samples, or None when it cannot be made now."""
    import numpy as np
    from .voice_engine import engine
    try:
        if voice.startswith("kokoro:"):
            engine.start()
        if not engine.ready_for(voice):
            return None
        made = engine.speak(voice, text, feeling or None)
        return None if made is None else np.asarray(made, dtype=np.float32).reshape(-1)
    except (ValueError, RuntimeError) as exc:
        print("agent voice:", exc)
        return None


def module_voice():
    """The installed voice module's part, for a line to hear: the agent's own once it has opened one."""
    if opened["voice"] is None:
        import jaeger_agent.core.parts as parts
        parts.open_part("tts", "open_voice", shared=True)
    return opened["voice"]


def install():
    import jaeger_agent.core.parts as parts
    agent_open = parts.open_part

    def open_part(slot, opener, **options):
        if (slot, opener) != ("tts", "open_voice"):
            return agent_open(slot, opener, **options)
        chosen = options.get("voice") or ""
        if ":" in chosen:
            options = {k: v for k, v in options.items() if k != "voice"}     # the module opens in its own default voice
        part, info = agent_open(slot, opener, **options)
        opened["voice"] = RoutedVoice(part, chosen if ":" in chosen else None)
        return opened["voice"], ({**info, "routed_to": chosen} if ":" in chosen else info)

    parts.open_part = open_part
