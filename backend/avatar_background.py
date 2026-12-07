"""/api/avatar/background: what is behind the avatar in her stream. GET reads it; POST {"background": ...} sets it.

    room    as her look draws it (the default)
    green   nothing but her on #00b140, for an output window or OBS to key out

She has one stream, drawn by whichever pages show her renderer, so every screen must ask the engine for the same
background (its page takes ?bg=). This holds the one choice they all read; the screens add it to the renderer's address.

ponytail: kept in memory, so a restart is back to the room. Save it with the avatar's settings once the Agent's
settings have a field for it.
"""
CHOICES = ("room", "green")
chosen = "room"


def answer(app, method, path, body):
    global chosen
    if path != "/api/avatar/background" or method not in ("GET", "POST"):
        return None
    if method == "POST":
        if body.get("background") not in CHOICES:
            return 400, {"error": "The background is room or green."}
        chosen = body["background"]
    return 200, {"background": chosen}
