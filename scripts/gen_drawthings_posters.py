import base64
import json
import os
import subprocess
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
        "name": "train.webp",
        "width": 768,
        "height": 512,
        "steps": STEPS,
        "prompt": (
            "editorial architectural photography of a Seoul Metro Line 2 elevated silver and green subway train "
            "crossing a concrete viaduct near Seongsu station at golden hour sunset, warm sunlight, crisp sky, "
            "photorealistic, ultra detailed, no text, no watermark"
        ),
        "negative_prompt": "text, watermark, logo, blurry, deformed, cartoon, anime, Japanese kanji, torii, Mount Fuji",
    },
    {
        "name": "ramen.webp",
        "width": 768,
        "height": 448,
        "steps": STEPS,
        "prompt": (
            "close-up food photography of a steaming bowl of Korean traditional clear beef broth noodles with sliced brisket, "
            "green onions, and soft-boiled egg on a dark walnut wooden table inside a cozy red-brick Seongsu-dong restaurant, "
            "moody warm side lighting, shallow depth of field, photorealistic, no text"
        ),
        "negative_prompt": "text, watermark, logo, spoon floating, deformed, plastic, cartoon, anime",
    },
    {
        "name": "seongsu_brick.webp",
        "width": 512,
        "height": 704,
        "steps": STEPS,
        "prompt": (
            "architectural street photography of Seongsu-dong Yeonmujang-gil alley in Seoul, renovated vintage red brick factory cafe, "
            "large steel-frame windows, warm afternoon sunlight casting long shadows, potted olive trees, calm stylish mood, photorealistic, no text"
        ),
        "negative_prompt": "text, signboard text, watermark, logo, distorted buildings, cartoon, anime, crowd",
    },
]


def save_webp(png_bytes: bytes, dest: Path) -> None:
    tmp_png = dest.with_suffix(".tmp.png")
    tmp_png.write_bytes(png_bytes)
    try:
        subprocess.run(
            ["cwebp", "-q", "85", str(tmp_png), "-o", str(dest)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        tmp_png.unlink(missing_ok=True)
        return
    except Exception:
        pass
    try:
        from PIL import Image

        with Image.open(tmp_png) as im:
            im.convert("RGB").save(dest, "WEBP", quality=85)
        tmp_png.unlink(missing_ok=True)
        return
    except Exception:
        pass
    fallback = dest.with_suffix(".png")
    tmp_png.replace(fallback)
    print(f"WARN: cwebp/Pillow not found, saved PNG instead: {fallback}")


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
            print("Draw Things returned empty images! Full response keys:", list(data.keys()))
            print("Response body:", json.dumps(data, ensure_ascii=False)[:1000])
            raise RuntimeError(
                "Draw Things가 빈 이미지를 반환했어. Draw Things 앱에서 모델이 선택/로드돼 있는지, 해상도가 맞는지 확인해줘!"
            )
        b64 = images[0].split(",", 1)[-1]
        out_path = OUT_DIR / job["name"]
        save_webp(base64.b64decode(b64), out_path)
        size_kb = os.path.getsize(out_path) / 1024 if out_path.exists() else 0
        print(f"Saved {out_path} ({size_kb:.1f} KB, {time.time() - t0:.1f}s)")
    print("All Draw Things posters generated!")


if __name__ == "__main__":
    main()
