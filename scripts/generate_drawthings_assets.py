#!/usr/bin/env python3
"""
Generate 1980s / 2000s Seongsu Station textures & vintage posters via local Draw Things HTTP API.
Enable API Server inside Draw Things settings first.

Usage:
  python3 scripts/generate_drawthings_assets.py
  python3 scripts/generate_drawthings_assets.py --print-prompts
  python3 scripts/generate_drawthings_assets.py --sync-manifest
"""

from __future__ import annotations

import argparse
import base64
import http.client
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "public" / "station" / "era-assets.json"

ASSETS = [
    {
        "era": "era1980",
        "key": "brickFacade",
        "filename": "brick-workshop.png",
        "width": 512,
        "height": 512,
        "prompt": (
            "flat orthographic architectural texture, 1980s Seoul Seongsu-dong weathered red brick "
            "workshop building facade, running bond brickwork, concrete floor lintel bands, dark steel "
            "divided-pane industrial windows with subtle warm interior glow, faint rain grime near ground, "
            "no perspective distortion, game texture, photorealistic, high detail"
        ),
        "negative": "perspective, angled view, modern glass tower, neon sign, people, cars, watermark, blurry",
    },
    {
        "era": "era1980",
        "key": "concreteFacade",
        "filename": "concrete-factory.png",
        "width": 512,
        "height": 512,
        "prompt": (
            "flat orthographic architectural texture, 1980s South Korea pebble-dash concrete slab "
            "industrial factory facade, weathered gray plaster wall, clerestory steel factory windows, "
            "old corrugated metal roll-up shutter on ground floor, subtle rust stains and formwork seams, "
            "no perspective distortion, game texture, photorealistic"
        ),
        "negative": "perspective, angled view, modern architecture, neon, people, text, watermark, blurry",
    },
    {
        "era": "era1980",
        "key": "posterOpening",
        "filename": "poster-1980-opening.png",
        "width": 512,
        "height": 768,
        "prompt": (
            "vintage 1980 Korean transit commemorative poster artwork, minimalist retro graphic design, "
            "classic dark forest green elevated subway train crossing Han River at warm golden sunset, "
            "aged matte off-white paper grain, subtle ink print misregistration, nostalgic Seoul 1980 aesthetic, "
            "no text, no letters"
        ),
        "negative": "modern train, text, letters, gibberish, watermark, photorealistic photo border, neon",
    },
    {
        "era": "era1980",
        "key": "posterSafety",
        "filename": "poster-1980-safety.png",
        "width": 512,
        "height": 768,
        "prompt": (
            "1980s retro Korean public transit safety poster illustration, warm ochre yellow and deep "
            "forest green flat screenprint palette, stylized geometric commuter silhouette on station platform "
            "behind yellow line, aged paper texture, vintage civic poster aesthetic, no text, no letters"
        ),
        "negative": "text, letters, gibberish, modern smartphone, neon, anime, watermark, 3d render",
    },
    {
        "era": "era1980",
        "key": "posterFilm",
        "filename": "poster-1980-film.png",
        "width": 512,
        "height": 768,
        "prompt": (
            "vintage 1980 Korean cultural theater wall poster painting, warm sepia and muted crimson tones, "
            "moody streetlamp evening alley in old Seoul, hand-painted gouache texture, aged paper folds, "
            "nostalgic analog aesthetic, no text, no letters"
        ),
        "negative": "text, letters, watermark, modern cars, neon, blurry, low quality",
    },
    {
        "era": "era2000",
        "key": "shutter",
        "filename": "shutter-weathered.png",
        "width": 512,
        "height": 512,
        "prompt": (
            "flat orthographic texture of weathered year 2000 galvanized steel corrugated roll-up "
            "factory shutter door, horizontal metal slats, subtle lower rust and street dust gradient, "
            "photorealistic PBR albedo texture, no perspective"
        ),
        "negative": "perspective, graffiti, text, people, neon, watermark, blurry",
    },
    {
        "era": "era2000",
        "key": "posterMillennium",
        "filename": "poster-2000-millennium.png",
        "width": 512,
        "height": 768,
        "prompt": (
            "year 2000 Y2K Korean subway transit poster background graphic, clean geometric transit lines "
            "in green blue orange on cool off-white matte paper, subtle halftone print grain, early 2000s "
            "graphic design aesthetic, no text, no letters"
        ),
        "negative": "text, letters, gibberish, futuristic cyberpunk neon, watermark, blurry",
    },
    {
        "era": "era1980",
        "key": "plasterFacade",
        "filename": "plaster-shophouse-1980.png",
        "width": 512,
        "height": 512,
        "prompt": (
            "flat orthographic architectural texture, 1980s Seoul old two-story neighborhood shop-house facade, "
            "weathered cream ivory lime plaster wall, aged dark wood window frames, faded brown metal roll-up "
            "door on ground floor, subtle rain streaks and patina, no perspective distortion, game texture"
        ),
        "negative": "perspective, angled view, modern building, glass curtain wall, neon, people, text, watermark",
    },
    {
        "era": "era1980",
        "key": "tileFacade",
        "filename": "tile-shophouse-1980.png",
        "width": 512,
        "height": 512,
        "prompt": (
            "flat orthographic architectural texture, 1980s Korean retro small ceramic tile shopfront facade, "
            "muted dark sage green square exterior tiles with weathered gray grout, narrow steel-framed "
            "second floor windows, lower corrugated shutter door, realistic surface wear, no perspective"
        ),
        "negative": "perspective, modern cafe, neon, text, watermark, people, blurry",
    },
]


def generate_one(host: str, port: int, asset: dict, steps: int, cfg: float) -> pathlib.Path:
    out_dir = ROOT / "public" / "station" / asset["era"]
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / asset["filename"]

    payload = json.dumps({
        "prompt": asset["prompt"],
        "negative_prompt": asset["negative"],
        "width": asset["width"],
        "height": asset["height"],
        "steps": steps,
        "cfg_scale": cfg,
    })
    conn = http.client.HTTPConnection(host, port, timeout=300)
    try:
        conn.request("POST", "/sdapi/v1/txt2img", body=payload, headers={"Content-Type": "application/json"})
        resp = conn.getresponse()
        body = resp.read().decode("utf-8")
        if resp.status >= 400:
            raise RuntimeError(f"HTTP {resp.status}: {body[:200]}")
        data = json.loads(body)
    finally:
        conn.close()

    images = data.get("images") or []
    if not images:
        raise RuntimeError(f"No image returned for {asset['filename']}")
    raw = base64.b64decode(images[0].split(",", 1)[-1])
    out_path.write_bytes(raw)
    return out_path


def write_manifest():
    manifest: dict[str, dict[str, str]] = {"era1980": {}, "era2000": {}}
    for asset in ASSETS:
        p = ROOT / "public" / "station" / asset["era"] / asset["filename"]
        if p.exists():
            rel = f"station/{asset['era']}/{asset['filename']}"
            manifest[asset["era"]][asset["key"]] = rel
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"[manifest] Updated {MANIFEST_PATH}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="localhost", help="Draw Things API host")
    parser.add_argument("--port", type=int, default=7860, help="Draw Things API port")
    parser.add_argument("--steps", type=int, default=20, help="Sampling steps")
    parser.add_argument("--cfg", type=float, default=6.5, help="CFG scale")
    parser.add_argument("--print-prompts", action="store_true", help="Print prompts only without calling API")
    parser.add_argument("--sync-manifest", action="store_true", help="Only rescan existing files and update manifest")
    args = parser.parse_args()

    if args.sync_manifest:
        write_manifest()
        return

    if args.print_prompts:
        for a in ASSETS:
            print(f"\n=== {a['era']}/{a['filename']} ({a['width']}x{a['height']}) ===")
            print(f"Prompt:   {a['prompt']}")
            print(f"Negative: {a['negative']}")
        print("\nAfter saving files manually under public/station/era1980 & era2000, run:")
        print("  python3 scripts/generate_drawthings_assets.py --sync-manifest")
        return

    for asset in ASSETS:
        print(f"[gen] {asset['era']}/{asset['filename']} ...")
        try:
            out = generate_one(args.host, args.port, asset, args.steps, args.cfg)
            print(f"  -> saved {out}")
        except OSError as exc:
            print(f"[error] Could not connect to Draw Things API at {args.host}:{args.port}: {exc}", file=sys.stderr)
            print("Enable HTTP API Server in Draw Things or run with --print-prompts.", file=sys.stderr)
            sys.exit(1)

    write_manifest()


if __name__ == "__main__":
    main()
