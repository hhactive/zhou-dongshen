"""Generate MP3 assets ahead of deployment; visitors never call a TTS service.

Install scripts/requirements-voice.txt in an isolated Python environment first.
Run from any directory. Existing audio files are retained for old browser caches.
"""
import argparse
import asyncio
import hashlib
import json
from pathlib import Path
import re
import tempfile

import edge_tts
from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parents[1]
VOICE = "zh-CN-YunjianNeural"
RATE = "-10%"
PITCH = "-6Hz"


def narration(content):
    parts = [content["title"]]
    if content.get("subtitle"):
        parts.append(content["subtitle"].lstrip("—"))
    parts.extend(content["paragraphs"])
    for section in content.get("sections", []):
        parts.append(section["title"])
        parts.extend(section["paragraphs"])
    # Give titles a sentence boundary so they don't run into the next paragraph.
    text = "\n\n".join(part if part.endswith(("。", "！", "？", "!", "?")) else part + "。" for part in parts)
    # Spell out dimensions and years so their spoken form is unambiguous.
    for source, spoken in {
        " · ": "，",
        "｜": "，",
        "13.5厘米×15厘米": "十三点五厘米乘十五厘米",
        "12月11日": "十二月十一日",
        "入口 B": "入口B",
        "周东申以刀为笔，以线为魂。": "周东申，以刀为笔，以线为魂。",
        "不是让人看到十万条刀痕，而是让人忘记刀痕，看到生命。": "不是让人看到十万条刀痕。而是，让人忘记刀痕，看到生命。",
    }.items():
        text = text.replace(source, spoken)
    text = re.sub(r"(?<!\d)([12]\d{3})年", lambda match: "".join("零一二三四五六七八九"[int(d)] for d in match.group(1)) + "年", text)
    return text


async def main(selected_ids):
    config = ROOT / "guide-content.json"
    data = json.loads(config.read_text(encoding="utf-8"))
    output = ROOT / "audio"
    output.mkdir(exist_ok=True)
    content_ids = list(dict.fromkeys(item["contentId"] for item in data["locations"]))
    if selected_ids:
        if any(content_id not in content_ids for content_id in selected_ids):
            raise ValueError("Select a content ID bound to a guide location")
        content_ids = list(dict.fromkeys(selected_ids))
    with tempfile.TemporaryDirectory(prefix="guide-voice-") as temporary:
        for content_id in content_ids:
            content = data["contents"][content_id]
            text = narration(content)
            target = Path(temporary) / f"{content_id}.mp3"
            metadata = Path(temporary) / f"{content_id}.jsonl"
            await edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH).save(str(target), str(metadata))
            info = MP3(target).info
            if info.length < 2 or target.stat().st_size < 4096:
                raise RuntimeError(f"Incomplete audio for {content_id}")
            boundaries = [json.loads(line) for line in metadata.read_text(encoding="utf-8").splitlines() if line]
            spoken_text = "".join(item.get("text", "") for item in boundaries)
            # Check the end of the narration was included, not just the first chunk.
            sections = content.get("sections") or []
            ending = (sections[-1]["paragraphs"] if sections else content["paragraphs"])[-1]
            if ending.rstrip("。！？")[-8:] not in spoken_text:
                raise RuntimeError(f"Missing final sentence for {content_id}")
            audio_bytes = target.read_bytes()
            digest = hashlib.sha256(audio_bytes).hexdigest()[:12]
            filename = f"{content_id}-{digest}.mp3"
            (output / filename).write_bytes(audio_bytes)
            content["audio"] = {
                "src": f"/audio/{filename}",
                "durationSeconds": round(info.length, 2),
                "voiceLabel": "普通话男声",
            }
            print(f"{content_id}: {info.length:.1f}s, {len(audio_bytes)} bytes, {info.sample_rate} Hz, {info.channels} channel(s)", flush=True)
    # Update the content bindings only after every recording succeeds.
    config.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate narration for selected content IDs, or all bound contents by default")
    parser.add_argument("content_ids", nargs="*")
    asyncio.run(main(parser.parse_args().content_ids))
