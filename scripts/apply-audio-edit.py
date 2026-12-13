"""Apply a recorded, source-checked pause repair without regenerating speech.

Requires macOS afconvert and requirements-audio.txt. Rebuild fast variants next.
"""
import argparse
import array
import hashlib
import json
import math
from pathlib import Path
import subprocess
import tempfile
import wave

import lameenc
from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parents[1]


def apply(edit_id):
    recipe = json.loads((ROOT / 'audio-edits.json').read_text())[edit_id]
    config_path = ROOT / 'guide-content.json'
    config = json.loads(config_path.read_text())
    content = config['contents'][recipe['contentId']]
    source = ROOT / recipe['source'].lstrip('/')
    if hashlib.sha256(source.read_bytes()).hexdigest() != recipe['sourceSha256']:
        raise ValueError('Source audio changed; review the repair timestamps first')
    with tempfile.TemporaryDirectory(prefix='narration-repair-') as temporary:
        pcm = Path(temporary) / 'source.wav'
        subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16', '-c', '1', str(source), str(pcm)], check=True)
        with wave.open(str(pcm)) as stream:
            rate = stream.getframerate()
            samples = array.array('h', stream.readframes(stream.getnframes()))
        start = round(recipe['removeStartSeconds'] * rate)
        end = round(recipe['removeEndSeconds'] * rate)
        fade = round(recipe['crossfadeMilliseconds'] * rate / 1000)
        if not (0 < fade < start < end < len(samples) - fade and end - start < rate / 2):
            raise ValueError('Invalid pause repair range')
        removed_rms = math.sqrt(sum(v*v for v in samples[start:end]) / (end-start))
        if removed_rms > recipe['maxRemovedRms']:
            raise ValueError('Selected audio is not quiet enough to remove safely')
        bridge = array.array('h', (
            round(samples[start-fade+i] * (1-i/(fade-1)) + samples[end+i] * i/(fade-1))
            for i in range(fade)
        ))
        repaired = samples[:start-fade] + bridge + samples[end+fade:]
        assert repaired[:start-fade] == samples[:start-fade]
        assert repaired[start:] == samples[end+fade:]
        assert len(samples)-len(repaired) == end-start+fade
        encoder = lameenc.Encoder()
        encoder.set_bit_rate(48)
        encoder.set_in_sample_rate(rate)
        encoder.set_channels(1)
        encoder.set_quality(2)
        encoder.silence()
        payload = encoder.encode(repaired.tobytes()) + encoder.flush()
    digest = hashlib.sha256(payload).hexdigest()[:12]
    filename = f"{recipe['contentId']}-edited-{digest}.mp3"
    new_src = f'/audio/{filename}'
    permitted_sources = [recipe['source'], new_src, *recipe.get('supersedes', [])]
    if content['audio']['src'] not in permitted_sources:
        raise ValueError('Current narration has changed; refusing to replace a newer recording')
    target = ROOT / 'audio' / filename
    target.write_bytes(payload)
    content['audio'] = {
        'src': new_src,
        'durationSeconds': round(MP3(target).info.length, 2),
        'voiceLabel': content['audio'].get('voiceLabel', '普通话男声'),
    }
    config_path.write_text(json.dumps(config, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps({'edit': edit_id, 'new_src': new_src, 'removedSeconds': (end-start+fade)/rate,
                      'removedRms': round(removed_rms, 2), 'duration': content['audio']['durationSeconds']}, ensure_ascii=False))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('edit_id')
    apply(parser.parse_args().edit_id)
