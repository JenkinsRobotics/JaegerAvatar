"""A .vrm or .glb model as an avatar/v1 pack in a library folder: checked, written, listed and removed.

    pack = write(library, model_file, "Mika.vrm", check=engine_check)    # -> "imported_mika"
    imported(library)                                                    # -> ["imported_mika"]
    remove(library, "imported_mika")

The pack is one look, `model`, drawn by the animation module's VRM renderer (adapter nori-vrm: web/render-vrm.js,
VrmChar), which takes any humanoid VRM 0.x/1.0 file and a .glb whose skeleton it can name. It has no profile: a model
is an appearance, not a character, and gives the agent no persona, voice or permission.

Only a pack with the MARK file, which write() leaves, is listed as imported or removed: nothing else in the library
can be deleted from here.

ponytail: `preset: vita` is the engine's allowlist entry for nori-vrm, which draws whatever `asset` names and never
reads the preset; name the look by its own preset when the engine has one for a user's model. The check reads the
file's header and JSON part only: whether the mesh, textures or skeleton are usable is the renderer's to say when it
loads the look (its status line), and the model's own licence is not read into the pack.
"""
import json
import re
import shutil
import struct
from pathlib import Path

LARGEST_MODEL = 128_000_000     # bytes: Vita is 14 MB; a heavy VRoid export is 40 to 80
LARGEST_JSON = 32_000_000       # bytes of the file's JSON part that are parsed
KINDS = (".vrm", ".glb")
MARK = ".imported"
LOOK = "model"
PACK = re.compile(r"imported_[a-z0-9_]{1,48}")


def check_model(path, kind):
    """Raise ValueError unless the file is a binary glTF 2 (which a .vrm is) whose header matches its size."""
    if kind not in KINDS:
        raise ValueError("A model is a .vrm or a .glb file.")
    size = Path(path).stat().st_size
    if not 20 <= size <= LARGEST_MODEL:
        raise ValueError(f"A model is at most {LARGEST_MODEL // 1_000_000} MB.")
    with open(path, "rb") as file:
        magic, version, length, json_length, json_type = struct.unpack("<4sIII4s", file.read(20))
        if magic != b"glTF" or version != 2:
            raise ValueError("This is not a binary glTF 2 file, which a .vrm or .glb is.")
        if length != size or json_type != b"JSON" or not 2 <= json_length <= min(size - 20, LARGEST_JSON):
            raise ValueError("The model file is cut short or damaged.")
        try:
            scene = json.loads(file.read(json_length))
        except ValueError:
            raise ValueError("The model file is damaged: its description cannot be read.")
    if not isinstance(scene, dict) or not scene.get("nodes") or not scene.get("meshes"):
        raise ValueError("The model has nothing to draw.")
    used = scene.get("extensions") if isinstance(scene.get("extensions"), dict) else {}
    if kind == ".vrm" and not {"VRM", "VRMC_vrm"} & set(used):
        raise ValueError("This .vrm file carries no VRM character.")
    if kind == ".glb" and not scene.get("skins"):
        raise ValueError("This .glb has no skeleton: the avatar needs a rigged humanoid.")


def manifest(pack, name, asset, source):
    return {
        "schema": "avatar/v1", "avatar": pack, "name": name, "version": "0.1.0",
        "description": f"Imported from {source}. Appearance only: check the model's own licence before sharing it.",
        "default_profile": None, "default_representation": LOOK, "profiles": {},
        "representations": {LOOK: {
            "name": name, "format": "avatar/rig-v1", "root": "assets",
            "presentation": {"kind": "rig", "render": {"adapter": "nori-vrm", "preset": "vita", "asset": asset},
                             "defaults": {"id": pack, "name": name, "tag": "imported model", "moves": True}}}},
        "sources": {},
    }


def write(library, model, file_name, name="", check=lambda folder: None):
    """Move `model` into a new pack in `library` and return the pack's folder name. `check(folder)` is the pack
    validator (the engine's, or jaeger_avatar.packs.load_pack); a pack it refuses is not left behind."""
    import yaml
    library, kind = Path(library), Path(str(file_name)).suffix.lower()
    check_model(model, kind)
    stem = Path(str(file_name)).stem
    name = (" ".join("".join(c for c in str(name or stem) if c.isprintable()).split()) or "Model")[:60]
    slug = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")[:40] or "model"
    pack = next(p for p in (f"imported_{slug}{n}" for n in ("", *(f"_{i}" for i in range(2, 100)))) if not (library / p).exists())
    folder = library / pack
    (folder / "assets").mkdir(parents=True)
    try:
        shutil.move(str(model), folder / "assets" / f"model{kind}")
        (folder / MARK).write_text("Written by Jaeger Avatar's model import. Removing the pack deletes this folder.\n")
        (folder / "avatar.yaml").write_text(yaml.safe_dump(manifest(pack, name, f"model{kind}", Path(str(file_name)).name[:80]), sort_keys=False, allow_unicode=True))
        check(folder)
    except Exception:
        shutil.rmtree(folder, ignore_errors=True)
        raise
    return pack


def imported(library):
    return sorted(mark.parent.name for mark in Path(library).glob(f"imported_*/{MARK}") if PACK.fullmatch(mark.parent.name))


def remove(library, pack):
    folder = Path(library) / str(pack)
    if not PACK.fullmatch(str(pack)) or folder.is_symlink() or not (folder / MARK).is_file():
        raise ValueError("Only a model loaded here can be removed.")
    shutil.rmtree(folder)
