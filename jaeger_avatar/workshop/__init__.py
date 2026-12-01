"""The pack workshop: Jaeger Avatar's own tools for viewing, testing and editing avatar packs.

    ./run.sh --packs           (python -m jaeger_avatar.workshop, in the agent's environment)

Nothing here draws an avatar. Every look on the bench is a body opened by the animation module
(jaeger-module-animation), the same module Jaeger Agent plays packs with, and every command sent to it is
avatar-control/v1. A pack that plays here plays in Jaeger Agent, on Mochi and on a robot, because it is the same
code doing it. Packs are read and checked by that module's own pack reader for the same reason.

    packs_view.py   what is in the catalog, and what the reader says of each pack
    editing.py      avatar.yaml as text: checked by the reader before it replaces the file
    bench.py        looks opened as bodies, side by side, and the commands sent to them
    server.py       the loopback server and its routes
    web/            the pages
"""
