"""First start on Jaeger Agent Omni (./run.sh --omni): the settings Omni needs, in its own state folder.

Omni is the standard Agent service with another runtime, so it reads the same operator.json. Its model, its hearing
model and its always-on microphone differ from the standard Agent's; everything else (the avatar pack, the look, the
app's appearance) is carried over from the standard state folder beside it, so the same avatar is on stage.
The values are the ones Omni's own launcher writes (jaeger_omni_v2/ui/__main__.py); a change there is made here too.
"""
import json
from pathlib import Path

OMNI = {"agent": {"provider": "omni-mlx", "model": "Omni Gemma 4 E4B · MLX 4-bit", "model_path": "", "max_tokens": 256},
        "voice": {"enabled": True, "hearing": "large-v3-turbo", "audio_mode": "structured", "barge_mode": "stop",
                  "microphone_enabled": True, "vision_enabled": True,
                  "expression_cues": True}}     # this app is the avatar: she shows a feeling or a gesture as she speaks


def seed(state: Path) -> bool:
    """Write operator.json in ``state`` when it has none. True when it wrote one."""
    target = state / "operator.json"
    if target.exists():
        return False
    try:
        settings = json.loads((state.parent / "agent/operator.json").read_text())
    except (OSError, ValueError):
        settings = {}                        # no standard state yet: the Agent's defaults fill the rest
    for section, values in OMNI.items():
        settings[section] = {**(settings.get(section) if isinstance(settings.get(section), dict) else {}), **values}
    state.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(settings, indent=2))
    return True
