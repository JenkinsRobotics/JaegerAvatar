#!/usr/bin/env python3
"""Send packs from this repository (where they are developed) to Jaeger Agent (which ships the official ones).

    .agent-venv/bin/python scripts/push_packs.py                    # say what would change; nothing is written
    .agent-venv/bin/python scripts/push_packs.py vita jp01 --write  # copy these packs
    .agent-venv/bin/python scripts/push_packs.py --all --write      # copy every pack

Jaeger Agent's folder is jaeger_agent/ui/avatars in its checkout (--to names another). A pack is copied whole and
replaces the official one of the same name; a pack the reader refuses is never sent. Packs that exist only in
Jaeger Agent are listed and left alone. This changes another repository's files: commit there afterwards.
"""
import argparse
import hashlib
import shutil
import sys
from pathlib import Path

from jaeger_animation.avatar.looks import read_pack
from jaeger_animation.avatar.packs import PackError

HERE = Path(__file__).resolve().parents[1] / "avatars"
OFFICIAL = Path.home() / "GITHUB/jaeger-module-agent/.worktrees/dev/jaeger_agent/ui/avatars"
SKIP = {"__pycache__", ".DS_Store"}


def tree_hash(folder):
    digest = hashlib.sha256()
    for path in sorted(p for p in folder.rglob("*") if p.is_file() and not SKIP & set(p.relative_to(folder).parts)):
        digest.update(path.relative_to(folder).as_posix().encode() + b"\0")
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()


def compare(here, official):
    """{pack: 'new' | 'changed' | 'same' | 'refused: <why>'} for every pack here, and the packs only Jaeger Agent has."""
    state = {}
    for manifest in sorted(here.glob("*/avatar.yaml")):
        folder = manifest.parent
        try:
            read_pack(folder)
        except (PackError, OSError) as exc:
            state[folder.name] = f"refused: {exc}"
            continue
        there = official / folder.name
        state[folder.name] = "new" if not there.is_dir() else "same" if tree_hash(folder) == tree_hash(there) else "changed"
    only_there = sorted(p.name for p in official.iterdir() if p.is_dir() and p.name not in state) if official.is_dir() else []
    return state, only_there


def push(here, official, names):
    """Copy the named packs. Each is copied beside its place and swapped in, so a failure leaves the official one whole."""
    official.mkdir(parents=True, exist_ok=True)
    for name in names:
        staged, old = official / (name + ".incoming"), official / (name + ".old")
        shutil.rmtree(staged, ignore_errors=True); shutil.rmtree(old, ignore_errors=True)
        shutil.copytree(here / name, staged, ignore=shutil.ignore_patterns(*SKIP))
        if (official / name).exists():
            (official / name).rename(old)
        staged.rename(official / name)
        shutil.rmtree(old, ignore_errors=True)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("packs", nargs="*", help="pack ids to send")
    parser.add_argument("--all", action="store_true", help="every pack that is new or changed")
    parser.add_argument("--to", type=Path, default=OFFICIAL, help="Jaeger Agent's packs folder")
    parser.add_argument("--write", action="store_true", help="copy; without it, only say what would change")
    args = parser.parse_args(argv)
    state, only_there = compare(HERE, args.to)
    unknown = [name for name in args.packs if name not in state]
    if unknown:
        sys.exit(f"No such pack here: {', '.join(unknown)}")
    wanted = [n for n, s in state.items() if s in ("new", "changed") and (args.all or n in args.packs)]
    refused = [f"{n}: {s[len('refused: '):]}" for n, s in state.items() if s.startswith("refused") and (args.all or n in args.packs)]
    for name, what in state.items():
        if what != "same":
            print(f"  {name:<24} {what}")
    print(f"{sum(s == 'same' for s in state.values())} packs are the same in both. Only in Jaeger Agent: {', '.join(only_there) or 'none'}.")
    if refused:
        sys.exit("Not sent, the reader refuses: " + "; ".join(refused))
    if not args.write:
        print(f"Nothing was written. {len(wanted)} would be sent" + (": " + ", ".join(wanted) if wanted else "") + ". Add --write to send.")
        return
    push(HERE, args.to, wanted)
    print(f"Sent {len(wanted)} to {args.to}: {', '.join(wanted) or 'nothing to send'}. Commit there.")


if __name__ == "__main__":
    main()
