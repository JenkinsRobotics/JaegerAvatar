"""What is in the catalog, as the animation module's pack reader sees it."""
from pathlib import Path

from jaeger_animation.avatar.looks import looks, open_look, read_pack
from jaeger_animation.avatar.packs import ID, PackError, load_pack, local_path

SKIP = {"__pycache__", ".DS_Store"}


def folder_of(catalog, pack):
    """The folder of a pack named by a page, or PackError: a name is an id, never a path."""
    if not isinstance(pack, str) or not ID.fullmatch(pack) or not (Path(catalog) / pack / "avatar.yaml").is_file():
        raise PackError(f"There is no pack {pack!r}")
    return Path(catalog) / pack


def summary(folder):
    """One pack for the list: its looks, or the first thing wrong with it. A broken pack is named, not left out."""
    try:
        data = read_pack(folder)
        return {"id": data["avatar"], "name": data["name"], "version": data["version"], "problem": "",
                "default_look": data.get("default_representation"), "profiles": sorted(data.get("profiles", {})),
                "looks": [{k: row[k] for k in ("key", "name", "format", "adapter", "body", "reason")} for row in looks(folder)]}
    except (PackError, OSError) as exc:
        return {"id": folder.name, "name": folder.name, "version": "", "problem": str(exc), "default_look": None, "profiles": [], "looks": []}


def catalog(root):
    return [summary(manifest.parent) for manifest in sorted(Path(root).glob("*/avatar.yaml"))]


KINDS = {".png": "picture", ".jpg": "picture", ".jpeg": "picture", ".webp": "picture", ".gif": "picture", ".svg": "picture", ".bmp": "picture",
         ".mp4": "video", ".webm": "video", ".mov": "video", ".vrm": "model", ".glb": "model", ".gltf": "model",
         ".py": "script", ".mscript": "script", ".js": "script", ".mjs": "script", ".yaml": "data", ".yml": "data", ".json": "data",
         ".wav": "sound", ".mp3": "sound", ".ogg": "sound"}
PLAYED = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".mp4", ".webm", ".mov", ".py", ".mscript"}   # what the engine plays as a single file


def how(folder, data, row):
    """How one look works, for a person reading the pack: what draws it and what it can show."""
    presentation = data["representations"][row["key"]]["presentation"]
    render = presentation.get("render", {})
    told = {"drawn_by": "the clip players" if row["playable"] else "the renderer page" if row["body"] else "",
            "kind": presentation.get("kind", ""), "preset": render.get("preset") or "", "asset": render.get("asset") or "",
            "declared": presentation.get("controls") or {}, "expressions": []}
    if row["playable"]:
        told["expressions"] = sorted(open_look(folder, row["key"]).expressions)
    return told


def file_of(catalog_root, pack, relative):
    """One file of a pack, for the page to show. The reader's own rule decides that it is inside the pack."""
    path = local_path(folder_of(catalog_root, pack), relative)
    if not path.is_file():
        raise PackError(f"{relative} is not a file of this pack")
    return path


def detail(catalog_root, pack):
    """One pack opened up: its avatar.yaml as text, who it is, its files, and whether its sources still match their record."""
    folder = folder_of(catalog_root, pack)
    row = summary(folder)
    sheet, sources = {}, ""
    if not row["problem"]:
        data = read_pack(folder)
        full = {r["key"]: r for r in looks(folder)}
        row["looks"] = [{**look, **how(folder, data, full[look["key"]])} for look in row["looks"]]
        row["default_profile"] = data.get("default_profile")
        sheet = data.get("profiles", {}).get(data.get("default_profile"), {}).get("character", {})
        try:
            load_pack(folder, verify_sources=True)
        except PackError as exc:
            sources = str(exc)
    files = [{"path": p.relative_to(folder).as_posix(), "bytes": p.stat().st_size, "kind": KINDS.get(p.suffix.lower(), "other"),
              "played": p.suffix.lower() in PLAYED}
             for p in sorted(folder.rglob("*")) if p.is_file() and not SKIP & set(p.relative_to(folder).parts)]
    return {**row, "yaml": (folder / "avatar.yaml").read_text(encoding="utf-8"), "sheet": sheet, "sources_problem": sources,
            "files": files, "bytes": sum(f["bytes"] for f in files)}
