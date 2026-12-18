import base64
import json
import os
import time
import urllib.request
from pathlib import Path

HOST = os.environ.get("DT_HOST", "localhost")
PORT = os.environ.get("DT_PORT", "7860")
STEPS = int(os.environ.get("DT_STEPS", "8"))
API_URL = f"http://{HOST}:{PORT}/sdapi/v1/txt2img"
OUT_DIR = Path("/Users/mywellplus_release/Desktop/sungsu/seongsu-platform/public/station")
OUT_DIR.mkdir(parents=True, exist_ok=True)

JOBS = [
    {
        "name": "achasan_panorama.png",
        "width": 1024,
        "height": 384,
        "steps": STEPS,
        "prompt": (
            "ultra wide panoramic landscape photograph of Seoul Achasan and Yongmasan mountain range at golden hour sunset, "
            "layered granite cliff ridges covered in dense Korean pine trees and autumn foliage, atmospheric blue-gold valley mist, "
            "soft clean warm sky above the ridge line, crisp natural realism, seamless horizon composition, no buildings in foreground, no text"
        ),
        "negative_prompt": (
            "text, watermark, logo, cartoon, anime, painting, illustration, low poly, flat polygon, "
            "Mount Fuji, snow peak, skyscrapers, foreground cars, frame, border, dark vignetting"
        ),
    },
    {
        "name": "seoul_1980_skyline.png",
        "width": 1024,
        "height": 384,
        "steps": STEPS,
        "prompt": (
            "wide panoramic photograph of 1980s Seoul Seongsu-dong low-rise urban skyline at warm sunset, "
            "vintage flat concrete rooftops, weathered brick workshops, scattered thin brick factory chimneys, "
            "soft golden atmospheric haze, wooded hills and Namsan ridge far in the distance, authentic Kodak film photography look, no text"
        ),
        "negative_prompt": (
            "text, watermark, logo, modern glass skyscraper, Lotte World Tower, neon cyberpunk, cartoon, anime, "
            "low poly, flat polygon, frame, border, distorted horizon"
        ),
    },
]


def main() -> None:
    for job in JOBS:
        t0 = time.time()
        print(f"Generating {job['name']} ({job['width']}x{job['height']}, {job['steps']} steps) ...")
        payload = {
            "prompt": job["prompt"],
            "negative_prompt": job["negative_prompt"],
            "width": job["width"],
            "height": job["height"],
            "steps": job["steps"],
            "batch_size": 1,
        }
        req = urllib.request.Request(
            API_URL,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=600) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        images = data.get("images") or []
        if not images:
            print("Draw Things returned empty images! Response keys:", list(data.keys()))
            raise RuntimeError(
                "Draw Things가 빈 이미지를 반환했어. 앱에서 모델이 선택/로드돼 있는지 확인해줘!"
            )
        b64 = images[0].split(",", 1)[-1]
        out_path = OUT_DIR / job["name"]
        out_path.write_bytes(base64.b64decode(b64))
        size_kb = out_path.stat().st_size / 1024
        print(f"Saved {out_path} ({size_kb:.1f} KB, {time.time() - t0:.1f}s)")
    print("All Draw Things backdrop assets generated!")


if __name__ == "__main__":
    main()
