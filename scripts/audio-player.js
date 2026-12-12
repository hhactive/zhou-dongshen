(() => {
  document.querySelectorAll('[data-audio-guide]').forEach((guide) => {
    const audio = guide.querySelector('audio');
    const tools = guide.querySelector('[data-audio-tools]');
    const quality = guide.querySelector('[data-audio-quality]');
    const retry = guide.querySelector('[data-audio-retry]');
    const status = guide.querySelector('[data-audio-status]');
    const direct = guide.querySelector('[data-audio-direct]');
    if (!audio || !tools || !retry || !status || !direct) return;

    const fastAac = guide.dataset.fastSrc;
    const fastMp3 = guide.dataset.fastMp3Src;
    const original = guide.dataset.originalSrc;
    let mode = fastAac && fastMp3 ? 'fast' : 'original';
    let generation = 0;
    let desiredPlayback = false;
    let restoreTime = null;
    let lastPosition = 0;
    let timer;
    let triedMp3 = false;
    const modeLabel = () => mode === 'fast' ? '流畅版' : '原音质';
    const source = () => mode === 'original' ? original
      : audio.canPlayType('audio/mp4') && !triedMp3 ? fastAac : fastMp3;
    const say = (message) => { status.textContent = message; };
    const stopWaiting = () => { clearTimeout(timer); timer = undefined; };
    const waiting = () => {
      if (!desiredPlayback || audio.paused) return;
      say(`正在加载${modeLabel()}，请稍候…`);
      // A repeated stalled/waiting event must not keep postponing the notice.
      if (timer === undefined) timer = setTimeout(() => {
        timer = undefined;
        if (desiredPlayback && !audio.paused && audio.readyState < 3) {
          say('连接较慢。可点“重新连接”，或使用下方链接单独打开音频。');
        }
      }, 8000);
    };
    const position = () => restoreTime !== null ? restoreTime : audio.ended ? 0
      : Number.isFinite(audio.currentTime) ? audio.currentTime : lastPosition;
    const restorePosition = () => {
      if (restoreTime === null || !Number.isFinite(audio.duration)) return;
      const target = Math.min(restoreTime, Math.max(0, audio.duration - 0.1));
      // Some browsers expose metadata before the requested position is seekable.
      // Assigning currentTime at that point can silently jump back to zero.
      let seekable = false;
      for (let index = 0; index < audio.seekable.length; index += 1) {
        if (audio.seekable.start(index) <= target && audio.seekable.end(index) >= target) seekable = true;
      }
      if (!seekable) return;
      try {
        audio.currentTime = target;
        restoreTime = null;
      } catch (_) { /* Retry when the browser has a seekable timeline. */ }
    };
    const requestPlay = () => {
      const currentGeneration = generation;
      try {
        const result = audio.play();
        if (result && result.catch) result.catch((error) => {
          if (currentGeneration !== generation || error.name === 'AbortError') return;
          desiredPlayback = false;
          stopWaiting();
          say(error.name === 'NotAllowedError'
            ? '请再点一次播放器中的播放按钮。'
            : '暂时未能播放。请点“重新连接”，或单独打开音频。');
        });
      } catch (_) {
        desiredPlayback = false;
        stopWaiting();
        say('暂时未能播放。请点“重新连接”，或单独打开音频。');
      }
    };
    const changeSource = (shouldPlay, time) => {
      generation += 1;
      stopWaiting();
      desiredPlayback = shouldPlay;
      restoreTime = time > 0 ? time : null;
      audio.src = source();
      direct.href = mode === 'fast' ? fastMp3 : original;
      direct.textContent = `无法播放？单独打开${modeLabel()}音频`;
      audio.load();
      // Keep this within the user's click/change event for iPhone playback permission.
      if (shouldPlay) requestPlay();
      else say(`已选择${modeLabel()}，点击播放收听。`);
    };

    audio.addEventListener('play', () => {
      desiredPlayback = true;
      waiting();
    });
    audio.addEventListener('playing', () => {
      desiredPlayback = true;
      stopWaiting();
      say(`正在播放 · ${modeLabel()}`);
    });
    audio.addEventListener('waiting', waiting);
    audio.addEventListener('stalled', waiting);
    audio.addEventListener('loadedmetadata', () => {
      restorePosition();
      if (!desiredPlayback) say(`已就绪 · ${modeLabel()}，点击播放收听。`);
    });
    audio.addEventListener('canplay', () => {
      restorePosition();
      stopWaiting();
      if (!desiredPlayback) say(`已就绪 · ${modeLabel()}，点击播放收听。`);
    });
    audio.addEventListener('progress', restorePosition);
    audio.addEventListener('timeupdate', () => {
      if (restoreTime === null && Number.isFinite(audio.currentTime)) lastPosition = audio.currentTime;
    });
    audio.addEventListener('pause', () => {
      // Ignore a queued pause from the previous source if the new one is playing.
      if (!audio.paused) return;
      desiredPlayback = false;
      stopWaiting();
      say(`已暂停 · ${modeLabel()}`);
    });
    audio.addEventListener('ended', () => {
      desiredPlayback = false;
      lastPosition = 0;
      stopWaiting();
      say('播放结束，可再次播放。');
    });
    audio.addEventListener('error', () => {
      stopWaiting();
      if (mode === 'fast' && !triedMp3 && audio.error && [3, 4].includes(audio.error.code)) {
        triedMp3 = true;
        changeSource(desiredPlayback, position());
        return;
      }
      desiredPlayback = false;
      say('音频暂时未能加载。请点“重新连接”，或单独打开音频。');
    });
    retry.addEventListener('click', () => changeSource(true, position()));
    if (quality) quality.addEventListener('change', () => {
      const shouldPlay = !audio.paused;
      const time = position();
      mode = quality.value === 'original' ? 'original' : 'fast';
      triedMp3 = false;
      changeSource(shouldPlay, time);
    });
    tools.hidden = false;
    if (audio.readyState >= 1) say(`已就绪 · ${modeLabel()}，点击播放收听。`);
  });
})();
