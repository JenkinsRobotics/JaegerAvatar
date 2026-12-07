#!/bin/sh
# Jaeger Avatar.
#   ./run.sh              the app: this repository's screen (ui/desktop, started from Jaeger Agent's) on Jaeger
#                         Agent's runtime, with this repository's packs (avatars/), assets and settings. Flags are the desktop's (--page NAME, --rich-tui, --help). Its state is kept in
#                         .jaeger-avatar/agent and it uses port 8796, so Jaeger Agent's own app can run beside it.
#   ./run.sh --omni       the same app on Jaeger Agent Omni: full-duplex voice (always listening, interruption, room
#                         awareness) in place of the standard Agent's turn-taking voice. It needs an Omni checkout
#                         with its own environment and weights beside this one (../jaeger-module-omni, or
#                         JAEGER_OMNI_PYTHON); nothing here installs it. State is kept apart in .jaeger-avatar/omni.
#                         --omni comes first and combines with --backend.
#   ./run.sh --backend    the backend alone, with no window: the API on port 8796 for any screen to use. ./run.sh
#                         starts the same thing and opens the window on it. Flags are the Agent service's.
#   ./run.sh --body       the agent in a body with no desktop around it, for scripted runs. Flags follow --body
#                         (--avatar PACK[/LOOK], --tools full|short, --mute, --no-mic, --browser, --no-window, --help).
#   ./run.sh --packs      the Packs space: how each pack works, its assets, a preview window, editing and checks.
#                         Every look in it is drawn by the animation module; no agent runs. Flags follow --packs
#                         (--port, --browser, --no-window).
#   ./run.sh --studio     the older Studio, which still has its own renderers. Kept until its remaining tools have
#                         moved to the Packs space. Flags follow --studio (--browser, --scripted, --port).
set -eu
cd "$(dirname "$0")"
state=.jaeger-avatar/agent
engine=
if [ "${1:-}" = "--omni" ]; then
  shift
  JAEGER_AGENT_PYTHON=${JAEGER_OMNI_PYTHON:-../jaeger-module-omni/.venv/bin/python}
  if [ ! -x "$JAEGER_AGENT_PYTHON" ]; then
    echo "No Jaeger Agent Omni environment at $JAEGER_AGENT_PYTHON. Set it up in its checkout (see its README), or name its Python with JAEGER_OMNI_PYTHON." >&2
    exit 1
  fi
  export JAEGER_AGENT_PYTHON
  state=.jaeger-avatar/omni
  engine="--runtime-factory jaeger_omni_v2.standard_runtime:create_runtime"
fi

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
if [ "${1:-}" = "--body" ]; then
  shift; agent_env || exit 1
  exec "${JAEGER_AGENT_PYTHON:-.agent-venv/bin/python}" -m jaeger_agent.body.launcher --project "$PWD" --state-dir .jaeger-avatar "$@"
fi
backend() {
  # The backend alone (backend/): Jaeger Agent's service with this repository's additions. It also hands out the
  # built screen when there is one, so a browser at http://127.0.0.1:8796 works; JAEGER_AVATAR_UI names another
  # screen's build, and JAEGER_AVATAR_UI= serves none (the API only).
  ui=${JAEGER_AVATAR_UI-ui/desktop/dist}
  [ -f "$ui/index.html" ] && set -- --ui "$ui" "$@"
  JAEGER_APP_TITLE="Jaeger Avatar" exec "${JAEGER_AGENT_PYTHON:-.agent-venv/bin/python}" backend --no-open --start \
    --project "$PWD" --state-dir "$PWD/$state" --port 8796 $engine "$@"
}
if [ "${1:-}" = "--backend" ]; then
  shift; agent_env || exit 1
  backend "$@"
fi
if [ "${1:-}" != "--studio" ]; then
  agent_env || exit 1
  # The screen is ui/desktop, built when it is missing or older than its source.
  ui=ui/desktop
  if [ -d $ui/src ] && command -v npm >/dev/null && { [ ! -f $ui/dist/index.html ] || [ -n "$(find $ui/src $ui/index.html $ui/public -newer $ui/dist/index.html -print -quit)" ]; }; then
    (cd $ui && { [ -d node_modules ] || npm ci; } && npm run build) >&2
  fi
  pids=
  trap '[ -z "$pids" ] || kill $pids 2>/dev/null || true' EXIT; trap 'exit 130' INT TERM
  # The backend is its own process, started here and stopped with the window. The window joins whatever answers on
  # the port, so a backend already running (./run.sh --backend) is used as it is. In a checkout with no backend/
  # the window starts Jaeger Agent's own service and screen.
  if [ -f backend/__main__.py ]; then
    mkdir -p $state
    backend >>$state/operator.log 2>&1 &
    pids=$!
    until curl -fs http://127.0.0.1:8796/health >/dev/null 2>&1; do kill -0 $pids 2>/dev/null || break; sleep 0.2; done
  fi
  # The app's Studio section still shows the older Studio's pages from the Studio's own server, started here beside
  # the app. It answers with scripted replies, so no second model is loaded. JAEGER_AVATAR_STUDIO=0 leaves it out.
  if [ -x .venv/bin/python ] && [ "${JAEGER_AVATAR_STUDIO:-1}" != 0 ]; then
    .venv/bin/python -m jaeger_avatar --browser --scripted --port 8790 >.jaeger-avatar/studio.log 2>&1 &
    pids="$pids $!"
  fi
  "${JAEGER_AGENT_PYTHON:-.agent-venv/bin/python}" -m jaeger_agent.ui.desktop --project "$PWD" --state-dir "$PWD/$state" --port 8796 --title "Jaeger Avatar" $engine "$@"
  exit $?
fi

shift
if [ ! -x .venv/bin/python ]; then
  python3 -m venv .venv
  .venv/bin/python -m pip install -r requirements-app.txt || { rm -rf .venv; exit 1; }   # so the next run tries again
fi
# Without the agent's environment the workshop still runs, on scripted replies.
case " $* " in *" --scripted "*) ;; *) agent_env || echo "Scripted replies only." >&2 ;; esac
exec .venv/bin/python -m jaeger_avatar "$@"
