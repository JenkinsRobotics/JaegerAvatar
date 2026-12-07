#!/usr/bin/env python3
"""Are this app's renderer files still the engine's? The engine (jaeger-module-animation, jaeger_animation/avatar/web)
is their home since November 30, 2026; the copies in ui/studio stay until this app's server can serve the engine's.
A renderer change is made in the engine and copied here. Exits 1 naming every file that differs.

    python3 scripts/check_engine_copy.py [path to jaeger_animation/avatar/web]
"""
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parents[1] / "ui/studio"
ENGINE = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / "GITHUB/jaeger-module-animation/.worktrees/dev/jaeger_animation/avatar/web"

moved = json.loads((ENGINE / "MOVED.json").read_text())["files"]
differ = [name for name in moved
          if not (HERE / name).is_file() or hashlib.sha256((HERE / name).read_bytes()).hexdigest() != hashlib.sha256((ENGINE / name).read_bytes()).hexdigest()]
print("\n".join(differ) if differ else f"all {len(moved)} renderer files match the engine")
sys.exit(1 if differ else 0)
