#!/usr/bin/env python3
"""
Sketchfab semi-realistic female NPC (.glb) batch downloader for Seongsu Station.
Usage:
  export SKETCHFAB_TOKEN="your_sketchfab_api_token"
  python3 scripts/download_sketchfab_npcs.py 20
"""
from __future__ import annotations
import getpass
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Optional

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "npcs-real"
META_FILE = OUT_DIR / ".sketchfab_downloaded.json"
MAX_BYTES = 22 * 1024 * 1024  # Safe buffer under Cloudflare Pages 25 MB limit
PER_QUERY_LIMIT = 8

QUERIES = [
    "asian woman dress rigged",
    "korean woman casual",
    "realistic woman outfit rigged",
    "business woman blazer",
    "stylish female character dress",
    "woman summer dress",
    "japanese woman casual",
    "fashion woman coat",
    "young woman street style",
    "office lady character",
    "casual female character rigged",
    "realistic female model dress",
]

SKIP_KEYWORDS = (
    "anime",
    "cartoon",
    "chibi",
    "vroid",
    "fortnite",
    "genshin",
    "pixel",
    "lowpoly",
    "low-poly",
    "monster",
    "zombie",
    "armor",
    "mech",
    "robot",
    "bust",
    "head only",
    "statue",
    "base mesh",
    "basemesh",
)


def api_json(url: str, token: Optional[str] = None) -> dict:
    headers = {"User-Agent": "SeongsuStationNPCFetcher/1.0"}
    if token:
        headers["Authorization"] = f"Token {token}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def slugify(text: str) -> str:
    s = text.lower().strip()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")[:48] or "character"


def load_seen() -> set[str]:
    if META_FILE.exists():
        try:
            data = json.loads(META_FILE.read_text(encoding="utf-8"))
            if isinstance(data, list):
                return set(data)
        except Exception:
            pass
    return set()


def save_seen(seen: set[str]) -> None:
    META_FILE.write_text(json.dumps(sorted(seen), indent=2), encoding="utf-8")


def load_token() -> str:
    env_tok = os.environ.get("SKETCHFAB_TOKEN", "").strip().strip('"').strip("'")
    if env_tok:
        return env_tok
    token_file = Path(__file__).resolve().parent.parent / ".sketchfab_token"
    if token_file.exists():
        raw = token_file.read_text(encoding="utf-8").strip()
        if raw.startswith("SKETCHFAB_TOKEN="):
            raw = raw.split("=", 1)[1].strip()
        tok = raw.strip().strip('"').strip("'")
        if tok:
            return tok
    return getpass.getpass("Sketchfab API Token (hidden input): ").strip().strip('"').strip("'")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    token = load_token()
    if not token:
        print("SKETCHFAB_TOKEN이 비어 있어 종료합니다.")
        sys.exit(1)

    target_count = 20
    if len(sys.argv) > 1:
        try:
            target_count = max(1, min(30, int(sys.argv[1])))
        except ValueError:
            pass

    seen = load_seen()
    candidates: list[dict] = []
    seen_now: set[str] = set()

    for only_animated in (True, False):
        if len(candidates) >= target_count * 2:
            break
        for q in QUERIES:
            if len(candidates) >= target_count * 2:
                break
            query_params = {
                "type": "models",
                "q": q,
                "downloadable": "true",
                "sort_by": "-likeCount",
                "count": 24,
            }
            if only_animated:
                query_params["animated"] = "true"
            params = urllib.parse.urlencode(query_params)
            url = f"https://api.sketchfab.com/v3/search?{params}"
            try:
                res = api_json(url, token=None)
            except Exception as e:
                print(f"[검색 실패] {q}: {e}")
                continue

            picked = 0
            for item in res.get("results", []):
                uid = item.get("uid", "")
                if not uid or uid in seen or uid in seen_now:
                    continue
                name = (item.get("name") or "").strip()
                low = name.lower()
                if any(k in low for k in SKIP_KEYWORDS):
                    continue
                faces = item.get("faceCount") or 0
                if faces and (faces < 2500 or faces > 350000):
                    continue
                candidates.append(item)
                seen_now.add(uid)
                picked += 1
                if picked >= PER_QUERY_LIMIT:
                    break

    if not candidates:
        print("새로 받을 수 있는 후보 모델을 찾지 못했습니다.")
        return

    print(f"후보 {len(candidates)}개 발견 -> 최대 {target_count}개 다운로드 시도 ({OUT_DIR})")
    downloaded: list[tuple[str, float]] = []

    for item in candidates:
        if len(downloaded) >= target_count:
            break
        uid = item["uid"]
        name = item.get("name", uid)
        fname = f"{slugify(name)}-{uid[:6]}.glb"
        out_path = OUT_DIR / fname
        if out_path.exists():
            seen.add(uid)
            continue

        try:
            dl_info = api_json(f"https://api.sketchfab.com/v3/models/{uid}/download", token=token)
        except urllib.error.HTTPError as e:
            if e.code == 401:
                print(f"[중단] HTTP 401 — SKETCHFAB_TOKEN이 유효하지 않거나 만료되었습니다.")
                break
            print(f"[건너뜀] {name} (HTTP {e.code})")
            continue
        except Exception as e:
            print(f"[건너뜀] {name} ({e})")
            continue

        glb_info = dl_info.get("glb")
        if not glb_info or not glb_info.get("url"):
            print(f"[건너뜀] {name} (GLB 없음)")
            continue

        size = glb_info.get("size") or 0
        if size and size > MAX_BYTES:
            print(f"[건너뜀] {name} ({size / 1024 / 1024:.1f} MB > 22 MB 제한)")
            continue

        dl_url = glb_info["url"]
        try:
            req = urllib.request.Request(dl_url, headers={"User-Agent": "SeongsuStationNPCFetcher/1.0"})
            with urllib.request.urlopen(req, timeout=90) as resp:
                data = resp.read()
            if len(data) > MAX_BYTES:
                print(f"[건너뜀] {name} (실제 크기 {len(data) / 1024 / 1024:.1f} MB > 22 MB)")
                continue
            out_path.write_bytes(data)
            seen.add(uid)
            save_seen(seen)
            mb = len(data) / 1024 / 1024
            downloaded.append((fname, mb))
            print(f"[완료] {fname} ({mb:.1f} MB) - {name}")
        except Exception as e:
            print(f"[다운로드 실패] {name}: {e}")

    print("\n=== 다운로드 완료 요약 ===")
    for fn, mb in downloaded:
        print(f"  - public/npcs-real/{fn} ({mb:.1f} MB)")
    if not downloaded:
        print("새로 다운로드된 파일이 없습니다.")


if __name__ == "__main__":
    main()
