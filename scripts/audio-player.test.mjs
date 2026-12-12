import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const script = readFileSync(new URL('./audio-player.js', import.meta.url), 'utf8');

function setup() {
  const element = () => Object.assign(new EventTarget(), { textContent: '', hidden: true });
  const audio = Object.assign(element(), {
    currentTime: 0, duration: NaN, paused: true, ended: false, readyState: 0,
    src: '/fast.m4a', playCount: 0, loadCount: 0,
    seekable: { length: 1, start: () => 0, end: () => 188 },
    canPlayType: () => 'probably',
    load() { this.loadCount++; this.currentTime = 0; this.duration = NaN; this.readyState = 0; this.paused = true; },
    play() { this.playCount++; this.paused = false; this.dispatchEvent(new Event('play')); return Promise.resolve(); }
  });
  const elements = {
    audio,
    '[data-audio-tools]': element(),
    '[data-audio-quality]': Object.assign(element(), { value: 'fast' }),
    '[data-audio-retry]': element(),
    '[data-audio-status]': element(),
    '[data-audio-direct]': Object.assign(element(), { href: '/fast.mp3' })
  };
  const timers = new Map();
  let nextTimer = 0;
  const guide = { dataset: { fastSrc: '/fast.m4a', fastMp3Src: '/fast.mp3', originalSrc: '/original.mp3' }, querySelector: selector => elements[selector] };
  vm.runInNewContext(script, {
    document: { querySelectorAll: () => [guide] },
    setTimeout(callback, delay) { assert.equal(delay, 8000); timers.set(++nextTimer, callback); return nextTimer; },
    clearTimeout: id => timers.delete(id)
  });
  return {
    audio, timers,
    status: elements['[data-audio-status]'], tools: elements['[data-audio-tools]'], direct: elements['[data-audio-direct]'],
    fire: name => audio.dispatchEvent(new Event(name)),
    metadata() { audio.duration = 188; audio.readyState = 1; audio.dispatchEvent(new Event('loadedmetadata')); },
    retry() { elements['[data-audio-retry]'].dispatchEvent(new Event('click')); },
    quality(value) { elements['[data-audio-quality]'].value = value; elements['[data-audio-quality]'].dispatchEvent(new Event('change')); },
    timeout() { for (const [id, callback] of [...timers]) { timers.delete(id); callback(); } }
  };
}

test('initial page does not autoplay; switching quality while paused stays paused', () => {
  const p = setup();
  assert.equal(p.audio.playCount, 0);
  assert.equal(p.tools.hidden, false);
  p.audio.currentTime = 30;
  p.quality('original');
  p.metadata();
  assert.equal(p.audio.currentTime, 30);
  assert.equal(p.audio.paused, true);
  assert.equal(p.direct.href, '/original.mp3');
});

test('playing quality switch resumes from the same position; repeated retry preserves pending position', () => {
  const p = setup();
  p.audio.play();
  p.audio.currentTime = 47;
  p.quality('original');
  assert.equal(p.audio.playCount, 2);
  assert.equal(p.audio.src, '/original.mp3');
  p.retry();
  p.metadata();
  assert.equal(p.audio.currentTime, 47);
  assert.equal(p.audio.paused, false);
  p.quality('fast');
  p.metadata();
  assert.equal(p.direct.href, '/fast.mp3');
  assert.equal(p.audio.currentTime, 47);
});

test('slow start shows retry guidance after eight seconds and pause cancels it', () => {
  const p = setup();
  p.audio.play();
  p.fire('waiting'); p.fire('stalled');
  assert.equal(p.timers.size, 1);
  p.timeout();
  assert.match(p.status.textContent, /连接较慢/);
  p.fire('waiting');
  p.audio.paused = true; p.fire('pause');
  assert.equal(p.timers.size, 0);
  assert.match(p.status.textContent, /已暂停/);
});

test('AAC decode failure falls back to low MP3 only once', () => {
  const p = setup();
  p.audio.play(); p.audio.currentTime = 21;
  p.audio.error = { code: 3 }; p.fire('error');
  assert.equal(p.audio.src, '/fast.mp3');
  p.metadata();
  assert.equal(p.audio.currentTime, 21);
  const attempts = p.audio.loadCount;
  p.fire('error');
  assert.equal(p.audio.loadCount, attempts);
  assert.match(p.status.textContent, /暂时未能加载/);
});

test('gesture rejection is actionable; stale play failures cannot stop a newer attempt', async () => {
  const p = setup();
  let rejectOld;
  p.audio.play = () => new Promise((_, reject) => { rejectOld = reject; });
  p.retry();
  const originalReject = rejectOld;
  p.retry();
  originalReject({ name: 'NotAllowedError' });
  await Promise.resolve();
  assert.doesNotMatch(p.status.textContent, /请再点一次/);
  rejectOld({ name: 'NotAllowedError' });
  await Promise.resolve();
  assert.match(p.status.textContent, /请再点一次/);
});

test('retry after playback ends restarts at zero', () => {
  const p = setup();
  p.audio.currentTime = 188; p.audio.ended = true; p.fire('ended');
  p.retry(); p.metadata();
  assert.equal(p.audio.currentTime, 0);
});

test('position waits for a seekable timeline instead of losing the pending seek', () => {
  const p = setup();
  p.audio.currentTime = 47;
  p.quality('original');
  p.audio.seekable = { length: 0 };
  p.metadata();
  assert.equal(p.audio.currentTime, 0);
  p.audio.seekable = { length: 1, start: () => 0, end: () => 188 };
  p.fire('progress');
  assert.equal(p.audio.currentTime, 47);
});

test('a quality change immediately after pausing must not restart playback', () => {
  const p = setup();
  p.audio.play();
  p.audio.paused = true; // Native state changes before the queued pause event.
  p.quality('original');
  assert.equal(p.audio.playCount, 1);
  assert.equal(p.audio.paused, true);
});
