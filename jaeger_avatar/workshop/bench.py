"""The bench: looks opened as bodies by the animation module, side by side, and the commands sent to them.

It is Jaeger Agent's own virtual players (jaeger_agent.ui.players) over this repository's packs, so a look on the
bench is opened, drawn and commanded exactly as it is in the app and on a robot. `all_` sends one command to every
look on the bench: the way to see how the same feeling, glance or open mouth reads on each of them at once.
"""
from jaeger_agent.ui.players import PlayerError, Players
from jaeger_agent.ui.robot.library import Library

OPS = {"emotion", "reaction", "act", "gaze", "speaking", "jaw", "stop"}   # avatar-control/v1, as a body takes it


class Bench:
    def __init__(self, root, most=4):
        self.players = Players(Library(root), most=most)

    def open(self, look, size=256):
        return self.players.open(look, size=size)

    def list(self):
        return self.players.list()

    def control(self, key, op, value=None):
        if op not in OPS:
            raise PlayerError(f"A body is told one of: {', '.join(sorted(OPS))}")
        return self.players.control(key, op, value)

    def all_(self, op, value=None):
        """The same command to every look. Each answers for itself: one that cannot do it says so, the others still do."""
        return {row["id"]: self.control(row["id"], op, value) for row in self.list()}

    def close(self, key):
        self.players.close(key)

    def close_all(self):
        self.players.close_all()
