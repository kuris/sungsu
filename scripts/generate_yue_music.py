#!/usr/bin/env python3
"""Generate Seongsu Station era BGM loops using the locally installed YuE Studio worker."""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "audio"
YUE_OUT = ROOT / "scripts" / "yue_out"
MANIFEST = OUT_DIR / "manifest.json"

WORKER = Path("/Users/mywellplus_release/Library/Application Support/YuE Studio/src/tools/yue2_worker.py")
PYTHON = Path("/Users/mywellplus_release/Library/Application Support/YuE Studio/env/bin/python")

TRACKS = [
    {
        "era": "1980",
        "title": "seongsu_1980_opening",
        "seed": 19801031,
        "duration": 42,
        "style": (
            "instrumental, ambient, 1980s korean analog synth, warm tape saturation, "
            "gentle Rhodes electric piano, nostalgic Seoul sunset station mood, slow tempo 72 bpm, "
            "no vocals, no speech"
        ),
    },
    {
        "era": "2000",
        "title": "seongsu_2000_industrial",
        "seed": 20000101,
        "duration": 42,
        "style": (
            "instrumental, lo-fi chillhop, year 2000 Seoul urban evening, muted electric guitar, "
            "warm Rhodes chords, subtle vinyl crackle, calm nostalgic groove, 80 bpm, "
            "no vocals, no speech"
        ),
    },
    {
        "era": "2026",
        "title": "seongsu_2026_sunset",
        "seed": 20261217,
        "duration": 42,
        "style": (
            "instrumental, ambient post-rock, modern golden hour minimalist piano, "
            "airy analog pad, serene twilight station atmosphere, 70 bpm, no vocals, no speech"
        ),
    },
    {
        "era": "2126",
        "title": "seongsu_2126_reclaimed",
        "seed": 21260715,
        "duration": 42,
        "style": (
            "instrumental, atmospheric ambient, ethereal glass pad, distant water resonance, "
            "sparse celesta notes, melancholic hopeful nature reclamation, 60 bpm, no vocals, no speech"
        ),
    },
]


def sync_manifest() -> None:
    manifest: dict[str, str] = {}
    for era in ("1980", "2000", "2026", "2126"):
        for ext in ("mp3", "ogg", "wav", "m4a"):
            name = f"bgm-{era}.{ext}"
            if (OUT_DIR / name).exists():
                manifest[era] = f"audio/{name}"
                break
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"[manifest] Updated {MANIFEST}: {manifest}", flush=True)


def main() -> None:
    if "--sync-manifest" in sys.argv:
        sync_manifest()
        return

    if "--print-prompts" in sys.argv:
        for t in TRACKS:
            print(f"\n=== bgm-{t['era']}.mp3 ({t['duration']}s) ===")
            print(f"Style: {t['style']}")
        return

    if not WORKER.exists() or not PYTHON.exists():
        print(f"[error] YuE Studio worker not found at: {WORKER}", file=sys.stderr)
        sys.exit(1)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    YUE_OUT.mkdir(parents=True, exist_ok=True)

    pending = [t for t in TRACKS if not ((OUT_DIR / f"bgm-{t['era']}.mp3").exists() and (OUT_DIR / f"bgm-{t['era']}.mp3").stat().st_size > 1000)]
    if not pending:
        print("All era BGM tracks already generated.")
        sync_manifest()
        return

    env = os.environ.copy()
    env["YUE2_OUTPUT_DIR"] = str(YUE_OUT)
    env["HF_HUB_OFFLINE"] = "1"

    proc = subprocess.Popen(
        [str(PYTHON), "-u", str(WORKER)],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        env=env,
    )
    try:
        assert proc.stdout and proc.stdin
        for line in proc.stdout:
            print(line.rstrip(), flush=True)
            try:
                event = json.loads(line)
            except json.JSONDecodeError:
                continue
            if event.get("event") == "ready":
                break

        for t in pending:
            dest = OUT_DIR / f"bgm-{t['era']}.mp3"
            print(f"\n[YuE] Generating {dest.name} ...", flush=True)
            req = {
                "cmd": "generate",
                "title": t["title"],
                "seed": t["seed"],
                "style": t["style"],
                "lyrics": "[instrumental]\n[outro]\n",
                "instrumental": True,
                "cot": "off",
                "quality": "draft",
                "engines": "gpu+ane",
                "draft_steps": 8,
                "max_tokens": 900,
            }
            proc.stdin.write(json.dumps(req) + "\n")
            proc.stdin.flush()

            song: Path | None = None
            for line in proc.stdout:
                if not line.startswith('{"event": "progress"'):
                    print(line.rstrip(), flush=True)
                try:
                    event = json.loads(line)
                except json.JSONDecodeError:
                    continue
                if event.get("event") == "song":
                    song = Path(event["path"])
                    if song.is_dir():
                        song = song / "audio.flac"
                elif event.get("event") == "idle":
                    break

            if not song or not song.exists():
                print(f"[warn] YuE did not produce audio for {t['era']}", flush=True)
                continue

            dur = t["duration"]
            subprocess.run(
                [
                    "ffmpeg", "-y", "-i", str(song), "-t", str(dur),
                    "-af", f"afade=t=in:st=0:d=1.2,afade=t=out:st={dur-2}:d=2,loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ar", "44100", "-ac", "2", "-b:a", "128k", str(dest),
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            print(f"[OK] {dest} ({dest.stat().st_size} bytes)", flush=True)
    finally:
        if proc.poll() is None and proc.stdin:
            proc.stdin.write(json.dumps({"cmd": "quit"}) + "\n")
            proc.stdin.flush()
            proc.wait(timeout=30)

    sync_manifest()


if __name__ == "__main__":
    main()
