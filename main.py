#!/usr/bin/env python3
"""Jaeger Avatar. `python3 main.py` is `./run.sh`: Jaeger Agent in an avatar from avatars/, on the shared screen.

`python3 main.py --studio` is the pack workshop (the Studio pages for making, comparing and checking packs).
The environments are made on first run. Flags are run.sh's.
"""
import os
import sys

os.execv('/bin/sh', ['/bin/sh', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'run.sh'), *sys.argv[1:]])
