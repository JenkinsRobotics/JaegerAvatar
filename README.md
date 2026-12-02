<h1 align="center">Jaeger Avatar</h1>
<p align="center"><strong>A character, a voice, a place to perform.</strong></p>
<p align="center"><a href="https://jenkinsrobotics.github.io/JaegerAvatar/">Project website</a> · <a href="dev/docs/reality/STATUS.md">Current status</a> · <a href="dev/docs/vision/ARCHITECTURE.md">Architecture</a></p>

**Release 0.4.0** (December 2, 2026). The release branch is `master`; ongoing work uses `dev`.

Jaeger Avatar is the application for developing and testing avatar packs: 58
packs and 117 looks in `avatars/`. It opens **Jaeger Agent 1.6.1's desktop app**
on those packs, so any of them can be worn, talked with and shown on display
windows, and it adds the **Packs space**: tools for seeing how a pack works,
previewing every look, browsing assets and editing a pack with checks. Packs
developed here are sent to Jaeger Agent, which ships the official ones. It runs
from source; there is no desktop installer.

## Run

```sh
./run.sh                 # the app: Jaeger Agent's desktop app on the packs in avatars/
./run.sh --body          # the agent in a body with no desktop, for scripted runs
./run.sh --packs         # the Packs space: how a pack works, its assets, a preview window, editing, checks
./run.sh --studio        # the older Studio (see below)
```

**The app** (since December 2, 2026) is Jaeger Agent 1.6.1's desktop app,
started on this repository (`jaeger_agent.ui.desktop --project`): the same
application as Jaeger Agent's own, with every page it has (Chat with saved
chats and tabs, Agent space, Scheduled, Customize, Animatronics, Robot, Avatar
and Settings). Its Avatar and Robot pages show this repository's packs
(`avatars/`), so a pack being developed here can be worn, demonstrated in Pack
demo and sent to display windows before it is pushed to Jaeger Agent. It keeps
its own state in `.jaeger-avatar/agent` and its own port (8796), apart from an
installed Jaeger Agent, and its windows are titled Jaeger Avatar. The first run wears the avatar `avatar.toml` names;
after that it is chosen in the app. `./run.sh --body` is the earlier launcher
(the robot pages only; `--avatar PACK[/LOOK]`, `--help` lists the rest).

**The Packs space** (December 2, 2026) is what this application has that a
robot does not. Choose a pack and it shows, in sub-tabs: *How it works* (who the
character is, and for each look what draws it and what it can show), *Preview*
(a window where the look plays with a button for every feeling, reaction and
action it offers, where it looks and how far its mouth is open, with no agent
running), *Assets* (every file by kind, with pictures and clips shown and any
file the engine can play sent to the preview window), *Edit* (`avatar.yaml`,
saved only when the pack reader accepts it) and *Checks and files*. A *Compare*
page holds up to four looks side by side under one set of controls. It draws
nothing itself: every look is a body opened by the animation module, the one
Jaeger Agent and the robots use, and its page is in the same NexusUI shell.

Packs are developed here and shipped by Jaeger Agent:
`.agent-venv/bin/python scripts/push_packs.py` says which packs differ from
Jaeger Agent's official ones, and sends the ones named when given `--write`.

**The older Studio** (`--studio`) is described in the rest of this page. It
still has its own conversation, agent host, rig driver and copies of the
renderers, which the app and the Packs space no longer use. It is kept only
until its remaining tools have moved, and is then to be removed.

`./run.sh --studio` opens **http://127.0.0.1:8790/**. `--studio --scripted` needs no conversational
model; `--studio --port 8790` selects the local port. On a fresh checkout, the launcher
creates `.venv` and installs `requirements-app.txt`, then creates `.agent-venv`
(Python 3.11 or 3.12) and installs the agent with its voice and hearing from
`requirements-agent.txt`, and the Chromium that draws live looks for the app. Neural voice/hearing models are downloaded on first
use. The language model is one file you download once:

```sh
curl -L --create-dirs -o ~/.lmstudio/models/lmstudio-community/gemma-4-E4B-it-GGUF/gemma-4-E4B-it-Q4_K_M.gguf https://huggingface.co/lmstudio-community/gemma-4-E4B-it-GGUF/resolve/main/gemma-4-E4B-it-Q4_K_M.gguf
```

It is 5.3 GB. Without it, or without the agent, the header says why and
scripted replies answer. The application currently runs from source; there is
no packaged desktop installer.

The [demo pack launcher](http://127.0.0.1:8790/demo-packs.html) opens each live
character directly. See the [demo pack review](dev/docs/packs/DEMO_PACK_REVIEW.md)
for the new vector studies and their scope.

Conversation is the [JaegerAgent host](dev/docs/runtime/SETUP.md).
It runs the public JaegerAgent API in a separate Python 3.11/3.12 environment,
with the language model loaded inside the agent (llama.cpp, on the GPU): no
model server. The model is Jaeger Agent's own choice (its default, Gemma 4 E4B, in the folder the command above uses). The header identifies the actual brain; without the agent or a
model file, scripted replies and performances remain available. JaegerAI is not required. By default the agent is Jaeger Agent's voice loop: its tools are on, its voice and hearing come from the Jaeger Kokoro and Whisper modules, and it moves the avatar with its own `avatar` tool.

## Characters and packs

**57 avatar packs, 64 persona profiles and 109 representations; every pack has a live rig.** The existing
Mochi, JaegerAI, JaegerAgent, and Omni V2 (`omni_core` / Lyra) library remains intact, including Clanker and the
sculpted Jaeger artwork. **Avatar library** shows live rigs, portraits, video
representations and source-only entries separately. Imported Python/MScript
artwork is preserved but not executed by the browser.

Fourteen live representations are included: Vita, Vita · KIN, Mochi, Vee, Nori,
Ace, Sol, Pip, Bo, Rook, Maya, Momo, JP01 and the archived Aster VRM. JP01 is
Jenkins Robotics' pan-tilt display head: Mochi's face on a square screen, with its
side LED rings and the head firmware's wake-up. It can also wear other faces, each a
library pack: JP01 Matrix (the firmware's blue LED eyes), JP01 T-Face (the warm
pixel face from the real build) JP01 Ring Eyes (the JX screen face) and JP01 Neon (line-art LED emotes, a grin,
<3, o_o, uwu and X_X, that switch with its mood). The Face menu under the stage switches
any JP01 between all of these and Mochi eyes with a mouth, lips or a voice waveform (lip synced
with Vita's vowel shapes).
JP01's body is the real Onshape assembly, opening on its top half like Vita. Vita's two looks
share a pack and conversation. Persona selection in Studio is independent of
appearance. Existing Mochi defaults and its original source variants are preserved.

Mochi (now archived) demoed how a hardware integration works; this app is the full end-to-end test bed — every hardware body simulated at its native pixels — and JP01 is the real integration.

Jaeger Avatar owns **`avatar/v1`**, the successor to character packs. Pack data
contains identity, assets and representation defaults. Conversations, model
configuration, credentials and tool permissions belong to the runtime.
An agent is optional for manual, scripted or tracked performance.

```sh
python3 -m pip install -r requirements-packs.txt
python3 -m jaeger_avatar.packs list
python3 -m jaeger_avatar.packs validate
```

See [pack format](dev/docs/packs/AVATAR_PACKS.md) and
[migration details](dev/docs/runtime/DEMO_MIGRATION.md).

## Voice, lip sync and singing

- **Nori remains the default lip sync.** Studio → Lip sync offers **KIN vowels +
  Nori smoothing**. The comparison button plays the exact same recording in both
  modes; change the selector and replay. KIN's five approximate vowel shapes use
  Nori's mouth springs while Nori continues supplying emphasis, blinks and body
  acting. Neither method provides text/phoneme alignment.
- **Singer A** is the exact prepared SoulX/Kokoro-reference recording preferred
  in KIN. Play it in Studio or leave **Singer A finale** enabled for an additional
  chapter after Nori's original reel. It is clearly labelled as prepared audio.
- **Fresh songs** use **Jaeger Agent Omni V2's native MLX Kokoro neural singer** (`/agent/sing`, VocalSet vibrato/glide + Expressive Adapter + Decoder LoRA + 40 Hz neural lip-sync) directly in the active character's voice, in under a second. The saved Singer A sample also continues to work offline.
- Kokoro speech, Whisper hearing, live mic lip sync, optional webcam tracking,
  local model loading, recording and output windows come from Nori. The local
  audio bridge is retained; JaegerOS speech-topic integration remains planned.

## Integration boundaries

| Project | Responsibility |
| --- | --- |
| Jaeger Avatar | Application, pack library, rig, rendering and performance coordination. |
| JaegerAgent | Actual conversational engine, hosted through its public API; no engine code copied. |
| JaegerLyra | Optional SoulX singing implementation and models. |
| JaegerAI | Optional connected-assistant integration, still planned. |
| JaegerOS / JaegerAnimation | Runtime contracts and robot display/media pathways; pose-bus integration is planned. |
| Mochi / JP01 | Robot demonstration and deployment consumers. |
| Aether Animation | Physical rig control, calibration and digital twins. |

The agent owns an in-memory session per browser conversation and pack. Switching
Vita's representation preserves it; Start over starts that character's new
conversation. Persistent memory, tools, pack authoring GUI, connected JaegerAI
and physical robot control are not part of this migration.

## Development

```sh
npm test
python3 -m unittest discover -s tests -v
python3 scripts/check_site.py
git diff --check
```

Browser acceptance results and lip-sync recordings are in
[dev/evidence/migration](dev/evidence/migration/). Historical Nori benchmarks are
retained under `dev/evidence/nori-baseline`; their measurements describe the old
apps, not this runtime. [Setup and verification](dev/docs/runtime/SETUP.md).

The static project website is in `docs/`; it is separate from the runnable app
and keeps its existing `gh-pages` publishing route. The inherited `workspace/`,
`examples/`, `{{package_name}}/` and `pyproject.toml.example` remain reference
scaffolds. [Documentation map](dev/docs/README.md).

## Licenses

Application repository: [Apache-2.0](LICENSE). Imported models, characters,
third-party code and optional engines retain their original terms. See the
[import and dependency inventory](app/licenses/README.md), original license
files, source hashes and each model's embedded metadata.

## Robot pack exports

Build portable packs with `.venv/bin/python -m jaeger_avatar.deploy build --output dist/robot-packs-alpha-0.1`.
The exporter preserves all 50 native packs and creates 46 explicit Mochi-compatible
representation views (including Mochi Classic). The previous 45 and the new Classic export passed local offline rendering; this is not physical
JP01 qualification. [Deployment guide](dev/docs/packs/ROBOT_DEPLOYMENT.md) and
[future development references](dev/docs/vision/OPEN_SOURCE_REFERENCES.md).

[Mochi demo family](dev/docs/packs/MOCHI_DEMO.md): Classic, Enhanced, Live and Portrait, alongside Momo Shell.
