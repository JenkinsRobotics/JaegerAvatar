"""The size a new install draws its avatar at: tall, and large enough to stay sharp in a view that fills its pane
(the Agent's own default is a 512 square). A size saved in Settings still wins."""
import jaeger_agent.ui.settings as settings


def apply(width=720, height=1280):
    for side, size in (("width", width), ("height", height)):
        settings.AvatarSettings.model_fields[side].default = size
    settings.AvatarSettings.model_rebuild(force=True)
