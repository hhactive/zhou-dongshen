"""Create fast-start AAC and low-bitrate MP3 variants using macOS afconvert.

Install requirements-audio.txt. Pass content IDs to update selected guides.
The original audio remains available for listeners who select original quality.
"""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import subprocess
import tempfile
import wave

import lameenc
from mutagen import File

ROOT = Path(__file__).resolve().parents[1]


def prepare(selected_ids):
    config = ROOT / "guide-content.json"
    data = json.loads(config.read_text(encoding="utf-8"))
    bound_ids = list(dict.fromkeys(location["contentId"] for location in data["locations"]))
    content_ids = list(dict.fromkeys(selected_ids or bound_ids))
    if any(content_id not in bound_ids for content_id in content_ids):
        raise ValueError("Select a content ID bound to a guide location")
    for content_id in content_ids:
        audio = data["contents"][content_id].get("audio")
        if not audio:
            continue
        source = ROOT / audio["src"].lstrip("/")
        with tempfile.TemporaryDirectory(prefix="guide-audio-") as temporary:
            temp = Path(temporary)
            aac = temp / "fast.m4a"
            wav = temp / "source.wav"
            subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "24000", "-c", "1", str(source), str(aac)], check=True)
            subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16", "-c", "1", str(source), str(wav)], check=True)
            with wave.open(str(wav)) as stream:
                encoder = lameenc.Encoder()
                encoder.set_bit_rate(24)
                encoder.set_in_sample_rate(stream.getframerate())
                encoder.set_channels(1)
                encoder.set_quality(2)
                encoder.silence()
                mp3_bytes = encoder.encode(stream.readframes(stream.getnframes())) + encoder.flush()
            mp3 = temp / "fast.mp3"
            mp3.write_bytes(mp3_bytes)
            # AAC needs its metadata before the media payload for progressive playback.
            raw = aac.read_bytes()
            boxes = {}
            offset = 0
            while offset + 8 <= len(raw):
                length, kind = struct.unpack_from(">I4s", raw, offset)
                if length < 8:
                    raise ValueError("Invalid M4A container")
                boxes[kind] = offset
                offset += length
            if boxes[b"moov"] > boxes[b"mdat"]:
                raise ValueError("M4A is not optimized for progressive playback")
            for media, key in [(aac, "fastSrc"), (mp3, "fastMp3Src")]:
                info = File(media).info
                if abs(info.length - audio["durationSeconds"]) > 0.5:
                    raise ValueError("Audio duration changed during compression")
                payload = media.read_bytes()
                digest = hashlib.sha256(payload).hexdigest()[:12]
                filename = f"{content_id}-fast-{digest}{media.suffix}"
                (ROOT / "audio" / filename).write_bytes(payload)
                audio[key] = f"/audio/{filename}"
                print(f"{content_id} {media.suffix}: {len(payload)} bytes, {info.length:.2f}s, {info.bitrate} bps", flush=True)
            audio["fastBitrateKbps"] = 24
    config.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("content_ids", nargs="*")
    prepare(parser.parse_args().content_ids)
