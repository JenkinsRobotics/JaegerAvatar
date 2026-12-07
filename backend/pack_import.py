"""Loading a .vrm or .glb as the character: the file becomes a pack in the avatar library (model_pack.py).

    GET  /api/packs/imported                       {packs: [folder names], largest_bytes, chunk_bytes}
    POST /api/packs/import {file, size, name?}     {upload}: begin; `file` is its name, `size` its bytes
    POST /api/packs/import {upload, data}          {received}, and with the last piece {pack, look}: `data` is the
                                                   next piece as base64, at most chunk_bytes, in order
    POST /api/packs/import/remove {pack}           {}: delete a pack loaded here (never another pack)

The pack goes into the library folder the avatar settings name (app.face.AVATARS). Wearing it is the Agent's own
POST /packs/<pack>/activate {look}.

A model is larger than a request may be (backend/__main__.py LARGEST_BODY, 4 MB, and every body is JSON), so the
page sends it in pieces and they are appended to a temporary file; nothing is held in memory.
ponytail: one upload at a time, kept in this process (a second one, or a restart, drops the first); base64 costs a
third more bytes on the wire. A raw request body would need a route shape the Agent's service does not have.
"""
import base64
import binascii
import os
import tempfile
import threading
import uuid

import model_pack

CHUNK = 2_000_000       # bytes of the file in one piece: 2.7 MB as base64, inside the 4 MB request limit
upload = {}             # the one upload under way: {id, file, size, name, path, got}
lock = threading.Lock()


def drop():
    path = upload.get("path")
    upload.clear()
    if path:
        try:
            os.unlink(path)
        except OSError:
            pass


def begin(body):
    file, size = str(body.get("file") or ""), body.get("size")
    if os.path.splitext(file)[1].lower() not in model_pack.KINDS:
        raise ValueError("A model is a .vrm or a .glb file.")
    if not isinstance(size, int) or isinstance(size, bool) or not 20 <= size <= model_pack.LARGEST_MODEL:
        raise ValueError(f"A model is at most {model_pack.LARGEST_MODEL // 1_000_000} MB.")
    drop()
    handle, path = tempfile.mkstemp(prefix="jaeger-avatar-model-")
    os.close(handle)
    upload.update(id=uuid.uuid4().hex, file=file, size=size, name=str(body.get("name") or ""), path=path, got=0)
    return {"upload": upload["id"]}


def piece(app, body):
    if not upload or body.get("upload") != upload["id"]:
        raise ValueError("That upload is no longer under way. Choose the file again.")
    try:
        data = base64.b64decode(body.get("data") or "", validate=True)
    except (binascii.Error, TypeError, ValueError):
        drop()
        raise ValueError("A piece of the file did not arrive whole.")
    if not data or len(data) > CHUNK or upload["got"] + len(data) > upload["size"] or (upload["got"] == 0 and data[:4] != b"glTF"):
        drop()
        raise ValueError("This is not the .vrm or .glb file that was announced.")
    with open(upload["path"], "ab") as file:
        file.write(data)
    upload["got"] += len(data)
    if upload["got"] < upload["size"]:
        return {"received": upload["got"]}
    try:
        pack = model_pack.write(app.face.AVATARS, upload["path"], upload["file"], upload["name"], check=engine_check)
        return {"received": upload["size"], "pack": pack, "look": model_pack.LOOK}
    finally:
        drop()


def engine_check(folder):
    """The animation module's own reading of the pack, as the library page does it: what it refuses is not kept."""
    from jaeger_agent.core.parts import open_part
    open_part("animation", "describe_pack", pack=folder)


def worn(app):
    """Folder names of the pack on stage and the one a start goes back to."""
    names = {str((getattr(app, "settings", None) or {}).get("player", {}).get("avatar") or "").partition("/")[0]}
    settings = getattr(getattr(app, "operator", None), "settings", None)
    for chosen in (getattr(settings, "avatar", None), getattr(settings, "avatar_default", None)):
        names.add(getattr(chosen, "pack", ""))
    return names - {""}


def answer(app, method, path, body):
    if not path.startswith("/api/packs/import"):
        return None
    try:
        library = app.face.AVATARS
        if (method, path) == ("GET", "/api/packs/imported"):
            return 200, {"packs": model_pack.imported(library), "largest_bytes": model_pack.LARGEST_MODEL, "chunk_bytes": CHUNK}
        if (method, path) == ("POST", "/api/packs/import"):
            with lock:
                return 200, piece(app, body) if "upload" in body else begin(body)
        if (method, path) == ("POST", "/api/packs/import/remove"):
            if body.get("pack") in worn(app):
                return 409, {"error": "She is wearing this model, or starts in it. Activate another avatar first."}
            model_pack.remove(library, body.get("pack"))
            return 200, {}
    except (ValueError, OSError) as exc:
        return 422, {"error": str(exc)[:300]}
    return None
