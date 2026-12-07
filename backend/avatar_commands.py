"""Every command the avatar is given, as it arrives: the last KEPT of them, for any screen.

    GET  /api/avatar/commands          {commands: [...], total}: oldest first; `total` counts every one since the start
    POST /api/avatar/commands/clear    {}

A command is {id, at_s, kind, value, source} and what its kind adds:
    emotion, reaction, act, gaze, stop   ttl_ms, ok, error: what the body answered
    speech                               duration_s, sample_rate, marks ([start_s, end_s, "p" or "f"]: the lip timing), cues
    cue                                  value is the move a line carries ({emotion | action | look: name}), at its moment
`at_s` is the wall clock (time.time()). `source` is who asked: "agent" with the loop event that led to it
("agent: feeling"), "voice" (speech handed to her mouth), "speech cue", or "app" (a screen's button, a route, a tool).

install() must run once at startup, before the service opens the avatar: it wraps the Agent's avatar entry points.

ponytail: AvatarView.control, .event, .play, .snapshot and body.on_cue (jaeger_agent/ui/avatar.py) are internal names
of jaeger_agent, wrapped here because the Agent has no hook for "the avatar was told something". An Agent update that
renames them breaks install() loudly at startup, not the app later. Move to a supported hook when the Agent has one.
The log is in memory only and lost on restart; a page polls it whole (KEPT rows), no cursor.
"""
import threading
import time
from collections import deque

KEPT = 300
LONGEST_MARKS = 200         # a line's lip marks kept per speech command; `marks_total` says how many there were
commands = deque(maxlen=KEPT)
_count = 0
_lock = threading.Lock()
_asking = threading.local()     # who is asking, while one of the agent's events is being acted on


def note(kind, value=None, source=None, **more):
    global _count
    with _lock:
        _count += 1
        row = {"id": _count, "at_s": round(time.time(), 3), "kind": str(kind), "value": value,
               "source": source or getattr(_asking, "who", None) or "app", **more}
        commands.append(row)
    return row


def install():
    from jaeger_agent.ui.avatar import AvatarView
    if getattr(AvatarView, "commands_logged", False):
        return
    control, event, play, snapshot = AvatarView.control, AvatarView.event, AvatarView.play, AvatarView.snapshot

    def logged_control(self, op, value=None, ttl_ms=5000):
        answer = control(self, op, value, ttl_ms)
        told = answer if isinstance(answer, dict) else {}
        note(op, value, ttl_ms=ttl_ms, ok=bool(told.get("ok")), error=str(told.get("error") or ""))
        return answer

    def logged_event(self, name, text):
        before, _asking.who = getattr(_asking, "who", None), f"agent: {name}"
        try:
            return event(self, name, text)
        finally:
            _asking.who = before

    def logged_play(self, pcm, sample_rate):
        marks = [[round(float(a), 3), round(float(b), 3), str(k)] for a, b, k in getattr(pcm, "marks", ())]
        note("speech", None, "voice", duration_s=round(len(pcm) / sample_rate, 3), sample_rate=sample_rate,
             marks=marks[:LONGEST_MARKS], marks_total=len(marks), cues=len(getattr(pcm, "cues", ())))
        return play(self, pcm, sample_rate)

    def logged_snapshot(self):
        result = snapshot(self)
        cue = getattr(self.body, "on_cue", None)
        if cue is not None and not getattr(cue, "commands_logged", False):
            def logged_cue(call):       # the Agent hands a cue's moves to the body itself, past control(): noted here, once
                note("cue", dict(call), "speech cue")
                return cue(call)
            logged_cue.commands_logged = True
            self.body.on_cue = logged_cue
        return result

    AvatarView.control, AvatarView.event, AvatarView.play, AvatarView.snapshot = logged_control, logged_event, logged_play, logged_snapshot
    AvatarView.commands_logged = True


def answer(app, method, path, body):
    if (method, path) == ("GET", "/api/avatar/commands"):
        with _lock:
            return 200, {"commands": list(commands), "total": _count}
    if (method, path) == ("POST", "/api/avatar/commands/clear"):
        with _lock:
            commands.clear()
        return 200, {}
    return None
