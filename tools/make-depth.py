"""장면 사진의 깊이 지도(depth map) 만들기 — Depth Anything V2 Small

public/z-day/scenes/ 의 *.webp (이름이 -depth 로 끝나는 파일 제외) 마다
같은 폴더에 <원래 이름>-depth.webp 를 만든다.
  - 흑백, 원본과 같은 크기, 가까운 곳이 흰색
  - WebP 무손실로 저장, 100KB 를 넘으면 100KB 이하가 될 때까지 품질을 낮춰 가며 손실 압축
  - 이미 -depth 파일이 있으면 건너뜀 (사진을 바꿨다면 그 -depth 파일을 지우고 다시 실행)

모델: onnx-community/depth-anything-v2-small
      (Depth Anything V2 Small 을 ONNX 로 변환한 것, Apache-2.0)
      처음 실행할 때 Hugging Face 캐시(~/.cache/huggingface)로 내려받는다. 저장소에는 넣지 않는다.

준비: python -m pip install onnxruntime numpy pillow huggingface_hub
실행: python tools/make-depth.py
"""

import os
import sys
from pathlib import Path

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")  # Windows 캐시 경고 끄기

try:
    import numpy as np
    import onnxruntime as ort
    from huggingface_hub import hf_hub_download
    from PIL import Image, ImageOps
except ImportError as e:
    print(f"필요한 패키지가 없습니다: {e.name}")
    print("설치: python -m pip install onnxruntime numpy pillow huggingface_hub")
    sys.exit(1)

SCENES_DIR = Path(__file__).resolve().parent.parent / "public" / "z-day" / "scenes"
SUFFIX = "-depth"

MODEL_REPO = "onnx-community/depth-anything-v2-small"
MODEL_FILE = "onnx/model.onnx"

# 모델 입력 전처리 (모델의 preprocessor_config.json 과 같음)
INPUT_SIZE = 518  # 기준 크기. 가로세로 비율은 유지
MULTIPLE = 14     # 입력 가로·세로는 14의 배수
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)

MAX_BYTES = 100 * 1000  # 100KB
QUALITIES = (90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30)


def model_input_size(width, height):
    """원본 비율을 유지하면서 기준 크기에 가깝게, 14의 배수로 (가로, 세로)."""
    scale_w = INPUT_SIZE / width
    scale_h = INPUT_SIZE / height
    # 덜 바뀌는 쪽에 맞춤
    scale = scale_w if abs(1 - scale_w) < abs(1 - scale_h) else scale_h

    def to_multiple(v):
        return max(MULTIPLE, int(round(v / MULTIPLE)) * MULTIPLE)

    return to_multiple(width * scale), to_multiple(height * scale)


def estimate_depth(session, img):
    """RGB 사진 → 원본 크기의 흑백 깊이 지도 (가까울수록 흰색)."""
    w, h = img.size
    x = np.asarray(img.resize(model_input_size(w, h), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0
    x = ((x - MEAN) / STD).transpose(2, 0, 1)[np.newaxis].astype(np.float32)

    pred = session.run(None, {session.get_inputs()[0].name: x})[0]
    pred = pred.reshape(pred.shape[-2:]).astype(np.float32)  # 클수록 가까움 (상대 깊이)

    depth = np.asarray(Image.fromarray(pred).resize((w, h), Image.Resampling.BICUBIC))
    lo, hi = float(depth.min()), float(depth.max())
    depth = (depth - lo) / max(hi - lo, 1e-6)
    return Image.fromarray(np.clip(depth * 255 + 0.5, 0, 255).astype(np.uint8))


def save_under_limit(img, path):
    """WebP 로 저장: 먼저 무손실, 100KB 를 넘으면 품질을 낮춰 가며 손실 압축. (방식, 바이트) 반환."""
    tmp = path.with_name(path.stem + ".tmp.webp")
    img.save(tmp, "WEBP", lossless=True, method=6)
    size = tmp.stat().st_size
    how = "무손실"
    if size > MAX_BYTES:
        for quality in QUALITIES:
            img.save(tmp, "WEBP", quality=quality, method=6)
            size = tmp.stat().st_size
            how = f"품질 {quality}"
            if size <= MAX_BYTES:
                break
    os.replace(tmp, path)
    return how, size


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")
    if not SCENES_DIR.is_dir():
        print(f"사진 폴더가 없습니다: {SCENES_DIR}")
        sys.exit(1)

    photos = sorted(p for p in SCENES_DIR.glob("*.webp")
                    if not p.stem.endswith(SUFFIX) and not p.stem.endswith(".tmp"))
    todo = []
    for photo in photos:
        out = photo.with_name(photo.stem + SUFFIX + ".webp")
        if out.exists():
            print(f"건너뜀  {out.name} (이미 있음)")
        else:
            todo.append((photo, out))
    if not todo:
        print("새로 만들 깊이 지도가 없습니다.")
        return

    print(f"모델 준비: {MODEL_REPO} (처음에는 약 100MB 내려받음)")
    options = ort.SessionOptions()
    options.log_severity_level = 3
    session = ort.InferenceSession(hf_hub_download(MODEL_REPO, MODEL_FILE), options,
                                   providers=["CPUExecutionProvider"])

    over = []
    for photo, out in todo:
        img = ImageOps.exif_transpose(Image.open(photo)).convert("RGB")
        how, size = save_under_limit(estimate_depth(session, img), out)
        note = "" if size <= MAX_BYTES else "  <- 100KB 초과"
        print(f"만듦    {out.name}  {img.width}x{img.height}  {size / 1000:.1f}KB ({how}){note}")
        if size > MAX_BYTES:
            over.append(out.name)

    print(f"완료: {len(todo)}개 만듦")
    if over:
        print("100KB 를 넘은 파일: " + ", ".join(over))
        sys.exit(1)


if __name__ == "__main__":
    main()
