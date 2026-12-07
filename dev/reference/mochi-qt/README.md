These are reference copies of tools removed from Mochi on November 30, 2026 (Mochi commit 9df33d8; source taken from 318fdf2); nothing here runs or is wired to the app.

# Mochi Qt tools kept for reference

Mochi's old PySide6 (Qt) window was deleted when the web screen became its UI. Most
Qt tools were rebuilt there. The nine below were not. They are kept so the ideas
are not forgotten.

- `source/` holds the original Python files, byte for byte, at their Mochi paths.
  They import Qt, JaegerOS and Mochi modules that are not present here. Do not
  import them.
- `mockups/` holds one static HTML page per tool. Open `mockups/index.html` in a
  browser. The pages redraw each tool's layout, labels and controls in the Studio
  look. Tabs switch and rows highlight. Nothing loads, saves, plays or records.
- `mockups/reference.css` is a copy of the rules in `ui/studio/theme.css` and the
  colour tokens it needs from `ui/studio/aether-tokens.css`, plus layout. If the
  Studio look changes, copy those rules again.

Bus topic names below are JaegerOS topics as the Qt code used them.

## 1. Show, Stage and Scripts

Mockup: `mockups/show.html`

The Show tab loaded a show (tracks of clips on one clock) and drew it as a
timeline with a ruler, one row per track and a red playhead you could drag. Above
it sat the output picture, letterboxed to the delivery shape you chose (9:16,
1:1, 16:9 or 4:5), and a box that described the clip you clicked. "render
dialogue" turned every written line into an audio file so the timeline knew real
speech lengths. "export" wrote an MP4 frame by frame, not as a screen recording.
A track whose kind nothing could play was drawn hatched with a warning.

The Stage tab drove one character by hand: a button per performance, per scene
and per expression, a tic-tac-toe rig, a big live picture, a text box to speak to
the character, and a log of each step. The Scripts tab listed the character's
written scripts with a description and one Run button.

Source: `interfaces/show.py`, `interfaces/stage.py`, `interfaces/timeline_panel.py`,
`interfaces/scripts.py`, `core/staging.py`, `core/director.py`, `core/export.py`,
`core/dialogue.py`, `core/scenes.py`, `core/tween.py`

A rebuild would need:
- JaegerOS's timeline schema and scheduler (`jaeger_os.timeline`), and a clock that
  can seek, loop a range and pre-roll, as `core/director.py` did.
- The display frame stream `/act/display/frame` for the output picture, and the
  display play and stop commands to fire clips.
- Speech rendered to files (the Kokoro module) so scrubbing and export use the
  same audio; speech commands on `/act/speech/say` and audio on the speaker topic.
- The animation engine's ability to render a clip at a given time offset, and
  `ffmpeg` on the machine, for export.
- For Stage: the scene runner in `core/scenes.py`, the agent's chat topics
  (`/act/chat`, `/sense/chat`) and the pack loader.

## 2. Motion-script node graph

Mockup: `mockups/mscript-graph.html`

The MScript Editor showed a motion script's Main section as text or as nodes, and
you could switch between the two at any time because both edited the same lines.
In the node view each step was a box in a top-to-bottom chain, coloured by what it
drove (display, motion, voice, ears, mind, flow). A jump was drawn as a curve on
the right, back to its label. You added a step from a list of sixteen commands,
moved or deleted it with four buttons or by dragging, and edited its arguments in
a form below. Resources and a live preview sat beside it.

Source: `interfaces/mscript_graph.py`, `interfaces/mscript_editor.py`

A rebuild would need:
- The motion-script language as the animation engine defines it (JaegerAnimation's
  MSCRIPT document), including the section layout the editor preserved on save.
- The engine playing a script on request, with `/act/display/frame` and
  `/act/display/state` for the preview.
- File access to a pack's `mscripts/` folder.

## 3. Sprite editor

Mockup: `mockups/sprite-editor.html`

You opened a sprite-sheet image or a pack's sheet and marked cells on it as
rectangles, by dragging them on the picture or typing X, Y, Width and Height. A
list on the right ordered "show this sprite" and "wait this long" rows into an
animation, which a small preview could play. Saving wrote a motion script made of
`SPRITE K[n] D[s] SRC[x,y,w,h]` and `WAIT D[s]` lines.

Source: `interfaces/sprite_editor.py`

A rebuild would need:
- Reading an image and a pack's sprite-sheet assets in the browser or the app.
- The same `SPRITE` and `WAIT` line format, so saved files still play.
- Optionally the engine's sprite adapter, to preview a region through the real
  renderer as the Characters tab did.

## 4. Character editor and cast

Mockup: `mockups/character-editor.html`

The Characters tab picked a pack and offered three pages. Config was the pack's
`character.yaml` as text with a "Save and validate" button. Asset Editor showed
the sprite editor, the bitmap editor or a table mapping each expression and state
to its adapter and file, marking missing files. Render Preview played a chosen
expression through the real animation engine. The Cast tab showed every installed
pack as a card with its art, role and voice tone, and a SELECT button that
switched the face, voice and persona everywhere.

Source: `interfaces/character_editor.py`, `interfaces/cast.py`,
`interfaces/character_cards.py`, `interfaces/character_view.py`

A rebuild would need:
- A pack loader and validator. In this repository that means `avatar/v1` packs,
  not the old `character.yaml`; see `dev/docs/packs/AVATAR_PACKS.md`.
- The engine's play command plus `/act/display/frame` and `/act/display/state`.
- One owner for "which character is active" that every view reads.

## 5. Tic-tac-toe game pane

Mockup: `mockups/game-pane.html`

A pane in the avatar window's side panel, next to chat. You chose how hard the
character played (win, even or let), pressed New game and clicked squares as O.
After each move the character changed its face to match the state of the game and
the agent was asked for one short line about it.

Source: `interfaces/game_pane.py`. Its game engine, `nodes/tictactoe`, still
exists in Mochi.

A rebuild would need:
- `nodes/tictactoe` (its `Session`, the hybrid player and the state-to-face table).
- The engine's play command for the face, and one agent turn per move on the
  chat topics.
- A side panel that can hold more than one pane.

## 6. Camera preview

Mockup: `mockups/camera.html`

The Vision tab had an "Eyes" switch that started the camera node, a device number,
a live preview and a frame counter that told a dead camera from a broken preview.
Capture saved the current frame, exactly as the camera encoded it, to
`assets/captures/` with a timestamp name.

Source: `interfaces/vision.py`

A rebuild would need:
- JaegerOS's vision node and the supervisor call that starts and stops a node.
- The topic `/sense/camera/image_raw` with JPEG or PNG frames.
- A place to write captured stills.

## 7. Voice and hearing pickers

Mockup: `mockups/voice-hearing.html`

The Voice tab switched the text-to-speech node on, picked a Kokoro voice (applied
to the next thing said, no restart), and had a box to type a line and hear it,
with a Stop button for barge-in. Its log showed what was asked for, the
"spoken" acknowledgement and the peak amplitude. The Hearing tab switched the
speech-to-text node on, picked one of its pipelines (which rebuilt the node), and
showed a microphone level meter and each transcript. `core/voice_modes.py` held
two named whole-pipeline presets, "assistant" (wake phrase, half duplex) and
"chat" (full duplex, barge-in), offered as one choice in the Chat tab.

Source: `interfaces/voice.py`, `interfaces/hearing.py`, `core/voice_modes.py`

A rebuild would need:
- The Kokoro and Whisper modules and their own lists of voices and pipelines.
- Topics `/act/speech/say`, `/act/speech/chunk`, `/act/speech/spoken`,
  `/act/speaker/state`, `/act/speaker/stop`, `/sense/mic/pcm`,
  `/sense/stt/speech_start` and `/sense/stt/transcript`.
- The shared audio switch (`core/audio_switch.py` in Mochi) so two screens cannot
  disagree about whether the mic or speaker is on.
- An echo canceller (speexdsp) for the "chat" mode.

## 8. Pop-out skinned player and virtual LED display

Mockup: `mockups/players.html`

The popup player was a frameless, draggable desktop window that drew the live
face inside a skin picture (a retro television). A skin was a folder with a
`skin.yaml` naming an image and the rectangle where frames go. A settings dialog
chose the skin, scale, opacity, frame fit, always-on-top and pixel-art scaling.
The virtual LED display was a plain window showing the raw frame with its size
and frame rate. The media player opened an image, GIF or video file in a
frameless window. These were rebuilt differently in the web UI; they are kept for
the skin and bezel idea.

Source: `interfaces/popup_player.py`, `interfaces/virtual_display.py`,
`interfaces/media_player.py`

A rebuild would need:
- `/act/display/frame` (RGBA frames) and nothing else from the engine.
- A skin format: one image plus a screen rectangle. Note the shipped skin image
  was a watermarked stock picture, so a rebuild needs its own artwork.
- A windowing layer that allows frameless, transparent, always-on-top windows.

## 9. Modules and nodes panel

Mockup: `mockups/modules.html`

The Modules tab was a table of capability slots and the installed package filling
each one, with version, state and source folder, and a details box listing the
topics the module consumed and produced and its tools. The Runtime tab listed
every node with its state, uptime and restart count, a Turn on or Turn off
button and a Restart button. Below that you could send a raw display command
(adapter, asset, fit, loop, speed, extra JSON) and read the animation engine's
numbers: frame rate, frames dropped, decode time and queue depth.

Source: `interfaces/modules.py`, `interfaces/runtime.py`

A rebuild would need:
- JaegerOS module discovery (`jaeger_os.core.modules.discover_modules`) and the
  app's node list.
- The supervisor's node listing and start and stop calls.
- Topics `/act/display/stats` and `/act/display/state`, and the display play
  command on `/act/display/play`.

## Also kept, for the look

`interfaces/theme.py` (the Qt palette and its contrast rules), `interfaces/window.py`
(the tabbed operator window and its fifteen tabs), `interfaces/player.py` (the Face
tab) and `interfaces/avatar_window.py` (the character window with its pull-out
panel).

## What the mockups guess or leave out

- Pictures of the character are simple stand-in shapes, not renders.
- The Show timeline uses the real `two_cues.json` scene, but clip lengths are made
  up and one "head" motion track was added to show the hatched warning style.
- The timeline's clip and graph-node colours are the nearest Studio colours, not
  the exact Qt hex values (those are in `timeline_panel.py` and `mscript_graph.py`).
- Module names, versions and source paths in the Modules table are left empty:
  they came from discovery at run time and are not in the Qt source.
- The voice-mode picker itself lived in the Chat tab, which is not part of this
  set, so only the settings of the two modes are shown.
- The bitmap editor and the performance monitor are referred to but not drawn;
  their source is not part of this set.
- The television in the players mockup is an outline drawn in CSS, not the
  original skin image.
