#!/usr/bin/env python3
"""Turn a line-level LRC into a word-level (enhanced) LRC with WhisperX.

  pip install whisperx pyphen
  python scripts/lrc-words.py song.mp3 song.lrc -o song.enhanced.lrc

The lyrics are not re-transcribed: each line's existing timestamp becomes the
window the aligner works inside, so the wording stays exactly as written.

Line stamps are rewritten onto the first word of the line. Pass
--keep-line-times to keep the ones already in the file.

Accuracy on a dense mix comes mostly from aligning against an isolated vocal:

  demucs --two-stems=vocals song.mp3
  python scripts/lrc-words.py separated/htdemucs/song/vocals.wav song.lrc
"""

import argparse
import re
import sys

STAMP = re.compile(r"\[(\d+):(\d+(?:[.:]\d+)?)\]")

ENGLISH_MODEL = "WAV2VEC2_ASR_LARGE_LV60K_960H"


def clock(t):
    minutes = int(t // 60)
    return f"{minutes:02d}:{t - minutes * 60:05.2f}"


def parse_lrc(text):
    header, entries = [], []

    for raw in text.splitlines():
        stamps, cursor = [], 0
        while (match := STAMP.match(raw, cursor)) is not None:
            stamps.append(int(match[1]) * 60 + float(match[2].replace(":", ".")))
            cursor = match.end()

        if not stamps:
            if raw.strip():
                header.append(raw)
            continue

        body = raw[cursor:].strip()
        entries.extend((at, body) for at in stamps)

    entries.sort(key=lambda e: e[0])
    return header, entries


def spread(weights, t0, t1):
    total = sum(weights) or 1
    out, at = [], t0
    for weight in weights:
        out.append(at)
        at += (t1 - t0) * weight / total
    return out


def fill(times, words, start, end):
    """Replace None entries by interpolating between the known neighbours."""
    known = [i for i, t in enumerate(times) if t is not None]
    if not known:
        return spread([len(w) for w in words], start, end)

    out = list(times)
    gaps = [(-1, known[0])] + list(zip(known, known[1:])) + [(known[-1], len(times))]

    for lo, hi in gaps:
        span = range(lo + 1, hi)
        if not span:
            continue

        # The left anchor joins the spread so the gap opens after it, not on it.
        held = [lo] + list(span) if lo >= 0 else list(span)
        t0 = out[lo] if lo >= 0 else start
        t1 = out[hi] if hi < len(times) else end

        for i, at in zip(held, spread([len(words[i]) for i in held], t0, t1)):
            if i in span:
                out[i] = at

    return out


def syllables(word, start, end, dic):
    parts = dic.inserted(word, hyphen="\x00").split("\x00")
    if len(parts) < 2:
        return [(word, start)]
    times = spread([len(p) for p in parts], start, end)
    return list(zip(parts, times))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("lrc")
    ap.add_argument("-o", "--out", help="defaults to <lrc>.enhanced.lrc")
    ap.add_argument("--language", default="en")
    ap.add_argument("--device", default="cpu", help="cpu or cuda")
    ap.add_argument(
        "--align-model",
        help=f"wav2vec2 model to align with, English defaults to {ENGLISH_MODEL}",
    )
    ap.add_argument(
        "--syllables",
        action="store_true",
        help="split each word into syllables (needs pyphen)",
    )
    ap.add_argument(
        "--keep-line-times",
        action="store_true",
        help="keep your line stamps instead of moving them onto the first word",
    )
    ap.add_argument(
        "--offset",
        type=float,
        default=0.0,
        help="shift every stamp, negative fires earlier",
    )
    args = ap.parse_args()

    import whisperx

    header, entries = parse_lrc(open(args.lrc, encoding="utf-8").read())
    if not entries:
        sys.exit("no timestamped lines in that lrc")

    audio = whisperx.load_audio(args.audio)
    tail = len(audio) / 16000

    windows = []
    for i, (at, text) in enumerate(entries):
        if not text:
            continue
        end = max(entries[i + 1][0] if i + 1 < len(entries) else tail, at + 0.05)
        windows.append({"start": at, "end": min(end, tail), "text": text})

    align_model = args.align_model
    if not align_model and args.language == "en":
        align_model = ENGLISH_MODEL

    model, meta = whisperx.load_align_model(
        language_code=args.language, device=args.device, model_name=align_model
    )
    result = whisperx.align(
        windows, model, meta, audio, args.device, return_char_alignments=False
    )

    dic = None
    if args.syllables:
        import pyphen

        dic = pyphen.Pyphen(lang=args.language)

    out = list(header)

    floor = 0.0

    for window, segment in zip(windows, result["segments"]):
        stamp, close = window["start"], window["end"]
        words = window["text"].split()
        got = segment.get("words", [])
        times = (
            [w.get("start") for w in got]
            if len(got) == len(words)
            else [None] * len(words)
        )
        times = fill(times, words, stamp, close)

        for i, t in enumerate(times):
            times[i] = floor = max(t + args.offset, floor)

        tokens = []
        for i, (word, at) in enumerate(zip(words, times)):
            end = times[i + 1] if i + 1 < len(times) else close + args.offset
            pieces = syllables(word, at, end, dic) if dic else [(word, at)]
            for j, (text, t) in enumerate(pieces):
                tokens.append((text, t, j + 1 == len(pieces)))

        body = "".join(
            f"<{clock(at)}>{text}" + (" " if space and i + 1 < len(tokens) else "")
            for i, (text, at, space) in enumerate(tokens)
        )
        head = stamp + args.offset if args.keep_line_times else tokens[0][1]
        out.append(f"[{clock(max(head, 0.0))}]{body}")

    target = args.out or f"{args.lrc.rsplit('.', 1)[0]}.enhanced.lrc"
    open(target, "w", encoding="utf-8").write("\n".join(out) + "\n")
    print(f"{target}: {len(out) - len(header)} lines")


if __name__ == "__main__":
    main()
