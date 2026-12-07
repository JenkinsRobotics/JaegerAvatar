# Gen5 Companion pack — December 5, 2026

Added `avatars/gen5_companion` to the canonical catalog, with identical copies in
Jaeger Agent and Omni. It uses the existing `avatar/v1` format and the procedural
MathScript renderer: speech mouth, gaze, emotions, blink/wink, nod/wave/shake,
Stop and expiring controls. It carries no model, runtime memory or permissions.
It needs the local JaegerAnimation update that forwards the controller state
to procedural packs. Older releases may render its face without those controls.
The standard Agent frame stream and controls were exercised in automated tests;
this does not qualify physical robot displays.

# The repository owns its screens in `ui/` — December 4, 2026

Not released. `ui/studio/` is the Studio, moved from `app/web/` with its
references; its Python server stays in `app/`. `ui/desktop/` is a copy of Jaeger
Agent's frontend source (`jaeger-module-agent/ui` at `fdf3357`, v1.6.2) that this
repository changes.

The backend is its own folder and its own process. `backend/` is Jaeger Agent's
service with this repository's additions (the avatar's frames at
`/api/avatar/stream`, the 720 x 1280 default size); it holds no screen logic and
`ui/` holds no Python. `./run.sh --backend` runs it alone on port 8796;
`./run.sh` builds `ui/desktop` when its source is newer, starts the same backend,
opens the desktop window on it and stops it when the window closes. A backend
that is already running is used as it is. `--ui BUILD` makes the backend hand out
one built screen from its own address, which a browser page needs because the
service answers only its own pages; another screen is another `--ui` folder
(`JAEGER_AVATAR_UI`) or a program calling the API. `backend/` sets internal names
of the pinned `jaeger_agent` package, which an Agent update can break. The
backend ran alone on a test port with and without a screen; the window joining
it through `./run.sh` was not exercised.

`./run.sh --omni` (December 6, 2026) runs the same backend and window on Jaeger
Agent Omni's runtime: full-duplex voice in place of the standard Agent's. It uses
the Python of an Omni checkout beside this one (`../jaeger-module-omni/.venv`, or
`JAEGER_OMNI_PYTHON`), which nothing here installs or pins, and keeps its state
in `.jaeger-avatar/omni`; the first start copies the standard settings and sets
Omni's model, hearing model, microphone and expression cues
(`backend/omni_settings.py`). `./run.sh` without the flag is unchanged. Run once
on this machine: the backend reported ready on `omni-mlx`, Vita was on stage,
this repository's voice routes answered, and after a page loaded her look she
offered 17 emotions and 8 actions. Not exercised: a spoken conversation, an
interruption, a gesture made mid-sentence, or the desktop window itself.
Playwright had to be added to Omni's environment by hand for the avatar's frames.

The Studio and `app/` are to be deleted once every Studio feature is a backend
route with a native page in `ui/desktop`. Features are worked out here first, as
routes any screen or agent can call, before they move into Jaeger Agent or the
avatar module. A code read on December 4 found 2 of the Studio's 15 tabs fully
native (Perform, Avatar library), 9 partly and 4 not at all.

Moved so far, the voices:

- `backend/voice/` holds the voice engine and the sound-only lip-sync analysis
  (moved from `app/`; the Studio's server imports them from there) and routes
  under `/api/voice/`: the voice list, one line said in one voice with its lip
  closures and timings, adding a voice from a sample with consent, deleting an
  added voice, and mouth poses from a sound.
- `ui/desktop` has a Voice section with two native pages. Voices: hear any voice
  say a line, give it to the agent, add a voice from a recording or
  a file, delete an added one. Compare voices: one line in two voices with how
  long each took, how long it runs, its peak level and lip closures. The framed
  Compare voices tab is removed.
- Where the agent's replies are spoken can be chosen. The agent opens its voice
  through the `tts` slot; `backend/voice/agent_voice.py` puts a router in front
  of it, so the voice setting names the system: a bare name is the installed
  Jaeger voice module, `kokoro:<name>` the backend's Kokoro,
  `chatterbox:default` Chatterbox, `clone:<id>` an added voice. The module
  speaks the line while a system is loading or fails. Every voice on the Voices
  page has Give to the agent; the change restarts the agent's runtime.
- Voices are listed by system (Chatterbox, the backend's Kokoro, the Jaeger
  voice module's Kokoro, added voices), and Compare voices takes any two, from
  the same system or different ones. No other system (Piper, a cloud voice) is
  wired in yet; one is added in `voice_engine.py` and `routes.py`.
- How the agent listens is on the Voices page: Jaeger Agent's four audio modes
  (two half duplex, interruptible, full duplex) with whether each can run. On
  this machine the interruptible and full duplex modes are shown as not ready:
  they need `pyaec` (`jaeger-agent[multimodal-duplex]`), which is not installed.
  Nothing measures one mode against another yet.
- Panels in the new app can be squared (edge to edge, the default) or rounded
  cards, and the views beside the conversation can be shown, hidden and moved
  left or right, from the header's "Arrange the panels" button. Both are kept
  per device. Run in Chromium on a test port, wide and narrow; not in the
  desktop window. The rounded style covers pages built from panes (chat,
  workspace, tasks), not every page, and it is not a full theme engine: colours
  and fonts are unchanged.
- Limits and what was run: the agent's own voice node, opened as the agent
  opens it, spoke through the backend's Kokoro and through Chatterbox and fell
  back to the module, in a script that plays no sound; the agent speaking a
  reply aloud through a routed voice in the app was not run. Kokoro, Chatterbox
  and module lines, adding and deleting a voice, lip sync, saving the voice and
  listening mode, and both pages were run in Chromium on a test port. Speaking
  with an added voice and recording a sample from the microphone were not. A
  routed voice gives the agent no lip-closure marks. The Studio's side-by-side
  mouth preview is not in Compare voices. Added voices and downloaded models
  stay in `app/.cache` until `app/` goes. `parts.open_part` is an internal name
  of the Agent.
- Singing is in the backend (`backend/voice/sing_routes.py`) with a native Sing
  page: a lyric on a tune in any voice, or a Kokoro voice on the beat or
  half-sung over a music box. The JaegerLyra singer's routes moved too, but
  JaegerLyra is not on this machine, so that path was not run. The Studio's
  fourth singer (the agent's own `[sing:melody]` tag through the old voice
  loop) has no route here.
- A clip can be performed as the avatar (`backend/voice/perform.py`): it goes to
  the agent's own speaker and avatar outputs. Sing and the Voices page use it.
  Run with a silent clip and in unit tests only; nobody has yet heard a song or
  watched her mouth through it. It cuts across the agent if it is speaking.

The rest of the Studio, moved on December 7, 2026. The app no longer frames the
Studio's pages or starts its server; `./run.sh --studio` still opens the older
Studio on its own, and `ui/studio` and `app/` are still in the repository.

- Recording carries her voice: `backend/avatar_sound.py` hands out what the
  agent's speaker plays (`/api/avatar/sound`) and the Record button mixes it in.
- Demo reel (Perform page and the avatar view): the Studio's beats through the
  Agent's scenes, with chapter, progress, pause between beats and an optional
  sung finale. Moves a look does not offer are left out.
- Keyboard shortcuts, app-wide: stream mode, voice mode, record, pause reel and
  one-key moves. Esc is the full Stop only during a reel.
- Output windows on green or clear (`/?surface=display&bg=green|clear`) and a
  Room/Green background choice (`backend/avatar_background.py`).
- Pages: Data flow (with microphone and camera meters), Avatar inputs (every
  command she is given, `backend/avatar_commands.py`), Event log, Personality
  (dials kept per pack in the state folder, `backend/personality.py`), Agent
  controls (each offered move is a button), How this is animated (face sheet
  drawn by the engine, PNG export, pack files), Tracking (webcam gaze and mouth,
  live microphone lip sync).
- Load a .vrm or .glb from the Avatar library (`backend/pack_import.py`): it
  becomes a pack `imported_<name>` in the library folder and can be removed.

Run on December 7 against the pinned Agent in headless Chromium on a test port:
every page above opened without a page error; a move pressed on Agent controls
and the W key reached the avatar and appeared in Avatar inputs; the face sheet
drew from the engine; the new routes answered. Not run: anything that makes
sound (the reel, a recording with her voice), a real camera or microphone, a
model upload, a turned dial reaching a reply, any of it on `--omni`, and the
desktop window.

Known not to work or not to exist:

- Green and clear backgrounds still show the room for VRM looks: the engine's
  room canvas sets `display:block` inline, which beats the rule that hides it
  (`jaeger_animation/avatar/web/render-vrm.js`). Needs a fix in the animation
  module. Clear is keyed from green in the page, not true alpha.
- The engine has no input for: expression level (energy), mood backdrop and
  calm camera, "on twos" timing, the LED eyes-and-mouth display, or webcam head
  turn, blink, brows and smile. None of these has a control in the app.
- On the pinned Agent 1.6.2 there are no per-turn timings, so Data flow shows
  none, and its requests for them are refused.
- A pause in the reel waits for the line being spoken to end.

Changed in `ui/desktop` so far:

- The avatar view fills its pane and has the Studio's buttons on it (Stream
  mode, front, three-quarter, side, back, whole body). New installs draw the
  avatar at 720 x 1280 in place of a 512 square.
- The view's controls fold into single floating icons that open into their
  buttons: one for the pack's looks (choosing one wears it), one for turning.
- Record, in the avatar view's floating bar, saves the avatar's frames as a
  video file, with her voice (see above).
- The app icon and page title are Jaeger Avatar's. The menu bar icon is still
  the Agent's.
Checks run: 57 Studio JS tests, 147 Python tests, `scripts/check_site.py`, pack
validation, and in `ui/desktop` the typecheck, build and 73 unit tests. A browser
run against the service (then `ui/serve.py`, now `backend/`) with a new state folder showed the view buttons, a
saved recording and four Studio pages. The copied Playwright suite in
`ui/desktop/tests` still expects the Agent's checkout layout and was not run;
the desktop window opened by `./run.sh` and Safari were not exercised.

# Release 0.5.0 — December 2, 2026

Published on `master` and tagged `v0.5.0`. The app is Jaeger Agent 1.6.2's
desktop (pin `fdf3357`, tag `v1.6.2`): in-app update discovery, menu bar status
with a "needs you" highlight, the app named Jaeger Avatar in its sidebar, window
and menu bar, and scheduled reminders that can be marked done or paused from the
chat. Packs, the Packs space and pushing packs are unchanged from 0.4.0. It is a
source release: no desktop installer. Checks run: `scripts/check_site.py`,
`git diff --check`, pack validation and the 146 unit tests.

# Release 0.4.0 — December 2, 2026

Published on `master` and tagged `v0.4.0`; the previous release there was 0.2.0.
It carries the work recorded below since then: packs in `avatars/` (58 packs,
117 looks), the app as Jaeger Agent 1.6.2's desktop started on this repository,
the Packs space, and pushing packs to Jaeger Agent. README and the project
website describe this release. It is a source release: no desktop installer.
Checks run for the release: `scripts/check_site.py`, `git diff --check`, the
pack validator and the unit tests (results in the release commit message).

# The app is Jaeger Agent's full desktop — December 2, 2026

`./run.sh` now starts `jaeger_agent.ui.desktop --project` on this repository
(port 8796, state in `.jaeger-avatar/agent`) in place of the body launcher,
whose screen had the robot pages only: no saved chats, tabs, Agent space,
Customize or Settings pages. `--body` keeps that launcher for scripted runs.
The Agent pin is the 1.5.1 release (`29f50b6`, tag `v1.5.1`), which adds
`--project` and `--title`; the app's windows are titled Jaeger Avatar. Implemented in JaegerAgent; this
repository changes `run.sh`, its test, the pin and these documents. The Packs
space (`--packs`) and the older Studio (`--studio`) are unchanged.

# Agent 1.6.2 pin — December 2, 2026

The Agent pin is the 1.6.2 release (`fdf3357`, tag `v1.6.2`): the menu bar item
shows status and says when a person is needed, Settings > Mac app can rename
the app, and a scheduled reminder can be marked done or paused from the chat.
`run.sh` is unchanged. Reinstalled into `.agent-venv`.

# Agent 1.6.1 pin — December 2, 2026

The Agent pin is the 1.6.1 release (`0bcdea1`, tag `v1.6.1`), which adds
installing a release from Settings > Updates. That button is for a packaged
install; this app is updated by changing the pin in `requirements-agent.txt`.
`run.sh` is unchanged. Reinstalled into `.agent-venv`.

# Agent 1.5.0 and companion release pins — December 2, 2026

The development launcher now pins the released Agent 1.5.0, Animation 0.8.0,
Kokoro TTS 0.16.0 and Whisper STT 0.15.0 commits. Each release is published on
its repository's default `master` branch with an annotated version tag. The
JaegerOS pin is unchanged; Omni training work is excluded. Hardware 0.2.0 is a
separate module release and is not added as a launcher dependency.

This only updates supported dependency references; no character pack data,
runtime implementation or application release version changes here. Release
validation includes 1,014 Agent tests from an installed wheel, companion module
suites and clean wheel/resource checks. Existing hardware/model qualification
limits still apply. Avatar site and whitespace checks pass.

# Whole-avatar selection and shared desktop workflows — December 1, 2026

Agent now pins `cf43325`. Selecting an avatar applies its saved character profile,
traits, preferred voice and appearance together. Temporary selection and startup
default are separate, including the chosen profile. Private memory, conversations,
credentials, tool permissions and model choice remain owned by the runtime instance.
No canonical pack data or provenance snapshots were changed.

The shared Agent desktop now connects the existing staged Deep Think runner to
its primary queue, with saved plans, receipt verification, bounded retry, cancellation,
optional idle scheduling and model restoration. It also adds validated instance
archive/import/restore on next launch, scoped Home Assistant/fal integration setup,
and recovery of its owned backend after an unexpected exit. Deep sleep and a full
autonomous training lifecycle remain separate work.

Implementation stays in JaegerAgent; this repository only updates the supported
dependency pin. Validation there passed 1,013 full-suite Python checks, additional
subprocess recovery/archive checks, 62 UI unit tests, 25 distinct browser workflows,
production build/typecheck and focused lint/diff checks. No live device actions or
paid generations were performed. Avatar site and diff checks passed.

# Portrait cards and dedicated Character navigation — December 1, 2026

Agent now pins `75f56fe`. Avatar library uses larger portrait cards with character
roles, authored traits, version, activation state and direct actions. Character
has its own Avatar sidebar entry beside Avatar library, Pack demo and Assets,
with a character picker and separate per-pack draft recovery. Existing list view,
Details, editing panels and activation behavior remain available.

Implementation remains in the shared Agent desktop; this repository only updates
its dependency pin. No canonical avatar data, assets or runtime settings changed.
Agent validation passed: 19 pack/authoring checks, 62 UI unit tests, six real-server
browser workflows and production build/typecheck. Desktop/narrow and dark/light
layouts were inspected. Avatar site and diff checks passed.

# Character workspace in the shared desktop — December 1, 2026

Agent now pins `96e7b58`. Avatar library cards and rows expose **Open character**,
with Overview, Character, Traits, Looks & controls, Assets and Pack settings.
The shared UI reads existing persona profiles and edits the canonical avatar.yaml:
identity, narrative, voice preferences, traits, defaults and appearance parameters.
It validates drafts through the animation module, preserves source assets and
provenance, retains backups and rejects stale saves. No Agent implementation or
renderer is copied into this repository.

Activation saves the appearance for the next launch. Persona application is an
explicit separate action and retains Operator's conversation and permissions.
Independent previews reuse existing players; unsaved drafts survive section
navigation. Full asset/rig creation is outside this character editor.

The review also found a pre-existing panel shutdown race: closing buffered stdin
after the renderer exited could raise BrokenPipeError and skip the remaining pipe
cleanup. That cleanup now tolerates the exited child, with a regression test.

Validation: 58 packs / 65 profiles / 117 representations, 145 Avatar tests,
Agent's 80 focused Python checks, 62 UI unit tests and four browser workflows.
Build/typecheck, site and diff checks passed. No voice-quality or clean remote
installation qualification is claimed; these are local development commits.

# Compact floating input — December 1, 2026

Agent now pins `a7ed8fc`. The floating input omits its extra shortcut/status row
and keeps the message field plus shared model/voice/access controls. Native
height adapts to the smaller layout. Four browser checks, three focused Python
tests and Agent's production build passed; Avatar's site and diff checks passed.

# Additional Agent desktop surfaces — December 1, 2026

The Agent dependency now pins `f94242c`. It adds a Lilith-inspired compact
menu and a separate Floating Input window alongside Classic, Nexus and Quick
Ask. The popup uses shared model, tool/permission, speaking, dictation and voice
controls, supports new/current conversations and slash commands, and has no
manual input resize/drag handles. Agent owns the implementation; Avatar embeds
no duplicate desktop code or inference runtime.

Agent checks passed: 60 targeted Python tests, 61 UI unit tests, 14 browser
scenarios, build/typecheck and native tray/popup/model-picker inspection.
Voice request wiring and recording cleanup were tested with controlled responses;
audio hardware quality and a clean remote install were not qualified. Global
shortcuts still require macOS permissions. These remain local development commits.

# Native Agent visibility fix — December 1, 2026

The Agent dependency now pins `f9a477f`, fixing the development macOS app's menu
registration and window reopening. Agent owns the native launcher, menu health
and window activation; no desktop implementation is copied into Avatar.
Its installed bundle now has its own native executable and ad-hoc signature.
The tray icon/control center and hidden/minimized window recovery were verified
on this Mac, with local Gemma ready. Agent's 28 focused checks and Avatar's site
check passed. This does not qualify a fresh remote installation or a notarized
release; the pins refer to local development commits.

# Shared Agent import completion — December 1, 2026

The supported Agent dependency now pins `ca2ea51`. Pill-Bot remains bundled;
Agent's body launcher now composes the standard shell, chat and Activity UI
through its existing worker contracts. New chat switches that worker to a fresh
session. Standalone model discovery/downloads, scoped terminal approval and
host-owned integration/identity services were repaired in Agent, with no runtime
or renderer copied into Avatar. Animation remains pinned to `02a4e95`.

Agent validation: 975 Python tests, 56 UI unit tests and 27 distinct browser
scenarios passed; the native app restarted ready on local Gemma with its settings
fingerprint unchanged and its menu initialized. Optional backend parity gaps and
physical/deployment qualification remain recorded in Agent's
`docs/jaeger_ai_parity_review_20261201.md`. This pin does not claim a clean remote
installation of these local commits.

# Pill-Bot pack — December 1, 2026

`avatars/pill_bot` is a separate avatar/v1 pack imported from the published
JaegerAI Nexus baseline 822a3437d4bb. It owns its capsule geometry/style JSON,
four appearances (Obsidian, Pearl, Ceramic, face-only Screen), clock/appearance
actions, card and hashed original source/license snapshots. The library now has
58 packs / 117 looks. Square Jaeger remains the default and Mochi stays separate.

Rendering is owned by JaegerAnimation 0.7.0 through the existing body/stream
contract. The supported Packs space and Jaeger Agent can play it; the retired
Studio does not receive another renderer copy and labels these looks accordingly.
The source capsule is shaded vector Canvas with simulated depth, not a 3D mesh.
Agent's official bundled copy was synchronized explicitly. Requirements now pin
Agent `435741b` and Animation `02a4e95` from this change. Pack validation,
144 Avatar tests, four live renderer variants and the Agent chat switching flow
passed. No clean installation or physical LED device was qualified in this pass.

# Agent desktop dependency update — December 1, 2026

`requirements-agent.txt` pins Agent dev `87ddfc7`: the shared launcher includes
the clean popup chat, saved conversations/history, inline model/voice/tool
controls and modular macOS icons/control center. Its `desktop` extra supplies
pywebview and psutil, including the dependency needed for system readings.
Animation is pinned to `18bdd1a`, which fixes asset connection resets during
renderer startup. This updates supported dependencies; Avatar has no copied
chat engine or new conversation implementation.

Agent verification: 806 Python tests, 21 UI tests and eight real-server browser
flows passed. Its native Mac popup was opened and visually inspected. Avatar's
site check passed; these dependency pins do not claim a fresh full Avatar install
or change the pack workshop/Studio consolidation status below.

# The Packs space — December 2, 2026

**Implemented and run today**

- `./run.sh --packs` (`python -m jaeger_avatar.workshop`, in `.agent-venv`)
  opens the Packs space in the NexusUI shell: a pack list, and for the chosen
  pack the sub-tabs How it works, Preview, Assets, Edit, Checks and files;
  and a Compare page for up to four looks under one set of controls.
- It has no animation code of its own. A look in the preview window or on
  Compare is a body opened by the animation module through Jaeger Agent's
  virtual players, shown as that module's stream viewer and commanded with
  `avatar-control/v1`. A test fails if a renderer, a canvas drawing call or a
  YAML parser appears in it.
- Driven in a headless browser against all 57 packs (113 looks): Vita's VRM
  look previewed, set to joy and its mouth opened with no agent running;
  JP01 and Momo kept for Compare and set to joy together; one file of the
  emotes pack played alone in the preview window. Its window was not opened.
- Editing: `avatar.yaml` is replaced only by a version the animation
  module's pack reader accepts; the file as it was is kept under
  `.jaeger-avatar/backup/`.
- `scripts/push_packs.py` compares this repository's packs with Jaeger
  Agent's official folder (`jaeger_agent/ui/avatars`) and copies the ones
  named with `--write`. Run today without `--write` only: 57 packs here, one
  (`jaeger`) there, nothing copied.

**Not done**

- The older Studio (`./run.sh --studio`, `app/`) is still in the repository
  with its own renderers, rig driver, conversation and agent host. It is not
  used by the app or the Packs space. It was not removed today because other
  uncommitted work was in progress in `app/web/` at the time.
- Studio tools with no counterpart in the Packs space yet: voice comparison,
  the data-flow view, recording, the transparent and green output window, the
  performance review pages, and the per-look exhibit sheets.
- The Packs space is its own window. Jaeger Agent's screen has no way yet for
  a project to add a page, so it is not a tab beside the app's Home.
- Nothing has been sent to Jaeger Agent's packs folder from here.

---

# Jaeger square adaptation and Mochi clip pairs — December 1, 2026

All live Jaeger faces now share this style, including the earlier `jaeger_rig`
face. The pack defaults to Jaeger 2D; its archived portrait stays selectable.
Eight named expression presets include hearts, stars, evil, happiness, sadness,
anger, surprise and sleepiness. Six face-colour modes include the accent tint,
emotion tint, a continuous pastel cycle, mint, amber and pink. Shapes, palette
and timings live in the pack rig. Speech keeps its own mouth control while
expression eyes and colours continue; Stop resets the temporary effects.
Neutral ink in the imported performances follows the same colour style, while
their authored coloured details remain intact. `/jaeger-heads.html` exposes
these controls across 2D, 3D and screen output using the Studio theme.

Mochi keeps all ten original videos and their rectangle-layout vector rebuilds.
`assets/vector/pairs.json` explicitly pairs each original clip with its named
vector and records hashes. The vectors are cleaned-up recreations at matching
pose timing, not pixel-identical raster copies.

Jaeger v0.6 owns a separate square adaptation of all ten performances: large eye
shapes above the lowered mouth, grouped tongue/bubble/kiss details, and centred
Pong/speedometer transformations. Pack-owned source and compiled drawing data
live in `avatars/jaeger/assets/vector`. The three existing mascot views share
this asset and expose its actions; the live rig now uses matching larger eyes
and vertical spacing. Stop resets a performance, and speech interrupts it to
return control to the live phoneme rig. The comparison page synchronizes the
original video, Mochi vectors and Jaeger's adapted head to the same clip/time.

Verified: 142 application/pack tests and 57 Node checks passed; the engine's
three-view expression/colour/speech test passed. Comparison and head-demo
controls were exercised at 390, 800 and 1500 px widths. Mochi's compiled vector
asset retains SHA256 `5d14db8f42f6ac3fb54cb35791068a2afc21ad83f1ac85b454521e1eaabfb111`.
Review images are in `dev/evidence/2026-12-01-jaeger/`. Native Jaeger Agent was
restarted on Agent 1.5 / Animation 0.6; its face rendered and its runtime offered
all 29 actions. The exported default visual bundle's asset hashes verified.
Fresh-install pins select Agent `a40e62a` and Animation `7014027`; a fresh
environment installation was not repeated.

# Mochi video recreation belongs to Mochi — December 1, 2026

Mochi remains a separate avatar pack. Its v0.4 adds **Mochi Classic Vector**
(`classic_vector`) alongside unchanged Classic and Enhanced video appearances.
All ten existing procedural recreations now have canonical authoring source in
`avatars/mochi/assets/vector/source/`; a reproducible builder compiles their
geometry and pose timing into a 1.8 MB data-only vector asset. The generic
Animation renderer interprets bounded drawing commands, without executing pack
scripts or sampling video. Named actions play once, can be replaced/restarted,
and return to rest on Stop. Output uses the common frame stream at the chosen
resolution. The comparison page shows original, authored 3D and pack output.
Original 24 fps performance timing is preserved; these clips are not live
phoneme animation. The default video appearance and Jaeger's identity stay as
before. Physical panel deployment is not included in this check.

Verified: all ten compiled performances match the authored math at native size
and 1440×936 (maximum mean channel error below 0.001/255 in sampled frames);
play, seek, solo mode and mobile/desktop layouts exercised. 123 pack/application
tests and 56 Node tests passed. Animation’s actual frame-stream action and Stop
test passed. Original source-hash validation passed. Fresh dependency pins now
select Agent `1e2b7d5`, Kokoro `29e3008` and Animation `26d2376`.

# Jaeger speech rig and pack ownership — December 1, 2026

Jaeger's canonical pack v0.5 now owns `rigs/mascot.json`: silhouette paths,
palette, eye geometry and mouth pose mappings. All three mascot representations
reference that asset. The Animation module interprets and renders it; Agent's
export includes the same asset. Existing unrelated built-in rigs remain as
before; moving those historical rig definitions into packs is still pending.

The shared rig now responds quickly to timed vowels while smoothing continuous
shapes; m/b/p closure and f/v tuck land without the emotion spring delay.
Jaeger uses one continuous mouth/eye topology for 2D, 3D and screen output,
with the face texture sized to the display up to 2K. The pack authors four-cubic
vector contours for open oval eyes, happy arcs, sadness, anger, surprise,
sleepiness, heart eyes/love and an evil smirk. Those contours interpolate
through blinks, emotion transitions and speech; they are not fixed sprites.
The accent also tints the face and its subtle glow. The Studio voice-track
consumer understands Kokoro's new vowel marks and ignores unknown mark kinds.
The embedded controller accepts the same atomic, expiring mouth controls as
the Animation engine. Sprite, bitmap and procedural artwork remains pack data.

# Jaeger Avatar runs on Jaeger Agent — December 1, 2026

**Implemented and run today**

- `./run.sh` starts Jaeger Agent's launcher and shared screen
  (`jaeger_agent.body.launcher --project <this repository> --state-dir .jaeger-avatar`),
  as Mochi does. The avatar is any look in `avatars/` (`avatar.toml`:
  `[config.player] avatar`, default `vita/nori_demo`; `--avatar` overrides).
  Run once with the real agent (gemma-4-E4B, Kokoro, Whisper), sound off,
  microphone off, no window, one typed line: Vita answered in character.
- `./run.sh --studio` starts the Studio as before. Run once on a spare port
  with scripted replies: the page answered and listed 57 packs and 112 looks.
- `.agent-venv` here now has Jaeger Agent and the animation module from their
  `dev` worktrees, and Playwright 1.62.0 for the hidden browser that draws
  live looks. `requirements-agent.txt` now pins Jaeger Agent `1e2b7d5`, Kokoro `29e3008` and
  Animation `26d2376`; a full fresh environment install was not tried.

**Not done**

- The Studio (the pack workshop) still has its own conversation, agent host,
  rig driver (`app/web/app.js`) and copies of the renderers. They duplicate
  what Jaeger Agent and the animation module now provide. Removing them and
  leaving only the pack tools (library, pack assets, compare, data flow, demo
  packs, style lab, validation and export) is the next step.
- The pack tools are not pages of the shared screen yet: they are reached by
  starting the Studio.
- The app's window was not opened in this check, and no fresh checkout was installed.
- `scripts/check_engine_copy.py` reports `kin/renderer.js` as differing: the
  engine's draws with WebGPU, this copy with WebGL.

---

# Jaeger mascot variants — December 1, 2026

Jaeger's canonical pack now includes **Jaeger 2D**, **Jaeger 3D**, and
**Jaeger Screen** (`mascot_2d`, `mascot_3d`, `mascot_led`). These reconstruct the
preserved Mochi head references as the rebranded Jaeger character. The original
source images and prior representations remain unchanged. One face painter
handles blink, gaze, expression and jaw motion across vector, geometric 3D and
face-only views. Accent color changes only the crest and side panels; screen
features remain white on black. Studio offers a color picker for these views;
`/jaeger-heads.html` compares them with the shared Studio theme. The renderer
lives in JaegerAnimation (`render-jaeger-head.js`) with the required app copy.
Jaeger Agent vendors these three visual definitions as its default avatar;
selecting them does not change the agent identity or permissions. Native-size
screen streams are software outputs; physical panel mapping remains the robot
hardware module's responsibility.

# Current status — November 30, 2026

- **Mochi is un-archived** (Jonathan, November 30): it is the hardware-robot
  template and where packs are tested on real hardware. The November 26
  "archived" line below is superseded. This app stays where packs are made and
  remains a standalone app that runs them; no other app depends on it running.
- **Pack loader in the engine.** `jaeger_avatar/packs.py` now also lives in
  `jaeger-module-animation` (`jaeger_animation/avatar/packs.py`, dev worktree,
  uncommitted), with `looks()` and `open_look()`: the engine reads a pack folder
  directly and its clip players draw all 48 `character/v1` looks from it (tested
  against this repo's `avatars/`). Two copies of `packs.py` exist until this
  app can import the module; a fix in one is made in the other.
- **Mochi ships the packs**: `Mochi/avatars/` is a copy of `avatars/` made by
  `Mochi/dev/tools/sync_avatars.py`, locked by hash. Edit packs here, then sync.
- **Renderers in the engine.** 34 renderer files from `app/web/` (the six
  `render-*.js`, `rig.js`, `kin/`, three.js and the rest) are copied byte for
  byte into `jaeger_animation/avatar/web/`, which is their home now.
  `python3 scripts/check_engine_copy.py` fails when a copy here differs; a
  renderer change is made in the engine and copied back.
- **Any look, one stream, from the engine.** `open_body(pack=<folder>,
  representation=, width=, height=, fps=)` draws a look into one channel: clip
  looks by the adapters, live looks by a new host page (`avatar/web/host/`,
  eight small modules) in a hidden Chromium on the GPU. Seen today on an M1
  Max: Vita (VRM and KIN), Maya, JP01, TARS and Mochi's LED face at 256 x 256,
  Vita at 64 x 64, and a viewer page showing 128 x 128 at 29 fps. The state
  the page follows is the engine controller's (`avatar-state/v1`): emotion,
  reaction, act, gaze, and the mouth as one opening.
- **Mochi wears any pack, and has virtual players** (its new-shell app):
  `./run.sh --avatar vita/nori_demo` gave Vita, from her pack, the real agent
  (gemma-4-E4B, Kokoro, Whisper): one typed line answered in character, the
  mouth moving and the feeling set by the agent. Its Outputs page opens up to
  four looks on streams of their own, with pop-out windows.
- **Later the same day:** the engine also streams any asset file (`AssetBody`), her voice
  (`avatar/audio.py`, `GET /audio`), and the two screen looks worn by a screen body, so all 109
  looks open as bodies. Mochi's old Qt app and its `characters/` folder were removed (every
  file of it is in these packs' `sources/`), and Mochi's panel conversion moved to the new
  `jaeger-module-hardware`. JP01's face packs still load the JP01 pack's model, so those packs
  are not self-contained; that is a pack fix to make here.
- **Not built:** this app's page still uses its own driver in `app.js`, not
  the engine's host. The mouth has no vowel shapes through the engine. The 2
  screen looks are not played alone. No audio stream. WebGL, not WebGPU.
  Design: `Mochi/dev/docs/20261130_hardware_template_design.md`.

---

# Status as of November 26, 2026

Release 0.2.0, on master. Verified today, in the running app unless noted:

- **The Studio shell**: a left navigation bar whose entries replace the workspace
  one page at a time — Studio, Outputs, Inputs, Agent controls, How this is
  animated, Pack assets, Agent config, Perform, Studio tools — with Multimodal,
  Demo packs and Compare voices opening framed inside the same shell. The right
  panel is live agent telemetry only (every loop event: heard words, thinking,
  tool calls, feelings, latency marks); configuration moved to the left-nav pages.
- **Multimodal page** (`app/web/multimodal.html`): camera preview, microphone
  waveform and level, `/health` repolled, and the `/agent/events` stream live.
- **Voices**: Chatterbox Turbo's built-in voice is the app default
  (`chatterbox:default`, no sample; `app/voice_engine.py`), Kokoro's fifteen
  named voices beside it. Settings → Engine picks the conversation worker:
  the JaegerAgent voice loop (Kokoro, `jaeger_agent.body.loop`) — the one in
  use — or Omni V2 (Chatterbox, `jaeger_omni_v2.avatar_loop`), exercised once
  through the app and then put on hold pending better integration.
- **Releases, November 26**: jaeger-module-agent master `cb7082b` (707 tests),
  jaeger-module-omni master `062aba12`, Mochi main `3854ab6` (230 tests) —
  archived: this app is the end-to-end avatar test bed with virtual hardware;
  JP01 is the real integration. Every Mochi character verified file-for-file
  under each pack's `sources/mochi/`; format docs preserved at
  `dev/docs/packs/mochi-format/`. Merged working branches were deleted
  (kept: agent `dev` worktree, which `.agent-venv` installs from;
  unmerged `sync/vendor-parity`; `gh-pages` everywhere).
- **Virtual hardware** (`virtual-hardware/`): Mochi's virtual LED display,
  re-homed onto the real stream contract. `display.py` opens any device output
  as its own window (rings drawn as the physical circle of LEDs), stdlib
  tkinter only; `--probe` is the runnable check. Verified end to end today:
  JP01 face 64 x 64 and ring 24 x 1 frames read from `/hardware/stream/`.
  `main.py` at the root launches the app the way Mochi's did (it is `./run.sh`).
- **November 27**: the packs live in **`avatars/`** (renamed from `avatar-packs/`,
  every reference updated). All 57 packs, 64 profiles and 109 representations
  validate; this folder is the import source for JP01 and any other device.
- A fresh install has not been tried since these changes.

---

# Status as of November 8, 2026

## Implemented

- A runnable local application at `./run.sh` / http://127.0.0.1:8790/, using
  Nori's app, rig, camera and presentation as the foundation.
- 56 avatar packs, 62 profiles and 104 representations (JP01 added Nov 9, with face packs JP01 Matrix / T-Face / Ring Eyes / Neon (mood-driven emotes) painted by `app/web/kin/jp01.js`, which also holds the firmware wake-up and the 24-LED side rings: Jenkins Robotics' pan-tilt display head, `kin-momo` preset `jp01` in `app/web/kin/renderer.js`, loading the real Onshape assembly (`avatars/jp01/model/jp01.glb`: hardware removed, decimated to 300k triangles, head posed forward; pan at the neck bearing, tilt at the NeoPixel hub; a Face menu switches faces live, including Mochi eyes + mouth lip synced with Vita's vowels) with a procedural fallback, and Momo's eyes laid out for its square screen. Truth added Nov 8: fan persona on its own 3D body, `nori-3d` preset `truth` in `app/web/render-truth.js`; personal fan study, rights not cleared). The prior 39-pack library
  is preserved; the demo import adds 13 live representations across 12 identities,
  including both Vita looks, Momo, all ten Nori characters and archived Aster.
- Every pack has a live rig. The other 38 packs got a built-in rig restyled with
  `render.look`, alongside their existing representations (Mochi's LED faces are
  kept). Sixteen former neutral stand-ins now have distinct procedural vector fan
  studies. Truth retains its separately authored white stand-in. Only Vita and
  Aster have model files; these vector studies are not new 3D meshes.
- The 12 demo packs have traits, lore, author, license and a card rendered from
  the live rig. The five design studies have draft personas, marked as drafts.
  Mochi visual packs and design studies still lack traits and lore.
- Pack-backed character selection and a library of live rigs, portraits, videos
  and clearly marked unsupported source representations. A portrait is not
  described as an animated rig. Native rig presets are allowlisted.
- Independent persona/appearance selection, per-pack browser conversation, and
  a real JaegerAgent host through its public API in a separate local process.
  Tools and skills are disabled; memory is in-process until server exit.
- Original Nori lip sync plus optional KIN vowels/Nori spring smoothing. The
  same-audio comparison and recordings do not imply phoneme/word alignment.
- Nori's original narrated reel with an optional prepared Singer A finale.
  Fresh SoulX songs delegate to JaegerLyra; no singer implementation is copied.
- Kokoro MLX/ONNX speech, Whisper hearing, manual acting, model loading, optional
  webcam/mic puppeteering, recording and transparent/green output inherited from Nori.
- Original source hashes, license records, tagged source baselines and reversible
  archival of the former demo working trees after independent launch verification.

## Reference-driven tracking hardening — November 8, 2026

A primary-source comparison of Open-LLM-VTuber, OpenSeeFace, three-vrm,
KalidoKit, VTube Studio's API and XR Animator is recorded in
[Architecture](../vision/OPEN_SOURCE_REFERENCES.md).
No renderer/agent replacement or new dependency was introduced. Webcam startup
failure, runtime worker failure and camera disconnect now release capture;
late results/bitmaps cannot revive a stopped session and non-finite tracking
values are rejected. Five synthetic lifecycle/mapping tests pass alongside the
existing rig and three lip-sync tests. Physical webcam and permission-dialog
acceptance remains unverified; these tests do not measure tracking accuracy.

## Control link and hardware streams — November 10, 2026

- `avatar-control/v1` gains `act` and `speak` (an uploaded clip, its duration,
  lip closures and text) and reports `stop_seq`.
- Packs may declare `presentation.controls`; an agent is offered exactly those.
  JP01 and Truth declare theirs.
- The demo server exposes a loopback, token-protected control link (`/control`).
  The page attaches with the body's controls, follows every command and logs it
  under Inputs. `scripts/avatar_control.py` is an example client. The link is optional: the
  app's own agent, TTS and STT already drive the pack.
- Under the stage, Outputs shows each simulated hardware stream at native size
  (JP01 face 64 × 64 and both rings, Mochi 256 × 256) at 60 fps, inline or in its
  own window. JP01's waveform, Matrix and T-face are streamed as looks made for
  the 64 × 64 panel; any other face is still a stand-in (the twin scaled down).
  The same streams can be read outside the browser (see "JP01: a face made for
  its panel").
- A Settings window (top bar) has a page each for the app's own agent, voice and
  hearing. Agent: the model file, creativity and longest reply, applied from the
  next reply without losing the conversation. Voice: the voice picker and a
  speaking-speed control, kept in this browser. Hearing: the Whisper model and
  language. Agent and hearing settings are saved in `app/.cache/settings.json`.
  Hearing runs on the GPU where there is one: whisper.cpp on Metal on Apple
  Silicon, behind a voice filter (77 ms for a short sentence on an M1 Max; the
  CPU engine it replaced took about 250 ms). Elsewhere it is faster-whisper on
  CUDA, or on the CPU; that branch has not been run. Settings, the node view and
  the "Who is driving" card show the engine, model and device in use.
  The Agent page also lists every JaegerAgent setting (its `AgentConfig` and
  `MultimodalConfig`, reported by the agent itself) with the value this app uses
  and why. The model is loaded in-process (llama.cpp on the GPU, no model
  server). Since November 11 the app runs JaegerAgent's voice loop by default
  (next section); the hearing and first-word numbers in this section are the
  older in-app path's. JaegerAgent's duplex modes and Omni are not used.
- First-word delay: the model runs inside the agent (llama.cpp on the GPU, no model
  server), streams as it writes, and has hidden thinking off unless "Skip hidden
  thinking" is cleared. The page sends its character ahead (`/warm`) so the model
  has read the instructions before the first message. Measured through `/chat` on
  an M1 Max with E4B, November 10: 0.13–0.19 s to the first words on every turn,
  the first included (0.40 s over HTTP to LM Studio; 0.9–1.3 s on a first turn
  before `/warm`). A whole spoken reply of about 450 characters takes 2.5–3.0 s.
- A Data flow window (top bar, opens beside the app) shows every stage live, with
  real timings and contents: mic phrases, Whisper requests and transcripts, the
  agent's streamed text and first-text delay, the commands its tags become, each
  TTS clip (time to make, length, lip marks), playback, and every animation
  trigger. A timeline shows the last 20 seconds; every animation channel is drawn
  live with its rest value. It runs over a BroadcastChannel in this browser, and
  the app sends nothing while the window is closed.
- **Standard humanoid; Truth rebuilt on it.** `app/web/humanoid.js` is a blank
  adult humanoid for 3D bodies: VRM humanoid bone names, about 7.5 heads tall in
  metres, with pelvis, waist, ribcage, neck, shoulders, arms, hands with four
  fingers and a thumb, legs and feet. It is posed by joint keyframes settled by
  springs; bones keep their rest length and joints rest on the floor instead of
  sinking through it. Truth (`render-truth.js`, `truth-pose.js`) is now that
  humanoid in white clay with its grin, replacing the earlier blended blob on a
  three-head skeleton. Kneel, sit, stand, clap, lean and sway were re-authored.
  The 3D renderer takes per-body march, shadow and scale settings; other bodies
  are unchanged. Every Mochi and Vita control and a live agent turn with each
  were checked: all respond, first sound about 1 to 1.5 s after a question once
  warm (the first turn after a server start takes about 10 s).

## Agent voice loop — November 11, 2026

- **The app talks through JaegerAgent's voice loop by default.** One worker
  process (`app/agent_loop.py`) holds the agent with its tools, the Jaeger
  Whisper module for hearing and the Jaeger Kokoro module for the voice. The app
  holds no model, voice or hearing code on this path: the page sends typed text
  and microphone sound in (`/agent/text`, `/agent/audio`) and plays the voice
  sound that comes back (`/agent/events`), moving the mouth itself.
  `/settings` and `/health` report what runs: `jaeger_kokoro_tts 0.13.0` on MLX,
  `jaeger_whisper_stt 0.14.0` on Metal with `large-v3-turbo`, `jaeger-agent` on
  llama.cpp, tools on, context 32768, the short tool list (21 tools).
- **The agent moves the body with a tool, not the app.** The worker registers one
  `avatar` tool (`jaeger_avatar/embedded/agent_tools.py`) that sends
  `avatar-control/v1` commands over the same control link an outside client uses.
  The page no longer turns inline tags into moves on this path.
- **The older in-app path is kept**: `JAEGER_AVATAR_LOOP=0`. Only it has clone
  voices, a voice per character, Piper, singing and inline-tag acting.
- **Measured old against new** on one M1 Max (32 GB, swap nearly full throughout),
  Vita, gemma-4-E4B-it-Q4_K_M, seven typed lines per pass in a muted browser:
  - First sound after a question: old path 0.37–1.98 s (median 1.10 s over two
    early passes, 0.46 s and 0.48 s in two later ones); voice loop 1.1–3.7 s,
    median about 1.7 s in six passes and 2.1 s in the last one (swap 34.9 of
    35.8 GB used). **The voice loop is slower to first sound. The gap is open.**
  - Where the voice loop's wait goes (its own timing notes): first token
    0.16–0.42 s (up to 1.06 s in the last pass), first words handed to the voice
    0.56–1.13 s (the avatar call, about 0.4 s, is written before the words),
    first sound made 1.07–2.27 s. The voice takes 0.5–1.1 s to make that first
    clip; warm, the same clip takes about 0.1 s.
  - Why the first clip is slow: the machine is out of memory (swap full, LM
    Studio and Ollama loaded too), so macOS packs away the voice's idle memory
    within seconds and the first clip after a pause pays to bring it back: about
    110 ms warm, 220–690 ms after 6 s idle, about 620 ms after 20 s. Both paths
    pay it. Tested, no help: pinning the memory (`mx.set_wired_limit`), a larger
    MLX cache, small keep-alive work, and waking the voice as the turn starts
    (first token went from 276 ms to 552 ms, first sound stayed at 1.7 s).
  - Why the old path still starts sooner: its inline-tag persona makes replies
    open with a tiny exclamation or sound ("[joy] Oh!", "[giggle]"), every
    sentence is its own clip, and clips of 12 characters or fewer are kept once
    made (`voice_engine.py`, `short`), so the opening plays from memory while
    the voice wakes. When its reply opens with a longer clause it takes
    1.0–2.0 s, the same as the voice loop.
  - Tried on the voice loop, seven lines twice each: words before the avatar
    call is about 0.4 s sooner, but the body moved on 4–6 of 7 turns (7 of 7
    with the call first) and one turn ran a web search — not kept. Asking for a
    one-word opening reaction: the model wrote "Oh, hi there!", not "Oh!", and
    first sound did not change (means 1.0–1.9 s against 1.2–1.4 s) — not kept.
    An opening one-word "Oh!" or "Hmm?" now goes out as its own clip (the
    agent's `StreamedSpeech`); this model seldom writes one.
  - Built in the agent module, not yet judged by ear: a one-word opening clause
    ("Oh,") is its own clip (`StreamedSpeech`), and the agent's voice node keeps
    clips of 12 characters or fewer once made (128 at most, emptied when the
    voice changes), as the old path does. Measured over 28 turns (the seven
    lines four times, one conversation): **median first sound did not move**,
    about 1.7 s in the first two rounds and 1.8 s in the last two. The model
    wrote a different short opener almost every turn ("Hello!", "Oh wow,",
    "Honestly,", "Oh,", "Hi again!", "Ooh,", "Okay,"), so a kept clip was
    reused on 0 of the first 14 turns and 4 of the next 14 ("Ooh,", "Okay,"
    twice, "Here you go!"). On those four, sound began with the first words
    (0–15 ms after them): first sound 0.81, 0.93 and 1.01 s, and 2.13 s on a
    turn whose words came late. A short clip made for the first time costs as
    much as any first clip (0.56–0.74 s after the words). Old path, same pass:
    0.44–0.51 s on four lines, 1.31 s and 1.45 s on two, no sound on
    "Take a bow." (it replied "[bow] [bow]").
  - Found in that pass: on 2 of 28 turns (both stories in the first two rounds)
    the reply ended with a made-up tool note
    (`tool {"ok": true, "did": ["emotion excited"]}`) written after the avatar
    call, which the voice would read aloud; and "What time is it right now?"
    got a made-up answer in the last two rounds ("11:30 AM on Tuesday,
    October 24th, 2024"). Cause, found 2026-11-11: tool results reached
    gemma-4 as a `tool` turn of raw JSON that its template does not have, so
    the model ignored the result or copied the note. Fixed in the agent module
    (`adapters/local_llama.py`): results now go back as `tool_responses` on
    the model's own turn. Checked, the seven lines twice in one conversation:
    the time was made up on 2 of 2 turns before and right on 2 of 2 after, in
    two separate runs. The tool note did not come back in any 14-turn run,
    before or after, so it is not proven fixed — only its source is gone.
  - What that fix cost and gave, same 14 turns in the app: gemma-4 now writes
    the avatar call alone and waits for its result, one more model call. First
    words came 0.2–0.3 s later (median 1.23 s and 1.12 s against 0.89–1.02 s
    in the four earlier rounds); first sound was 2.31 s in the first round and
    1.53 s in the second against 1.70–1.82 s, inside this machine's
    run-to-run spread (the voice's first clip took 0.6–0.9 s after the words);
    the finished reply was the same (1.75–1.85 s against 1.70–1.78 s). The
    feeling now lands with the call, 0.64–0.96 s into the turn, instead of
    with the finished reply (1.4–5.4 s). A feeling was set on 4 and 5 of 7
    turns (4 to 7 of 7 before).
  - **Voice and lips on the voice loop, November 11.** The character's chosen
    Kokoro voice now reaches the loop (the page sends it with who it is; the
    loop's voice node changes voice without loading again), and each clip
    comes with the voice module's lip marks, so m/b/p close the lips and f/v
    tuck the lip on this path too. Checked on the running app: a spoken turn
    sent 10 marks with its sentence clip in Heart and in George; the same
    line through the module and through the app's own code gave the same
    marks within 3 ms in Heart, Bella and Emma, and the module keeps the
    opening "m" of "My…" that the app's own code loses when it trims the
    start. A voice the module does not have (a clone) is not sent; the loop
    keeps its voice. Not done: speed per character or feeling.
  - **`/compare.html` — two avatars, one voice path each.** The same character
    twice; each side speaks the typed line through the voice picked for it
    (the voice module inside the loop, in any of the 15 Kokoro voices, through
    the new `/voice/module`; or the app's own voices through `/say`), one
    after the other. Under each: time to the clip, length, level, dead air and
    lip marks, measured on that clip. What it showed for "My puppy found five
    big blue marbles, wow!" in Heart: the module's clip starts with 0.32 s of
    dead air and ends with 0.49 s (the app's own code trims to 0.01 s and
    0.06 s), and is quieter (loudness 0.044 against 0.110); the page evens
    the level when it plays, as the app does, unless "Play as made" is
    ticked. The dead air is 0.28–0.43 s of wait before every clip on the
    loop that the app's own path does not have. Not fixed.
  - Clone voices, checked November 11: they work, in the app's own code only
    (`app/voice_engine.py`, Chatterbox Turbo on MLX). A clone made from a
    6.7 s clip of a built-in voice spoke one line (a 2.97 s clip, 8.9 s to
    make with the model loading, no lip marks) and was deleted. Nobody
    listened to it. The agent cannot use a clone: it is not a module.
  - **Dead air trimmed in the voice module, November 12.** Every clip now
    keeps 12 ms before the voice and 90 ms after (the values this app's own
    voice code uses), with the lip marks moved to match. The same line through
    the module and through the app's own code, in Heart, Bella and Emma: the
    same length (2.54–2.61 s), the same lead (9–12 ms against 8–11 ms) and the
    same lip marks. Before, each module clip began with 0.28–0.43 s of silence
    and ended with 0.49 s. Level is still the module's own (loudness
    0.05–0.07 against 0.11); the page evens it when it plays. Nobody has
    listened to it yet.
  - **Is the module slower than the app's own voice? No.** Same machine, same
    process layout as the app runs: a short clause takes 354 ms (median) in
    the module and 337 ms in the app's own code when nothing else runs, and
    0.33–0.45 s a clip against 0.3–0.6 s while the model is writing. The first
    clip after a pause is slow in both (0.55–1.24 s in the agent's process,
    0.33–1.13 s in the server's), as measured before: the machine is out of
    memory (swap 37.6 of 38.9 GB) and the voice's idle memory is packed away.
  - **Where the loop's wait goes**, seven lines twice on each path with both
    servers loaded (so every number is higher than usual): first words about
    0.77 s into the turn on the old path, 1.08–1.32 s on the loop (the model
    writes its avatar call first, then makes a second model call); first
    sound 1.64–1.77 s on the old path, 2.03–3.04 s on the loop. The gap is
    open. Not tried: the same pass with the other model apps closed.
  - **The extra model call was measured, not cut, November 12.** With the
    model alone a turn with an avatar call reaches its first spoken word at
    0.53 s (median): 0.12 s to the first token, 0.25 s to write the call,
    0.12 s for the second call, the rest small. The second call's 0.12 s is
    the model library's floor for reading even a few new tokens, and the only
    way round it is the off-template shape that made the model invent
    answers. One short word before the call was tried: the model still called
    first. Neither was adopted.
  - **Found on the way and fixed in the agent: made-up tags held the voice
    back.** When the model wrote `<emotion:joy> <action:wave>` instead of
    calling the avatar tool, the voice stayed muted until the reply was
    finished and then read the tags aloud. They are now dropped and the voice
    keeps going. Worker alone, 14 turns of such a conversation: first audio
    1.35–2.6 s before, 0.41–1.08 s after (median 0.82 s, then 0.43 s). The
    body still does not move on such a turn.
  - In the app after that, seven lines twice, one server: first words 0.94 s
    and 0.81 s (median), first sound 2.01 s and 1.52 s. The same lines typed
    with no page open: first words 0.92 s and 1.07 s, first audio 1.52 s and
    1.35 s. The worker alone: first words 0.41–0.58 s, first audio
    0.41–1.08 s (that conversation made no avatar calls). So about 0.4–0.5 s
    of the wait is the avatar call before the words. The worker-alone figure
    is not a fair one: see the trace below.
  - **Traced November 12: the voice's first clip is not slower inside the
    app.** The earlier gap came from the two test drivers: the worker-alone
    driver typed the next line the moment a reply ended, so the voice was
    still warm; the app driver waited for the sound to finish. With the same
    character, the same lines and 8 s of quiet before each turn, the worker
    alone made its first clip in 827 ms (median) against 884 ms in the app
    with the page open, in the same busy half hour; the same clips cost the
    same both ways ("Here you go!" 810 ms in the app, 827 ms alone;
    "Honestly," 685 and 669 ms). The page is not it either: the loop's voice
    alone took 1151 and 418 ms a clip with no page, 1144 and 528 ms with the
    page drawing the avatar at 60 frames a second, 1056 and 690 ms with it
    drawing 2 (two rounds; the rounds differ because another agent's test run
    was loading the machine in the first).
  - What the first clip of a reply costs, the same 0.8 s line ("Here you
    go!") each time: 88 ms straight after another clip, 156–168 ms after 3 s
    of rest, 272 ms while the model is writing (voice and model alone in one
    bare process); 508 ms as the first clip of a turn in the worker on a quiet
    machine, 810–830 ms while the other job ran. All of it is in the voice's
    model step; turning words into sounds takes 1–13 ms. Later clips of the
    same reply take about 0.1 s per second of sound.
  - What makes it worse on this machine: when the voice has rested a few
    seconds and something else is busy, macOS packs the voice's working
    memory away. The same line after 6–8 s of quiet took 456–1176 ms with
    about 4,600 page faults in the worker while the other job ran, and
    148–247 ms with about 20 once it ended (swap about 28.5 of 29.7 GB used
    both times). Not proven: that a machine with free memory never pays it.
  - Tried in the traced worker, none kept (nothing was changed in the code):
    the model waiting while the voice makes a clip (first clip 528 ms against
    627 ms on alternate turns, the reply's text done 0.6 s later); waking the
    voice as the turn starts (first clip 390 ms against 592 ms, but the words
    came 0.2 s later, so first sound 1.37 s against 1.43 s); waking it 1.5 s
    before the words, as it could when someone starts to speak (346–435 ms on
    three turns, 704–782 ms on two others); keeping MLX's memory resident
    (571 ms against 542 ms over 28 turns); a new thread per reply is not it
    (121 ms against 112 ms).
  - A first sentence with no comma used to be one clip: its words reached
    the voice at 1.0–1.2 s (the model had to finish the sentence) and a
    3–9 s sentence took 0.8–1.0 s to make, so first sound came at 1.8–2.2 s
    on those turns (3 of 14, worker alone, quiet machine) against 0.8–1.5 s
    when the reply opened with a short clause.
    **Cut at a breath point since November 12** (in Jaeger Agent,
    `core/outputs.py`): once four words are out, the opening goes to the
    voice before the first "and", "but", "because", "when", "while" or
    "which"; the rest of the sentence follows as one clip. Old against new,
    worker alone, same seven lines, 8 s of quiet before each, the arms
    alternated (old, new, old, new), first sound on the three turns it
    touches: "I'm feeling super energetic | and ready…" 1750 and 1704 ms
    before, 1419 and 1533 ms after; "Did you know that octopuses are super
    smart | and can…" 2924 and 2616 before, 1323 and 1728 after; "Hearing
    from people like you | and getting…" 2383 and 1906 before, 1110 and
    1465 after. No silence between the two halves on any of them. The other
    four lines are not cut and moved either way by up to 0.2 s (the machine
    was busy: 418% of a core in use when the run began, 145% in the middle,
    339% at the end, and the agent's test suite ran during the first old
    run). Not judged by ear yet: the first half is voiced without the rest
    of its sentence, so its melody may differ. The list of joining words is
    short on purpose; "you | and I" can be cut wrongly.
  - The Data flow window (`/flow.html`) draws the path that runs. With the
    voice loop on (the default) the agent is one framework node with a
    hearing, a model, a tool-use and a voice section, each lit by its own
    events, and the app's own hearing is not drawn; with the loop off it
    draws the older path. What that map makes plain, still open: the intro
    line, the guided reel, songs and sound effects are voiced by this app's
    own voice code (`app/voice_engine.py`), not by the agent's voice module;
    only the avatar tool's calls are reported (the agent sends no event for
    its other tools); an avatar call from the model acts at once and holds
    ten seconds, so in a reply a move is not timed to a word (in a scene it
    is: next point).
  - **Scenes with moves on cue, since November 12.** A scene is a script of
    steps in order, split by `|` or a new line: `say` a line, `wait`
    seconds of quiet, and moves (`emotion`, `action`, `look`). A move
    happens as the next line or quiet starts; `hold` keeps the moves before
    it that many seconds while the scene waits; `on` a word puts the moves
    before it on that word of the line just said. Write it in the
    Perform tab's Scene box. The agent performs it (`engine.perform`,
    `jaeger_agent/core/scene.py`, in the Jaeger Agent repo): it reads the
    script (one it cannot read is refused with the step named, before a word
    is said), voices each line whole in its own voice with no model, and
    sends each line's moves with the clip as cues (seconds from the clip's
    start, and the avatar call to make then). Quiet goes out as silent
    sound, so the sound's clock is the only clock. The page plays the clips;
    when the playing clip's clock reaches a cue it tells the agent
    (`/agent/cue`), whose avatar tool makes the move through the control
    link, exactly as for a call from the model. The lines join the
    conversation. The Data flow window has a Scenes section on the agent
    card and lights the cue's path (Performance → Agent → Control link →
    Animation); each control event says how long after its moment the move
    landed.
    The page holds a scene's clips until every line is voiced, then plays
    them straight through: four lines (9.8 s of sound) started 0.9–1.1 s
    after Perform.
    Measured in headless Chrome on Vita, scenes with four cues, machine at
    136–398% of a core in use. With no lead a move landed 6 to 60 ms after
    its moment (33 ms in the middle, 20 moves; the page reads the control
    link every 50 ms). Sent 30 ms early (`CUE_LEAD` in `app.js`): 19 ms
    before to 31 ms after for the later cues, but the first cue of a scene
    up to 108 ms late, because the agent was still voicing the later lines
    when it was asked for the move (its answer took 14–95 ms then, 2–4 ms
    otherwise). With the clips held as well: 19 ms before to 39 ms after,
    all 31 moves on 8 freshly opened pages with no other page connected.
    One late move is not explained: once, before the hold, the first move
    of the first scene on a fresh page landed 940 ms late (and once 141 ms).
    Ruled out: the app's own voice preparing reel clips, a long task on the
    page, the page attaching to the control link twice. A run that recorded
    no moves at all was explained: four test browsers left open from a
    failed script were playing every scene too and sending its cues first.
    Since then a page that does not have the body (a newer page took the
    control link) sends no cues; with two pages open, each move was asked
    for once. Each control event in the Data flow window says how late its
    move was, so a recurrence shows.
    Checked with the engine alone: after a scene asked "So, what did you do
    today?", "Sorry, I missed that. Can you say your question again?" got
    "No problem at all! I was just asking what you did today." The same
    model answered "What was the last question you asked me?" with "I don't
    have a memory of asking you a question", although it was given the line
    (what the model is given was printed and checked). In the app, after a
    five-line scene performed twice, the first probe got "I think I got a
    little mixed up there. Could you maybe remind me what you were asking?"
    So the lines are in the conversation, and this small model uses them
    some of the time (1 of 3 probes).
    Open: a move on a word is timed by the share of the letters before it,
    not by the voice's word timings, and no scene has been judged by eye or
    ear. A full-body move runs to its end (a clap takes about 3.8 s). One
    asked for meanwhile used to be dropped without a word; since November
    13 it waits and follows (`rig.move`: one move waits, the latest asked
    for). Seen in a scene, "action clap | say I clap for you, | action bow
    | say and then I take a bow.": the clap began 0.65 s after Perform and
    the bow 4.45 s after, when the clap ended: no longer lost, but 2.7 s
    after its cue and after its line was over. So, the same day, a new move
    now eases the running one out over a quarter of a second (as Stop
    does) and then starts; asked again for the move she is already making,
    she carries on. The same scene, three runs: the bow began 284, 285 and
    301 ms after its cue was sent (the clap 34 to 68 ms after its own).
    Not judged by eye: how a clap cut short a second in looks. Cues are checked on
    each drawn frame: a page in a hidden tab draws none, so its cues wait,
    and are lost if the clip ends first. When the agent plays the sound
    itself (a robot's speaker) nothing makes the cues yet. A feeling still
    held from before a scene carries into it.
  - **She writes a scene herself when asked in words, since November 12.**
    The model has a `scene` tool (`jaeger_avatar/embedded/agent_tools.py`):
    it writes the script, the agent reads it (`engine.stage`), and the
    scene is performed once any words that came with the call are spoken.
    Three things made it work, all found by asking her and reading what
    she wrote. (1) The first script form (one beat a line, parts split by
    `|`) lost most of her scenes: she wrote everything on one line, so the
    form became steps in order, and the reader also takes "wait 0", line
    breaks written as `\n` and two moves in one step joined by a comma.
    (2) After the tool answered, the model was called again and narrated
    the scene before it played ("Wow, how was that?") or apologised for an
    empty reply; the agent loop now ends the turn on a tool registered as
    a performance (`side_effect="performance"`), and sends a refused script
    back to the model to fix. (3) One sentence in the body rule
    (`app/server.py`) says when to write a scene. Same nine asks, each arm
    on a fresh server and conversation: without the sentence she wrote a
    scene on 5 of the 6 asks that wanted one ("Look up for two seconds,
    then look at me and tell me a secret" was done with two avatar calls
    at once); with it, on 6 of 6, none narrated. On the 3 ordinary asks
    both arms began with one avatar call and wrote no scene. No script was
    refused. Her moves landed 17 ms before to 40 ms after their moments
    (13 moves). One model (gemma-4-E4B), one character (Vita); whether
    the scene she writes is the scene that was asked for was read from the
    scripts, not judged by eye or ear.
  - **A scene's moves are fitted to the body before it starts, since
    November 13.** The body is asked once what it offers (`offers` over the
    same pipe as the avatar tool), and the agent asks about each call a
    scene will make (`engine.perform(script, fit=)`, `engine.stage(script,
    fit=)`; the fitting is `fitted` in `jaeger_avatar/embedded/
    agent_tools.py`). Your own scene with a move the body lacks is refused
    before a word, with what the body does offer (seen in the app: "This
    body cannot do action moonwalk (it does: spin, dance, hop, …)"). A
    scene the model wrote plays without that move, and the tool's answer
    tells the model what was left out. Why not refuse hers too: the same
    ten asks, three ways, each on a fresh server and conversation. With no
    check, all 7 scenes played and 3 of them had a move refused at its
    moment ("emotion happy", "action gasp", "action wave"), which she was
    not told; one of those also left out the question it was asked for.
    Refusing the script: she rewrote 1 of the 3 (after saying "Whoopsie! I
    think I used an emotion I can't actually show right now"), and on the
    other 2 only apologised and performed nothing, so 5 of 7 played.
    Fitting: 7 of 7 played, nothing refused at its moment, and "Wave hello,
    wait one second, then ask me my name" asked the name, without the wave
    this body does not have. Not measured: whether being told stops her
    naming the same move again later in a conversation.
- Not run: a live microphone, echo with real speakers, other characters or
  models, non-Apple hardware.

## Fresh install — November 13, 2026

`./run.sh` on a fresh checkout now installs everything but the model file.
It makes the app's environment, then the agent's (`.agent-venv`, Python 3.12
or 3.11) from `requirements-agent.txt`, which pins JaegerOS, Jaeger Agent,
Jaeger Kokoro and Jaeger Whisper each to one commit. Before this the agent,
voice and hearing were read from three dev checkouts beside the app, and the
file pinned an agent commit with no streaming and no scenes.

Tried once, on this Mac, from the committed `dev` branch cloned into an empty
folder, with pip's cache off (machine busy, load 13 to 30):

- **First run, no model file:** both environments were built in 6 min 4 s
  (939 MB and 1.8 GB), llama.cpp compiled, and the app started. Header,
  terminal and `/health` said "no model file in ~/models".
- **Second run, model file present:** nothing was installed again. The agent
  was ready 73 s after `./run.sh`, which includes downloading the voice
  (340 MB). All four Jaeger packages were loaded from the new environment,
  none from a checkout.
- **Asked "How are you today?":** one avatar call (joy), three spoken clips.
- **Asked for a scene in words:** she wrote it, it played, and its two moves
  landed 8 and 25 ms after their moment. No errors on the page or in the
  agent's log.

What this run did not show:

- For that test the three module commits (agent `816a619`, Kokoro `ba4085e`,
  Whisper `a46e903`) were read from disk, as they were not pushed yet. They
  are pushed now (`dev` in all four repos, the same day). Checked after the
  push: the app cloned from GitHub with no login, and its four pinned Jaeger
  packages fetched from GitHub at their commits. The full six-minute install
  was not run a second time from GitHub.
- The model file was the one already on this Mac. The download address in the
  README answers (5.3 GB) but the file was not downloaded again.
- Whisper's model files were already on this Mac (pywhispercpp keeps them
  outside the app's folder), and nothing was spoken into a microphone.
- Same computer: its Python 3.11, its compiler, Apple Silicon. Not a second
  machine, not Linux, not Windows.

When only scripted replies answer, the app now gives the reason
(`why_scripted` in `app/server.py`): started with `--scripted`, the agent is
not installed, no model file, or the agent stopped. `tests/test_install.py`
runs `run.sh` against stand-in Pythons: fresh checkout, second run, 3.11 for
3.12, no usable Python, and an install that fails (removed, tried again).

## Talking to her, and cutting in — November 13, 2026

Recorded speech was played into the real page as its microphone (Chrome's
fake microphone, headless and muted), on this Mac while macOS was indexing
(load 5 to 20). **No real microphone, speaker or room was used**, so her own
voice never came back into the mic in any run.

What it showed before any change:

- A spoken question was heard right and answered.
- **Talking over her did nothing.** The worker took microphone sound in order,
  behind the reply being written, and the page stopped sending sound once the
  person stopped while she talked, so the agent never saw the phrase end. In
  one run "What is two plus two?", said over a story, was answered after the
  whole story, about 50 s later.

What changed:

- **The agent hears while it answers** (`half_duplex=False`, in Jaeger Agent):
  sound goes straight in, a heard turn runs on its own thread, a phrase said
  over a reply cuts that reply, and every turn says when it is over. The app's
  worker no longer queues sound or guesses when a turn ended.
- **The page tells the agent when the sound stops** (`/agent/audio?end=1`,
  `end_phrase()`), because while she talks it sends nothing after the person
  stops.
- **She holds her line.** Her voice drops when someone starts over her, and
  after 250 ms more (`?hold=`) her sound's clock stops: voice, mouth and a
  scene's moves wait. The microphone has its own clock now. The words decide
  what follows.
- **A cut reply no longer costs the next one ten seconds.** Jaeger Agent reset
  the model after every interruption, so the next reply read the whole prompt
  again. It now keeps what the model has read when the reply stopped cleanly.

Measured after:

| | Result |
| --- | --- |
| She holds, after the other voice starts | 0.4 to 0.5 s (5 runs) |
| Her answer, after the person's last word: spoken turn, nobody talking over | 1.8 to 2.9 s (5 turns) |
| Same, cutting in after she had finished writing | 3.0 s (1 run) |
| Same, cutting in while she was still writing | 4.7 and 4.8 s (2 runs) |
| A 0.8 s noise that is not a voice | held 1.1 s, then carried on from the same clip (2 runs) |
| Typing over a spoken turn's reply | she answered 0.7 and 1.6 s later (2 runs) |
| First sound after a cut, model reset as before | 10.3 to 11.3 s (12 cuts) |
| First sound after a cut, model keeps what it read | 0.78 to 1.04 s (12 cuts) |

The last two rows were run on the worker alone, alternating four cuts each
way in three passes, the cut at a different point of the reply each time. All
24 answers were right and the worker exited cleanly each pass.

The app's install now pins the agent commit with these changes (`a12a0f4`, on
`dev`). The voice path needs it: with the earlier agent a spoken turn never
reports its end. A fresh install with the new pin was not run.

Not shown, or not good yet:

- **Echo.** Whether her own voice from real speakers gets past the browser's
  echo canceller and the gate, and holds her, is not known. `?hold=` is there
  to tune or turn off.
- **Cutting in while she writes is slow** (4.7 and 4.8 s). Hearing then shares
  the GPU with the model and the voice: the words took 1.9 and 2.0 s to come
  back, against 0.25 s when she had finished writing. She also keeps writing while she
  holds; that work is thrown away when the words are the person's.
- **The reset was there for a reason.** The agent's notes say a crash followed
  an aborted reply in May. 15 cuts here ran without one. That is not proof.
- A voice-like sound with no words in it (a cough, "mm") is released by the
  agent's "no words" verdict. That has a test in the agent; it was not run
  through the page.
- Stopping her on the words as they form was tried and taken out: they
  arrived 2.4 to 3.1 s in on this machine.
- The older path (`JAEGER_AVATAR_LOOP=0`) got the hold too; it was not run.
- Closing the mic mid-sentence leaves the agent with half a phrase.

## JP01: a face made for its panel — November 14, 2026

- **Waveform is JP01's default face.** The JP01 pack (now 0.3.0) sets
  `face: mochi_wave`: Mochi's eyes over a voice line. The Face menu still
  switches to the others.
- **A look made for the real panel.** `FACES.mochi_wave.native`
  (`app/web/kin/jp01.js`) draws that face straight onto 64 × 64 LEDs: whole
  bright pixels, no glow. Its geometry is the twin's divided by 16, so the
  robot and its twin show one face. It covers all 16 moods, the hollow ring
  eyes, brows, blush, tears, sparkles, the thinking dots and the ? z ♪ marks.
  The twin's second, smaller z is left out.
- **Frames leave the browser.** `GET /hardware/stream/jp01/face` (also
  `ringL`, `ringR`) is plain pixels: 8 bytes (width, height, frame number)
  then width × height × 3 bytes of RGB, row by row (`app/display_stream.py`).
  The page posts frames only while someone reads them.
  `scripts/read_display.py` is an example reader.

Checked on this Mac, JP01 on stage in a muted headless browser, a model-free
server, the machine very busy (load 20 to 90):

- A reader got 64 × 64 frames at 22 to 24 a second (30 asked for) and the
  24-LED ring frames. During a spoken line the voice line was 2 to 8 LEDs tall
  and taller than 3 in 146 of 330 frames; quiet, it was a flat line 2 LEDs
  thick.
- One received frame, put through JP01's own driver
  (`avc01_driver.build_matrix_frame`, read from its repo, nothing changed
  there), gave an `FM[...]` command with the 24,576 characters that driver
  calls valid.

Not shown, or not done:

- **Nothing was sent to a real panel.** Orientation, brightness and colour on
  the real LEDs are unknown.
- A page with JP01 on stage must be open: the page draws the frames. A reader
  waits up to 5 s for the page to notice it.
- Both rings are streamed apart; JP01's firmware drives them as one.
- Only the waveform face has a new panel look; mouth and lips do not.

**JP01's export: the face as a program, with no browser.**
`scripts/build_panel_runtime.py --avatar jp01 --output DIR` builds a folder of
13 files (104 KB): the control package, the face program
(`app/web/kin/panel.js`, `panel-run.mjs`, run by Node) and a manifest. Control
state goes in, the 64 × 64 face and the 24-LED ring come out, in the same form
as the stream above. `jaeger_avatar/embedded/panel.py` starts it and reads its
frames (`dev/docs/runtime/EMBEDDING.md`).

Run from the built folder alone, on this Mac (load 35), a mouth value changing
all the time:

| Asked for | Delivered | Processor time in 8 s |
| --- | --- | --- |
| 30 frames a second | 29.3 | 0.31 s |
| 60 frames a second | 59.2 | 0.49 s |

The last frame gave a valid 24,576-character command through JP01's driver. A
face with no panel look (`jp01_ring`) is refused at build time.

Not shown: the robot's Jetson (slower than this Mac, and it needs Node), the
real panel, and speech driving the mouth from a real voice. The program takes
the mouth's opening (`jaw`) only, so the voice line's pitch does not follow
vowels as it does in the page. Mochi's export is unchanged
(`scripts/build_embedded_mochi.py`).

## Gemma as the agent's model: what it does, and what was changed — November 21, 2026

Gemma 4 E4B (Q4_K_M), in-process through llama.cpp, on this M1 Max. The
machine was busy all day: load 5 to 10, swap 95% full, another job at 100%
of a core. Sound was never played through the speakers and no real
microphone was used; the voice was not judged by ear.

What it did before any change (the app's worker alone, a stand-in body that
answers as Vita's does):

- The first turn of a fresh conversation called the avatar tool in 4 of 12.
  In the other 8 it wrote the call as words ("emotion:joy,action:clap,look:
  center."), which were spoken aloud, and whatever it did first it went on
  doing for that conversation. One pass over 39 kinds of request: the body
  moved in 16, with junk spoken in at least 14.
- It read the feelings list "neutral joy excited" as "neutral joy", one
  feeling; asked for names the body does not have (happy, joyful, curious,
  loving); wrote `*stage directions*` into its words; wrote bare moves in a
  scene (`hop`), which the scene reader refused; and once filled a scene call
  with one emoji to the length limit, which took 68 s and was read aloud.
- Asked for a story it told one in 4 of 12; in the rest it announced the story
  or began it and stopped after two or three sentences.

What was changed:

- Each conversation opens with two example exchanges (`EXAMPLES` in
  `jaeger_avatar/embedded/agent_loop.py`, the agent's `engine.prime`): a greeting answered with
  an avatar call and then words, and a scene request answered with one scene
  call. The in-prompt example call is gone.
- The feelings and moves are listed with commas. Near-miss names are taken for
  the body's own (`MEANT` in `jaeger_avatar/embedded/agent_tools.py`: happy is
  joy, curious is thinking), and a feeling or a look written as an action
  goes to its own slot.
- In the agent: stage directions are not spoken; a bare word in a scene is a
  move; a reply that repeats itself is stopped; a tool call left unclosed is
  cut from the words and the turn asked again once.
- The length rule says it outright: a sentence or two for small talk, three
  or four to explain, a whole story in the one reply.

After, the worker alone:

| | Before | After |
| --- | --- | --- |
| First turn of a fresh conversation calls the avatar tool | 4 of 12 | 36 of 36 |
| Every kind of request, body moved | 16 of 39 | 215 of 215 |
| Scene asked for in words, scene played | 8 of 8 (one pass) | 31 of 32 |
| Story asked for, story told | 4 of 12 | 15 of 15, 110 to 154 words, about 41 s of speech |
| Runaway or cut-off replies | 1 in 78 turns (68 s, read aloud) | 0 in 227 turns |
| Thinking text in a reply | 0 | 0 |

Scenes were less sure than that row's first number says: with the first
example alone, 25 of 32 were played (a bare `hop` refused, a show answered
with a wave and words). The second example and reading bare moves brought
that to 31 of 32.

First sound, median by kind of request: 0.8 to 1.8 s after (the slowest is a
question that needs the clock tool). Before, the turns that spoke junk began
at 0.3 to 0.5 s, from one model call; a working turn is two calls (the avatar
call, then the words), and those took 0.9 to 4.2 s before.

In the running app (port 8792, a muted headless Chrome, the page's own Vita
body, three passes of up to 18 turns):

- 43 turns answered by the model: all finished and played, no page errors,
  no junk spoken. The body moved in 40; the 3 without a move were the clock
  question each time (answered right, no feeling shown).
- A scene asked for in words was played 12 of 12 times, and all 63 moves in
  those scenes and the Scene box's were made by the body; the timed ones
  landed 22 ms early to 34 ms late, one 350 ms late.
- The Scene box: a script played 3 of 3; a script with a move the body lacks
  was refused 3 of 3, saying which moves it has.
- After a switch to another character (the Cat) the reply named the new
  character 3 of 3, and its face showed the feeling asked for.
- A typed line during a story: the story stopped at once and the new reply
  began 0.8 to 1.0 s later, 3 of 3.
- A recorded line played in as the microphone, five turns: heard word for
  word and answered with the spin asked for, 5 of 5. First sound came 1.7 to
  about 16 s after the line ended. The swing is the hearing model (0.24 to 7.6 s
  for the same two seconds of speech) and the voice's first clip, on a
  machine that was swapping; the model's first token came 0.3 to 1.0 s after
  the transcript in the four turns timed step by step.
- First sound on the page, typed turns: median 1.5 s. The first reply after
  the server starts or after a switch to another character took 8 to 11 s
  when it was asked within a few seconds: the model was still reading that
  character's instructions and tool list.

Open:

- That 8 to 11 s wait. The page warms the character as soon as it is chosen;
  nothing shows that it is still getting ready.
- The clock question shows no feeling in the app.
- A story is about 40 s of speech; nothing caps it but the rule.
- A feeling used as an action when the feeling slot is already taken
  (`action excited`) is still refused; the rest of that call is made.
- About one small-talk turn in five gets a move nobody asked for (a heart, a
  hop).
- The runaway guard reads streamed replies only.
- Not run: the larger Gemma (26B A4B QAT in LM Studio) against this one; a
  real microphone and speaker in a room; any character's body other than
  Vita's and the Cat's.

## The model is Jaeger Agent's, and scenes for two — November 21, 2026

**The model.** The app no longer picks the model file. With the voice loop
(the default, and the path typed and spoken turns both take) it passes no
model path: Jaeger Agent loads its own default (`jaeger_agent/core/policy.py`,
`LLMS`: Gemma 4 E4B), and Settings lists the agent's own models whose files
are here (E4B and 26B on this Mac) and remembers which was chosen. Checked in
the running app: `/settings` shows the agent's two models and the file the
agent loaded, with 22 tools on. The file loaded is the same one as before, so
the earlier measurements stand. The install command now puts the file where
the agent looks; a missing file is named in the header. Left as it was: the
older path (`JAEGER_AVATAR_LOOP=0`, off by default) still scans for files
itself and runs with the agent's tools and skills off.

Old against new, alternated on the same machine in one sitting (the worker
alone, 23 talk, move and feeling turns an arm, two arms each): the app
handing over the model file, first token 233 and 234 ms, first sound 2137 and
2141 ms; the agent loading its own, 224 and 242 ms, 2131 and 2138 ms. The
body moved in 92 of 92. Those times are about twice the afternoon's (first
token 0.12 s, first sound 0.9 to 1.2 s) in both arms: by evening another
session was running voice research jobs at 95 to 173% of a core and swap had
grown to 20 GB, 96% used. In the app that evening a typed turn's first sound
was about 2 s (1.5 s in the afternoon) and the first reply after a start or
a character switch 19 to 22 s (8 to 11 s). Not re-measured on a quiet
machine.

**Scenes for two.** A scene can hold the other person's lines: `listen` and
the line they are expected to say. She plays her part up to it, the stage
shows the person their line, and the scene waits. Whatever they then say or
type moves it on (the words are a prompt, not a test), and what is heard
while her own line is still playing is set aside. Stop ends it. The model's
scene tool takes the same step, so she can be asked to write one.

Measured in the app on port 8792 (a muted headless Chrome, Vita, machine load
3 to 10), a shop scene of four beats, each with her line, its moves and the
person's line. The person's three lines were one word for word ("My name is
Sam."), one rough ("Um, could I get some bread, please?" for "I would like a
loaf of bread") and one ad-lib ("Thanks a lot!" for "Thank you"):

| | Runs | Beats passed |
| --- | --- | --- |
| The person's lines typed | 4 | 16 of 16 |
| The person's lines spoken (a second voice, played in as the microphone) | 4 | 16 of 16 |

A beat passes when her line was voiced and shown on stage, both of its moves
were made by the body, the person's line was prompted, and their words were
taken. No model call was made in any run; no page errors. A spoken run took
44 to 47 s, a typed one 14 to 22 s. The first spoken line took up to 10 s to
be heard (the hearing model on a swapping machine); later ones about 2 s.

Asked in words for a scene for two ("Let's act out a scene together… wait for
me after each of yours"), Gemma 4 E4B wrote one with `listen` that waited for
the person: 16 of 16 fresh conversations in the worker, 4 of 4 in the app,
where the customer's typed line was taken and the scene went on. In a fifth
app run, before these, it apologised for "the parameters" and performed
nothing; that was not seen again and its cause is not known.

Limits: most scenes the model writes give the person one turn; 2 of 9 of
their lines were left blank (the stage then says "Your turn"). The other side
can only be a person, not a second voice. An ad-lib moves the scene on; she
does not answer it. Talking over her line does not stop her. No real
microphone, speaker or room was used, and the sound was not judged by ear.

## One connection for every host: the virtual Mochi and a simulated JP01 — November 21, 2026

**What moved.** The parts a host needs to connect a body to Jaeger Agent were in
this app (`app/agent_loop.py`, `app/agent_bridge.py`, the rules in
`app/server.py`). They are now in `jaeger_avatar/embedded/`, which every
exported bundle carries as `avatar_runtime/`:

- `agent_loop.py`: the worker (the agent's voice loop, the `avatar` and
  `scene` tools, the example exchanges), run with `python -m`.
- `agent_host.py`: the host's side: start the worker, talk to it, close it.
- `persona.py`: who the character is and the rules for replying.
- `device.py` (new): a body with a speaker and a microphone and no browser.
  It plays the agent's voice, opens the mouth with the sound, makes each
  scene move when its moment comes on the clip's clock, and shuts the
  microphone while she speaks.

This app uses the same files (its bridge is a 40-line subclass). The recipe a
host follows is `dev/docs/runtime/DEVICE.md`. A bundle's `manifest.json` now
says who the character is, its voice, its face style and the feeling it shows
while the agent thinks or hears someone.

**The Mochi bundle, 0.3.2.** Built from the current renderer, not the frozen
0.2.1 look, with the face the pack now names: Mochi's eyes with a voice line
under them (`face: mochi_wave`), so speech shows. The eyes-only look moved its
eyes by 8% with the voice and nothing else. The voice line was drawn for
JP01's square screen and fell off Mochi's wide one; it is now placed by the
screen's height (`kin/jp01.js`, JP01 unchanged). The voice is the one this
look names (`af_heart`).

**The virtual Mochi** (`~/GITHUB/Mochi/mochi_live.py`, a new file; nothing of
Mochi's own was changed but the bundle pin): one command,
`venv/bin/python mochi_live.py`. The face opens in a browser tab, the agent
loads in Mochi's own environment, and it is talked to through this Mac's
microphone and speaker or typed to. Measured with the speaker muted and no
real microphone, the face watched in a headless Chrome:

| | Result |
| --- | --- |
| Conversation, 14 typed turns, two passes | 28 of 28 answered in character as Mochi; the body moved in 28; the mouth moved on every spoken turn; no junk spoken; no page errors but the missing favicon |
| First sound | median 1.9 s (1.2 to 3.1 s; 5.8 to 6.0 s for the turn that writes a scene for two) |
| Scene for two, four beats, the person's lines typed | 24 of 24 beats, six runs |
| The same, the person's lines spoken (a second voice, fed in as the microphone) | 24 of 24 beats, six runs |
| A scene for two written by the model when asked | played, with two turns for the person, in both passes |

A beat passes when her line was voiced, the mouth moved on it, both of its
moves were made, their feelings showed on the face, the person's line was
prompted and their words were taken. Pictures of the face talking, angry,
looking left, sparkling and listening were looked at: a clean 3D shell,
glowing eyes, a voice line that waves with speech and rests flat.

**A simulated JP01** (`scripts/jp01_sim.py`): JP01's bundle as the robot gets
it, the same `Device`, and a stand-in for each thing the robot has. One run of
six steps, with a scene for two: it answered as JP01; the 64 x 64 face got
1840 frames at 29.1 a second, and all 702 frames drawn while it spoke differed
from the one before; the ring got the same count; the speaker was handed 13
clips, 25.3 s; the head turned to pan -45 for "look left" and tilt 25 for
"look up", and left and back in the scene. `DEVICE.md` lists what the real
robot has to decide (orientation, brightness, the speaker's delay, the head's
limits).

**Timings, and why the evening's were slow.** Every stage of a turn took
about twice as long from about 16:50: first token 123 ms before, 224 to 243 ms
after; the second model call 0.6 to 1.0 s after the first before, 1.5 to 1.7 s
after; the voice's first clip 0.2 s before, 0.4 s after. It was not this
change (old and new timed alike, alternated) and not processor load: with the
load at 1 to 2 the first reply after a start still took 18.8 s and after a
character switch 16.6 s (8 to 11 s in the afternoon). Another session's
PyTorch job had held the GPU at 99% since about then (`ioreg`, Device
Utilization). Not re-measured with the GPU free.

Limits: sound was not judged by ear and no real microphone, speaker or room
was used. In one app pass of seven the headless page stopped drawing for
three turns and then recovered; not seen again. Mochi's replies sometimes
start with a stage direction (`*Wink*!`), which is not spoken but is shown.
The virtual Mochi has no window of its own (a browser tab and the terminal),
and its microphone cannot be talked over. Mochi's own app (its React window
and its older agent wiring) is untouched and does not use this connection.

## Sentences are no longer cut in half — November 22, 2026

In a real room the virtual Mochi answered half sentences: a pause in the
middle of a sentence was taken for its end ("Let me tell you a long story",
then "came out.").

**Measured.** A recording of one person saying six long sentences, each with
a pause of 0.5 to 1 s inside it (a second voice, played in as the
microphone; no sound through the speaker), run against the virtual Mochi:

| What ran | Sentences answered once and whole |
| --- | --- |
| Before (bundle 0.3.2, the agent as it was) | 0 of 12 (two runs) |
| The agent's own audio mode and half duplex, nothing else | 2 of 12 (two runs) |
| With the fix in Jaeger Agent, first words kept, final code | 12 of 12 (two runs) |
| Same fix, earlier builds of it | 24 of 24 (four runs) |

With the final code every word was heard and each sentence came through as
one clean line ("Let me tell you a long story about the time I got lost at
the market."). Three more runs were lost to the machine, not to the code:
the GPU was at 90 to 99% from another job all morning, and in them the
model or the hearing stopped working after the first sentence
(`llama_decode returned -3`, or every phrase heard as no words).

**What it was.** Using the agent's own turn-taking, as planned, did not fix
it: its wait for an unfinished thought (HOLDING) only waits when the words
end on "and", "the" and the like, and Whisper ends nearly every phrase with
a full stop. Worse, with its half duplex the second half was never heard at
all. The causes were in Jaeger Agent itself, and are fixed there:

- **A pause is not the end.** Until her first sound, a person who goes on
  talking was not finished: the answer being thought out is dropped, the
  sound of what they said is kept, and it is heard as one with what they say
  next. (A phrase still ends on half a second of quiet; nothing waits
  longer.)
- **First words were lost.** The speech detector opens a moment into the
  first word, and nothing before that was kept: "I saw a dog" was heard as
  "a dog". The sound from just before now comes with the phrase.
- **Made-up "Thank you."** A click too short to be a phrase was left open
  and took in all the quiet up to the next thing said; Whisper makes words
  up out of a long quiet. Such a sound is now let go.

**What changed around it.** The worker no longer sets the agent's audio
mode (it is the agent's default, `structured`), and hosts with no echo
canceller (Mochi, JP01) get the agent's own half duplex: the microphone is
shut from her first word until the device says its speaker has played her
last (`voiced` out, `played` back). `Device` no longer gates the microphone.
The browser page still asks for the agent's open mic. Mochi's bundle is
0.3.3, pinned in Mochi.

**Nothing else regressed, as far as the machine allowed.** On bundle 0.3.3,
sound muted: a scene for two, 12 of 12 beats typed and 12 of 12 spoken
(three runs each). A typed conversation of 14 turns, four passes: 14 of 14
answered with the body and mouth moving in one; 13 of 14 in one (one turn
lost to a GPU error from macOS, "Command buffer execution failed: Impacting
Interactivity"); and two that stopped at turn 8 when the model failed the
same way. The old bundle, run between them, answered 14 of 14 three times,
once with the same GPU error logged. So the conversation comparison is not
settled: it needs a quiet machine. The simulated JP01 ran as on November 21
(64 x 64 at 28.9 frames a second, 734 of 734 frames changing while it
spoke, head to pan -45 and tilt 25, "My name is Sam." heard).

**The engine is moving to the animation module.** The agent's own code for
a body (its tools, persona, voice-loop worker and `Device`) is now also in
jaeger-module-agent (`jaeger_agent/body`), and the engine's (controller,
face server, panel, player) in jaeger-module-animation
(`jaeger_animation/avatar`), opened by the agent through the `animation`
slot. Mochi's `mochi_live.py` runs that way since today: a scene for two 12
of 12 beats typed and 12 of 12 spoken, one conversation 14 of 14. The copy
in `jaeger_avatar/embedded` is still what the JP01 stand-in and this app
use. Plan and state: jaeger-module-animation
`dev/docs/20261122_avatar_engine_move.md`.

**Wait before she answers.** From the last word to her first sound: a median
of 1.7 to 4.6 s across runs, with the machine loaded as above. The parts:
about 1.3 s to make the sentence out (the half-second end of phrase, then
one pass of hearing), 0.7 s to the first word written, 1.6 s to the first
sound. Not measured on a quiet machine.

Not done or not known:

- **A fresh install was not tried.** `requirements-agent.txt` pins the agent
  commit this app needs (`b7e5a50`); it was pushed to the agent's `dev`
  on November 22 and GitHub has it, but `./run.sh` on a fresh checkout was
  not run after the pin moved.
- Sound was not judged by ear, and the recording is a synthetic voice.
- She waits for a pause of up to about her thinking time. A person who
  stops for longer than that gets an answer to the first part, as before.
- The agent's `structured` mode tells the model how each line was spoken
  (one bracketed line before the words) and drops a slow "thanks", "okay"
  or "bye" as a silence artifact. What that does to Gemma on spoken turns,
  and to the wait, is not measured apart.
- After the model fails once (`llama_decode returned -3`) every later turn
  fails too, until a restart.
- While a sentence is being joined the terminal can show its first part as
  a line of its own before the whole.

## The voice is told how a line feels — November 22, 2026

The feeling the model picks for the face with each reply (its `avatar` tool
call), and a scene's `emotion` step before a line, now also go to the voice
with each line (Jaeger Agent: `engine.feel`, then `synth(text, feeling=...)`
for a voice module that takes one). The Data flow window shows it under
Voice. With Kokoro, which takes no feeling, speech is unchanged: run through
the virtual Mochi, muted, two replies and a scene had their feelings set
before their lines ("joy", "sad", then "excited" and "love"), with no errors.

This is only the agent's half, and nothing acts on it yet. Jaeger Agent
stays on the Kokoro and Whisper modules; Jaeger Lyra's expressive voice is
going into Omni, not here (the direction on November 22). So in this app and
in Mochi the voice still reads every line in one tone. A voice module whose
`synth` takes a `feeling` would get it with no further change; the Lyra
session has such a module for comparing by ear, not installed. What a
feeling sounds like for one character is meant to be the pack's to say; no
pack says it yet.

## One agent for every body — November 22, 2026

This app, Mochi and the JP01 stand-in now all run the same thing: Jaeger
Agent as it is, with its own model, its Kokoro voice, its Whisper hearing,
its tools and its turn-taking, started by the agent's own worker
(`jaeger_agent/body/loop.py` in jaeger-module-agent). The copy of that code
this repo carried is gone (`jaeger_avatar/embedded` keeps `control.py`,
`server.py`, `panel.py` and `link.py`).

- **This app** is where characters are tried: its page is the body, it holds
  the whole library of packs, and it tells the agent who is on stage, in
  which body and what that body offers. The agent writes what the character
  is told. The app's bridge (`app/agent_bridge.py`) only starts the worker
  and passes lines.
- **Mochi and other apps** ship one bundle. The agent opens it through the
  animation module (`jaeger-module-animation`, the `animation` slot).
  `requirements-agent.txt` pins that module too.

Checked in `.agent-venv` and in Mochi's environment: the agent's default
model (gemma-4-E4B) is on disk; the voice slot is `jaeger_kokoro_tts`
0.13.0, hearing `jaeger_whisper_stt` 0.14.0, the body `jaeger_animation`
0.3.0. The worker sets two things that are not the agent's defaults, because
a body in a conversation needs them: replies are spoken (`output_mode`
speech) and no wake word is needed.

Run that day with sound muted, the machine still loaded by other jobs: the
simulated JP01 (face 64 x 64 at 29.4 frames a second, 750 of 750 frames
changing while it spoke, head to pan -45 and tilt 25, a scene for two heard
"My name is Sam."); this app, one typed turn and 3 of 3 spoken asks answered
with a feeling and a move, no page errors; Mochi's scene 4 of 4 beats. Tests:
96 Python and 51 JavaScript here (the worker's and the tools' tests went to
the agent with their code: 698 there).

Not done: this app's own server still runs on a Python without the Jaeger
packages, so the page's controller and link are this repo's copy, not the
animation module's. The renderer and the bundle builders are still here.

## Personality dials that change how she talks — November 22, 2026

On `dev` in this repo and in jaeger-module-agent (`c6a750d`, pinned in
`requirements-agent.txt`).

- **What a pack's character sheet now reaches the model as words**
  (`jaeger_avatar/character.py`): role, instructions, backstory, voice tone,
  speech patterns, quotes, three behaviours and three ideals, and from the
  traits her nature (HEXACO far from the middle), what she loves and knows
  little about (domains), and how she sees herself (ability scores).
  Mannerisms are left out on purpose: told one, the model wrote it into its
  reply as a stage direction (5 of 5).
- **The eight expression dials** (humor, sarcasm, warmth, verbosity,
  formality, directness, empathy, aggression) are her manner: one short rule
  for each dial at 30% or below, or 70% or above. The agent says the manner
  with each turn (`[manner: ...]` before what the user said), not in the
  system prompt.
- **In the app:** the Perform tab has a Personality block with the eight
  dials, each starting where the character's pack puts it, and under them the
  manner she is being told. Turning a dial changes her next reply in the same
  conversation; a double click puts a dial back. The Expression dial (how big
  her body moves) starts at each character's own liveliness (Vita 122%, Mochi
  133%, HAL 9000 80%; 27 of 62 profiles have no traits and start at 100%).
- **Measured** on gemma-4-E4B through the real worker, typed, sound muted,
  same five asks, on a machine under load (load average 10 to 30):

  | Where the rules were said | Words a reply | Contractions in 5 replies | "!" in 5 replies |
  | --- | --- | --- | --- |
  | Nowhere (her sheet only, two runs) | 23 | 4 to 5 | 6 to 8 |
  | End of system prompt: formal, few words, serious | 16 | 4 | 4 |
  | With each turn: formal | 26 | 1 | 1 |
  | With each turn: few words | 8 | 2 | 5 |
  | With each turn: formal, few words, serious | 7 | 0 | 0 |

  Changed in mid-conversation: 25 words a reply became 8 at the next reply.
  Through the app's page, with Vita's own four rules plus three turned (six
  rules): 37 words a reply became 17, formal and serious, then 42 again once
  the dials were put back. The first reply after the dials were turned came in
  2.4 s; a change that needs a new conversation (another character) took 11 to
  14 s to her first word. The avatar tool was called on every turn (48 of 48,
  and 9 of 9 in the app). Time to the first token was the same with four rules
  and six (0.4 to 0.7 s).
  Asked to act something out, she used the scene tool on 6 of 6 turns with
  her manner said and 6 of 6 without, alternated, through the app's page.
- **One bubble for each reply.** Lines voiced after the model had finished
  used to open a second bubble repeating the end of the reply (the whole
  reply arrives before its last lines are voiced, on 5 of 6 turns measured).
  Checked through the page: a short ask, a long one, a story, a scene she
  wrote, a scene of your own and an ask after it, one bubble each.
- **Limits.** One step each side of a dial: 70% and 100% say the same rule.
  With six rules at once "at most ten words" gave two short sentences, not
  one. After dials go back to the middle the conversation's earlier replies
  still colour the next one or two. Replies under "formal" start with longer
  sentences, so her first sound came about 0.3 to 0.5 s later in those runs.
  Not run: spoken turns with a manner, the JP01 stand-in, Mochi (its vendored
  bundle 0.3.3 was built before bundles carried a manner, so Mochi talks as
  written until a new bundle is built). Mannerisms and a profile's
  `performance.sounds` are still not used by the agent.

## Still planned / limited

- GUI pack authoring, packaged desktop installers, persistent agent memory.
- Connected JaegerAI, JaegerOS speech/pose bus integration and robot deployment.
- General execution of imported MScript/Python character representations.
- Word/beat-aligned acting. Both current lip methods estimate mouth shapes from audio.
- Installing on another machine. A fresh checkout was installed in an empty
  folder on this Mac (see "Fresh install" below); a second computer, Linux and
  Windows are not tried. Real webcam hardware, room microphone behavior and OBS
  capture remain separate acceptance checks. Fresh song timing is not a latency
  guarantee.

## Verification

The migration browser run exercised every live representation with finite poses,
the same 4.325-second recording through both mouth methods, the 6.1-second Singer A
sample, Stop, reel Pause/resume, all eight original Nori chapters plus the Singer A
finale, and Clanker's portrait. Browser evidence is under `dev/evidence/migration`.
A fresh JaegerAgent/Gemma reply and a new 5.12-second SoulX song completed through
the new application. Twenty Python tests, the imported Nori rig suite and three new JavaScript
lip-sync regressions pass. The app was restarted and the full browser reel
repeated successfully after both old source directories were archived. Layouts
fit at 320, 390, 850 and 1280 px. Exported comparison MP4s contain H.264 video and
AAC audio. Delayed sample cancellation, Stop before a song job returns its ID, Pause during
voice preparation, shared conversation across Vita representations and Start over
all pass the browser lifecycle check. Regression results and retirement audit
are beside the browser report.

Required checks: `npm test`, pack validation, Python test discovery,
`python3 scripts/check_site.py` and `git diff --check`.

Website source is `docs/`; the existing `gh-pages` branch publishes the static
project page. Editing that source does not itself deploy it. The inherited
workspace/module examples remain reference scaffolds, not the running app.

## Robot pack preparation — November 8, 2026

`python -m jaeger_avatar.deploy build` exports all 50 canonical packs and 45
explicit character/v1 representation views for Mochi, with per-file checksums,
source integrity checks, no symlinks and a per-representation readiness report.
Nested clip-state paths are now validated as well. Export relocation and tamper
checks are covered by regression tests. [Deployment instructions](../packs/ROBOT_DEPLOYMENT.md)
distinguish portable data, consumer rendering and physical robot qualification.
Browser rigs still need a compatible renderer; legacy scripts, target hardware,
placeholder art, draft personas and redistribution clearance remain release gates.
No consumer installation or JP01 hardware deployment is claimed.

Offline consumer result: all 45 compatibility exports render through the actual
Mochi dispatcher and JaegerAnimation at 128x128. All declared expression/clip-state
choices were sampled at 0 and 500 ms. The original 50-pack bundle passes checksum
verification before and after qualification. Evidence: `dev/evidence/deployment/mochi-offline.json`.

## Named Mochi demo family — November 8, 2026

Mochi representations now have explicit names: Classic, Enhanced, Live and
Portrait. Momo Shell keeps its own identity. Classic is a new selectable
representation using browser-compatible H.264 copies of preserved original
clips. Library/tab labels use explicit representation names when present.
There are now 97 representations across the same 50 packs, with 46 legacy
export options. The [demo guide](../packs/MOCHI_DEMO.md) documents the standalone
comparison, reproducible bundle builder and runtime requirements. Three family
exports pass offline consumer rendering; Classic and Enhanced browser playback
and scene switching are verified. Physical JP01 qualification remains pending.

### Mochi procedural recreation study — 2026-11-08

`/mochi-recreation.html` compares the first original video pair against a
hand-authored procedural face on the existing fixed 3D body. Squint/wink and
Pong transformation work with synchronized scrubbing and independent playback.
Expression strength and gaze remain adjustable. No video pixels drive the face.
This is an approximate first-scene study, not a deployed robot pack or all-scene
recreation; see `dev/docs/packs/MOCHI_DEMO.md`.

## Demo pack completion review — November 8, 2026

`/demo-packs.html` launches the live rig for each of the 51 current packs.
Sixteen grey stand-ins were replaced with distinct allowlisted vector fan
studies, driven by the existing pose and speech channels. Other shared rig
families remain unchanged. A malformed/incomplete pack no longer blanks the
entire runtime catalog, and the main library count is dynamic. All 51 launch
links selected the expected active character in browser checks. See
[demo pack review](../packs/DEMO_PACK_REVIEW.md) for capabilities, scope, evidence
and the distinction between launchable demos and finished AAA/hardware assets.

## Shared application theme — November 8, 2026

Studio, the pack launcher, Mochi comparison and Mochi family demo now share
`app/web/theme.css`: the home page's dark panels, typography, borders and mint
accent. The portable Mochi demo builder embeds the same stylesheet so regenerated
bundles keep the application theme.

## Mochi embedded desktop consumer — November 8, 2026

Mochi now has a selected `procedural_3d` representation and a reproducible
single-avatar runtime bundle (~2.5 MB), built by `scripts/build_embedded_mochi.py`.
The native macOS consumer embeds the same shell/eyes and supplies its existing
JaegerAgent and Kokoro pipeline. The versioned control contract supports bounded
expressions, reactions, gaze, speech amplitude and Stop. See
[Embedding](../runtime/EMBEDDING.md). This is desktop integration; robot pixel
output and measured hardware audio alignment remain unqualified.

## Mochi companion pack release 0.2.1

The embedded Mochi runtime includes all ten idealized procedural Classic clips,
with named agent/manual actions and a version-pinned consumer lock file. Patch
0.2.1 restores canvas state after custom clip painters so live eyes resume at
the correct scale. Mochi's React desktop consumer uses the shared renderer
and its own JaegerAgent/Kokoro/Whisper services. This does not add those services
to JaegerAvatar or qualify physical robot deployment.

## Mochi audiovisual pack 0.3.0 — November 9, 2026

Mochi now contains original procedural Foley/synth WAV tracks for all ten clips
and selected reactions/emotions, with a portable Web Audio performance player.
The desktop Mochi consumer aligns audio to clip start time, cancels it on Stop,
mute, replacement and disposal, and ducks effects during speech. Speech synthesis
remains the host's Kokoro service. These are cartoon effects, not recorded human
vocal performances. The canonical pack owns the WAV assets and timing metadata;
no commercial reference audio is sampled. Other consumers must explicitly mount
the player; adding files does not automatically enable sound in every older demo.
The embedded builder supports a checksummed visual baseline so this audio release
can preserve the deployed renderer while unrelated visual work continues.
