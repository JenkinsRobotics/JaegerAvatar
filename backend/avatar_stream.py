"""GET /api/avatar/stream: the avatar's frames from the backend's own address, so a screen can read them (to record
the avatar, say). The engine's own stream is on another port, which a page may show but not read.

Each frame is 8 bytes (width and height as 16-bit numbers, then the frame's number as 32 bits), then RGB bytes."""
from jaeger_agent.ui.replies import Stream


def answer(app, method, path, body):
    if (method, path) != ("GET", "/api/avatar/stream"):
        return None
    channel = getattr(app.avatar, "channel", None)
    if channel is None:
        return 404, {"error": "No avatar is being drawn."}
    return 200, Stream(channel.read())
