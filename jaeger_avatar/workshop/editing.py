"""avatar.yaml edited as text. The animation module's pack reader decides whether a version may replace the file.

    check(catalog, "vita", text)   ->  '' or the first thing wrong, in the reader's words
    save(catalog, "vita", text)    ->  the file is replaced only by a version the reader accepts

The reader checks a pack where it sits (its files are named relative to its folder), so a draft is tried in place:
the file as it was is kept beside the workshop's state first, the draft is written and read, and the file as it was
goes back unless the reader accepted the draft. One edit at a time.
"""
import threading
from pathlib import Path

from jaeger_animation.avatar.looks import read_pack
from jaeger_animation.avatar.packs import PackError

from .packs_view import folder_of

LARGEST = 400_000          # bytes; the largest avatar.yaml today is under a tenth of this
_one = threading.Lock()


def _try(folder, text, keep, backup):
    if not isinstance(text, str) or len(text.encode("utf-8")) > LARGEST:
        return "The text is too long to be an avatar.yaml"
    manifest = folder / "avatar.yaml"
    with _one:
        before = manifest.read_bytes()
        backup.mkdir(parents=True, exist_ok=True)
        (backup / f"{folder.name}.avatar.yaml").write_bytes(before)   # the file as it was, should anything stop this half-way
        problem = ""
        try:
            manifest.write_text(text, encoding="utf-8")
            data = read_pack(folder)
            if data["avatar"] != folder.name:
                problem = f"This pack's folder is {folder.name}; its avatar id cannot become {data['avatar']!r} here"
        except (PackError, OSError) as exc:
            problem = str(exc) or type(exc).__name__
        finally:
            if problem or not keep:
                manifest.write_bytes(before)
        return problem


def check(catalog, pack, text, backup):
    return _try(folder_of(catalog, pack), text, keep=False, backup=Path(backup))


def save(catalog, pack, text, backup):
    problem = _try(folder_of(catalog, pack), text, keep=True, backup=Path(backup))
    if problem:
        raise PackError(problem)
