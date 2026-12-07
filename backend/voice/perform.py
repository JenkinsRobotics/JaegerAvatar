"""A clip played as the avatar: out of the agent's own speaker, with her mouth moving to it.

It goes to the same outputs the agent's replies go to (its engine's list: the speaker, the avatar), so anything made
here (a line in any voice, a song) is performed the way a reply is, and a recording or a robot's screen sees it too.
ponytail: one clip at a time, and it cuts across the agent if it is speaking; queue behind the agent's speech when
Jaeger Agent offers a supported way to play a clip (engine.outputs is an internal name).
"""
import numpy as np


class Marked(np.ndarray):
    """Samples that carry their lip marks, as a voice module's chunks do."""
    marks = ()


def outputs(app):
    operator = getattr(app, "operator", None)
    if operator is None:
        raise RuntimeError("No agent is running here to perform it.")
    listed = getattr(getattr(operator, "engine", None), "outputs", None)
    if listed:
        return list(listed), operator.avatar
    from jaeger_agent.core.audio import Speaker             # the agent's voice is off: the same two outputs, opened here
    return [Speaker(operator.settings.voice.output_device), operator.avatar], operator.avatar


def play(app, heard, rate, mouth=None, marks=()):
    """Play `heard`; her mouth follows `mouth` when given (her voice without the music), else what is heard."""
    outs, avatar = outputs(app)
    stop(app)
    heard = np.ascontiguousarray(heard, dtype=np.float32)
    voice = np.ascontiguousarray(heard if mouth is None else mouth, dtype=np.float32).view(Marked)
    voice.marks = list(marks)
    for out in outs:
        out.play(voice if out is avatar else heard, rate)
    last["outs"] = outs


def stop(app=None):
    for out in last.pop("outs", ()):
        out.stop()


last = {}
