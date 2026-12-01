#!/bin/sh
# Jaeger Avatar.
#   ./run.sh              the app: Jaeger Agent in an avatar from avatars/, on the shared screen (what a robot runs,
#                         without the robot). Flags are Jaeger Agent's launcher's: --avatar PACK[/LOOK], --tools full|short,
#                         --mute, --no-mic, --browser, --no-window, --help.
#   ./run.sh --packs      the Packs space: how each pack works, its assets, a preview window, editing and checks.
#                         Every look in it is drawn by the animation module; no agent runs. Flags follow --packs
#                         (--port, --browser, --no-window).
#   ./run.sh --studio     the older Studio, which still has its own renderers. Kept until its remaining tools have
#                         moved to the Packs space. Flags follow --studio (--browser, --scripted, --port).
set -eu
cd "$(dirname "$0")"

agent_env() {
  # The agent (the model, its voice and its hearing) has its own environment: JaegerOS needs Python 3.11 or 3.12.
  # The first install builds llama.cpp and takes some minutes.
  if [ ! -x "${JAEGER_AGENT_PYTHON:-.agent-venv/bin/python}" ]; then
    py=$(command -v python3.12 || command -v python3.11 || true)
    if [ -z "$py" ]; then
      echo "No Python 3.11 or 3.12 here, so no agent. Install one and run again." >&2; return 1
    elif "$py" -m venv .agent-venv && .agent-venv/bin/python -m pip install -r requirements-agent.txt \
         && .agent-venv/bin/python -m playwright install chromium; then :
    else
      rm -rf .agent-venv
      echo "The agent did not install (see above). The next run tries again." >&2; return 1
    fi
  fi
}

if [ "${1:-}" = "--packs" ]; then
  shift; agent_env || exit 1
  exec "${JAEGER_AGENT_PYTHON:-.agent-venv/bin/python}" -m jaeger_avatar.workshop "$@"
fi
if [ "${1:-}" != "--studio" ]; then
  agent_env || exit 1
  exec "${JAEGER_AGENT_PYTHON:-.agent-venv/bin/python}" -m jaeger_agent.body.launcher --project "$PWD" --state-dir .jaeger-avatar "$@"
fi

shift
if [ ! -x .venv/bin/python ]; then
  python3 -m venv .venv
  .venv/bin/python -m pip install -r requirements-app.txt || { rm -rf .venv; exit 1; }   # so the next run tries again
fi
# Without the agent's environment the workshop still runs, on scripted replies.
case " $* " in *" --scripted "*) ;; *) agent_env || echo "Scripted replies only." >&2 ;; esac
exec .venv/bin/python -m jaeger_avatar "$@"
