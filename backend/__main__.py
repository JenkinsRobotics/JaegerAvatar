"""Jaeger Avatar's backend: Jaeger Agent's service (chat, voice, the avatar, settings: every /api route) with this
repository's additions. It runs on its own and holds no screen logic; a screen is a separate program that calls it.

    python backend --port 8796 --state-dir DIR --project . --no-open --start [--ui BUILD]

--ui BUILD also hands out one built screen (a folder with index.html, such as ui/desktop/dist) from the same address.
A browser page needs that to call the API, because the service answers only its own pages (jaeger_agent.ui.guard).
Without --ui only the API answers. Every other flag is the Agent service's.

This backend's own routes are modules with the Agent's route shape, answer(app, method, path, body), listed in
ROUTES below: one subject each, and the place a feature is worked out before it moves into Jaeger Agent or the avatar
module for every agent to use.

ponytail: operator_runtime._start_runtime and avatar_selection.manner (personality.py), AvatarView.control/event/play/snapshot and body.on_cue (avatar_commands.py), core.audio.Speaker.play/.stop (avatar_sound.py), host.STATIC, host.MAX_BODY, identity.ASSETS, routes.MODULES, parts.open_part (voice/agent_voice.py) and the
settings class in avatar_size.py are
internal names of jaeger_agent. Move to supported options when Jaeger Agent has them; an Agent update can break this
folder, the only one that may reach in.
"""
import argparse
import signal
import sys
from pathlib import Path

import jaeger_agent.ui.host as host
import jaeger_agent.ui.identity as identity
import jaeger_agent.ui.routes as agent_routes

import avatar_background
import avatar_commands
import avatar_size
import avatar_sound
import avatar_stream
import pack_import
import personality
from voice import agent_voice, routes as voice_routes, sing_routes

ROUTES = [avatar_background, avatar_commands, avatar_sound, avatar_stream, pack_import, personality, sing_routes, voice_routes]
LARGEST_BODY = 4_000_000     # bytes: a minute of voice sample as base64 (the Agent's own limit is 256 kB)


def main(argv):
    ap = argparse.ArgumentParser(add_help=False)
    ap.add_argument("--ui", type=Path)
    args, rest = ap.parse_known_args(argv)
    ui = args.ui.resolve() if args.ui else None
    host.STATIC = ui or Path(__file__).parent / "no-screen"     # a folder that is not there: every page is a 404
    if ui and (ui / "identity").is_dir():
        identity.ASSETS = ui / "identity"                         # the screen's own icons
    avatar_size.apply()
    agent_voice.install()
    avatar_commands.install()
    personality.install()
    agent_routes.MODULES[:0] = ROUTES
    engine = argparse.ArgumentParser(add_help=False)
    engine.add_argument("--runtime-factory", default="")
    engine.add_argument("--state-dir", type=Path)
    chosen, _ = engine.parse_known_args(rest)
    if chosen.runtime_factory.startswith("jaeger_omni_v2.") and chosen.state_dir:
        import omni_settings
        omni_settings.seed(chosen.state_dir)
    host.MAX_BODY = LARGEST_BODY

    def stop(*_):     # a launcher stops the backend with SIGTERM: close the model and the avatar as Ctrl-C would
        raise KeyboardInterrupt
    signal.signal(signal.SIGTERM, stop)
    return host.main(rest)


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
