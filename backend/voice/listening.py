"""How the agent listens: the audio modes Jaeger Agent already has (its voice setting audio_mode), in plain words,
with whether each can run on this machine. Changing the mode is a settings change (/api/settings/patch)."""
import importlib.util

MODES = [
    ("plain", "Turns, plain", "Half duplex. The agent hears a whole utterance, answers, and does not listen while it speaks."),
    ("structured", "Turns, with context", "Half duplex. The same turns, with each one labelled (pauses, who spoke) for the agent."),
    ("quasi", "Interruptible", "The microphone stays open while the agent speaks, with echo cancelling, so you can cut in."),
    ("full", "Full duplex", "Listening and speaking at once, transcribed as you talk. Still being worked on in Jaeger Agent."),
]


def modes(current):
    echo = importlib.util.find_spec("pyaec") is not None
    return {"mode": current, "modes": [
        {"id": id, "name": name, "about": about, "ready": echo or id in ("plain", "structured"),
         "why": "" if echo or id in ("plain", "structured") else "Needs the echo canceller (pyaec), which is not installed: jaeger-agent[multimodal-duplex]."}
        for id, name, about in MODES]}
