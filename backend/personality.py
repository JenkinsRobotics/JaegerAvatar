"""Her personality dials: the expression traits of the character the agent wears, each where her pack puts it, and
where the person at the controls has turned it.

    GET  /api/personality                 {pack, profile, applied, each_turn, manner, dials: [{name, own, value, low, high}]}
    POST /api/personality {dial, value}   turn one dial (0 to 1); value null gives the pack's own back. Same reply.

`own` is the pack's value and `value` where it stands now. `low` and `high` are what the dial asks of her toward each
end; near the middle a dial says nothing. `manner` is what she is told: one rule for each dial near an end (the Agent's
own wording, jaeger_agent.body.character.MANNER, the same the Studio used). `applied` is false while the agent is not
playing this character (Settings, avatar: apply persona), and then nothing is told.

A turned dial is a choice made while she is on stage, not a change to her pack: it is kept in the state folder
(personality.json, {"<pack>/<profile>": {dial: value}}), never in the pack, and it grants nothing.

How it reaches the agent. With the voice engine running (`each_turn`), her manner is said with each turn
(engine.manner), so a dial turned changes her next reply in the same conversation and nothing is read again; her
prompt then carries no manner of its own to contradict it. Without the voice engine the manner is in her system
prompt, and a dial turned restarts the agent's runtime so the prompt is rebuilt.

install() must run once at startup, before the agent starts.

ponytail: operator_runtime._start_runtime and avatar_selection.manner are internal names of jaeger_agent, wrapped
because the Agent has no setting for "words added to the character's prompt" (agent.system_prompt is the person's own
standing prompt, and the pack's manner is appended after it). Operator.root, .engine, .runtime and engine.manner are
leaned on too. An Agent update that renames them breaks install() at startup. Move to a setting when the Agent has one.
"""
import json
import threading
from pathlib import Path

import yaml
from jaeger_agent.body.character import MANNER, dial, dials, manner

FILE = "personality.json"
LOCK = threading.Lock()


def worn(avatar):
    """("<pack>/<profile>", the character sheet) of the avatar in the agent's settings; an empty sheet when it names none."""
    document = yaml.safe_load((Path(avatar.library_dir).expanduser() / avatar.pack / "avatar.yaml").read_text()) or {}
    profile = avatar.profile or document.get("default_profile") or ""
    sheet = ((document.get("profiles") or {}).get(profile) or {}).get("character")
    return f"{avatar.pack}/{profile}", sheet if isinstance(sheet, dict) else {}


def expression(sheet):
    """Her dials: the pack's expression traits that have a manner to say."""
    traits = sheet.get("traits") if isinstance(sheet.get("traits"), dict) else {}
    return {k: v for k, v in dials(traits.get("expression")).items() if k in MANNER}


def turned(sheet, changes):
    """The sheet with some of its dials turned. Only dials the pack has can be turned."""
    own = expression(sheet)
    known = {k: dial(v) for k, v in (changes if isinstance(changes, dict) else {}).items() if k in own and dial(v) is not None}
    return {**sheet, "traits": {**sheet["traits"], "expression": {**sheet["traits"]["expression"], **known}}} if known else sheet


def saved(root):
    try:
        data = json.loads((Path(root) / FILE).read_text())
    except (OSError, ValueError):
        return {}
    return data if isinstance(data, dict) else {}


def state(operator):
    key, sheet = worn(operator.settings.avatar)
    own, now = expression(sheet), turned(sheet, saved(operator.root).get(key))
    return {"pack": key.split("/")[0], "profile": key.split("/")[1], "applied": bool(operator.settings.avatar.apply_persona),
            "each_turn": operator.engine is not None, "manner": manner(now),
            "dials": [{"name": k, "own": v, "value": expression(now)[k], "low": MANNER[k][0], "high": MANNER[k][1]} for k, v in own.items()]}


def turn(operator, name, value):
    key, sheet = worn(operator.settings.avatar)
    if name not in expression(sheet):
        raise ValueError("This character has no such dial.")
    if value is not None and dial(value) is None:
        raise ValueError("A dial is a number from 0 to 1.")
    with LOCK:
        everyone = saved(operator.root)
        mine = {k: v for k, v in (everyone.get(key) or {}).items() if k != name}
        if value is not None:
            mine[name] = dial(value)
        everyone[key] = mine
        if not mine:
            del everyone[key]
        path = Path(operator.root) / FILE
        path.with_suffix(".tmp").write_text(json.dumps(everyone, indent=2))
        path.with_suffix(".tmp").replace(path)


def tell(operator):
    """The agent that is running now is told her manner. Returns why it could not be, or ''."""
    if not operator.settings.avatar.apply_persona:
        return ""
    if operator.engine is not None:
        operator.engine.manner = state(operator)["manner"]      # from her next reply on
    elif operator.runtime is not None:
        try:
            operator.start()                                    # no voice engine: her prompt is rebuilt
        except RuntimeError as exc:                             # she is busy; the dial is kept and is hers at the next start
            return str(exc)
    return ""


def install():
    from jaeger_agent.ui import avatar_selection, operator_runtime
    start, own = operator_runtime._start_runtime, avatar_selection.manner

    def _start_runtime(self, **options):
        how = None
        if self.settings.avatar.apply_persona:
            try:
                how = state(self)["manner"]
            except (OSError, ValueError, yaml.YAMLError):       # the Agent's own start says what is wrong with the pack
                pass
        each_turn = self.settings.voice.enabled and options.get("with_voice", True)
        if how is not None:
            avatar_selection.manner = lambda sheet: "" if each_turn else how
        try:
            start(self, **options)
        finally:
            avatar_selection.manner = own
        if how is not None and self.engine is not None:
            self.engine.manner = how
    operator_runtime._start_runtime = _start_runtime


def answer(app, method, path, body):
    if path != "/api/personality":
        return None
    operator = getattr(app, "operator", None)
    if operator is None:
        return 404, {"error": "No agent is running here."}
    try:
        if method == "POST":
            turn(operator, body.get("dial"), body.get("value"))
            return 200, {**state(operator), "waiting": tell(operator)}
        return 200, {**state(operator), "waiting": ""}
    except (OSError, ValueError, yaml.YAMLError) as exc:
        return 400, {"error": str(exc)}
