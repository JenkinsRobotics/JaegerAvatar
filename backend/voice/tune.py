"""A tune for any lyric: a pentatonic walk seeded by the words, with a long note at each phrase end.
The same tune the Studio page made (ui/studio/voice.js, walkTune), so a lyric sounds as it did there."""
import math
import re

SCALE = [0, 2, 4, 7, 9, 12, 14, 16]


def syllables(text):
    """[(the punctuation that ends the syllable's word, or '')] for each syllable, by spelling."""
    out = []
    for raw in text.lower().split():
        word = re.sub(r"[^a-z']", "", raw)
        if not word:
            continue
        if re.search(r"[^aeiouy]e$", word) and re.search(r"[aeiouy].*e$", word) and len(word) > 3:
            word = word[:-1]                     # a silent final e is no syllable
        parts = re.findall(r"[^aeiouy]*[aeiouy]+(?:[^aeiouy]+$)?", word) or [word]
        end = re.search(r"[.,!?;:…-]+$", raw)
        out += [""] * (len(parts) - 1) + [end.group(0) if end else ""]
    return out


def melody(text, bpm=112, root=330.0):
    """[{t, f, dur}]: when each syllable's note starts (seconds), its pitch (Hz) and how long it is held."""
    beat, notes, seed, degree, t, in_phrase = 60 / bpm, [], 7, 2, 0.0, 0
    for c in text:
        seed = (seed * 31 + ord(c)) & 0xFFFFFFFF
    marks = syllables(text)
    for i, punct in enumerate(marks):
        in_phrase += 1
        phrase_end = bool(re.search(r"[,.!?;\n]", punct)) or i == len(marks) - 1 or in_phrase >= 8
        seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF
        degree = max(0, min(len(SCALE) - 1, degree + math.floor((seed / 2 ** 32 - 0.45) * 4 + 0.5)))     # floor(x + .5): JavaScript's Math.round
        if phrase_end:
            seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF
            degree = 2 if seed / 2 ** 32 < 0.5 else 0
        dur = beat * (2 if phrase_end else 1 if i % 3 == 2 else 0.5)
        notes.append({"t": t, "f": root * 2 ** (SCALE[degree] / 12), "dur": dur})
        t += dur
        if phrase_end:
            in_phrase = 0
    return notes

