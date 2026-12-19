/** One authoritative timeline for playback, rate changes, pause and seek. */
export function makePlayTimeline({ duration = 4200, now = () => performance.now(), draw, status, request = cb => requestAnimationFrame(cb), cancel = id => cancelAnimationFrame(id) }) {
  let progress = 0, rate = 1, phase = 'idle', frame = null, last = 0;
  const info = () => ({ progress, rate, phase, duration });
  const emit = () => { draw(progress); status(info()); };
  const stopFrame = () => { if (frame !== null) cancel(frame); frame = null; };
  const advance = time => {
    progress = Math.min(1, progress + Math.max(0, time - last) * rate / duration);
    last = time;
    if (progress >= 1) phase = 'ended';
  };
  const tick = time => {
    frame = null;
    if (phase !== 'playing') return;
    advance(time);
    emit();
    if (phase === 'playing') frame = request(tick);
  };
  return {
    state: info,
    play() {
      if (phase === 'playing') return;
      if (phase === 'ended') progress = 0;
      phase = 'playing';
      last = now();
      emit();
      frame = request(tick);
    },
    pause() {
      if (phase !== 'playing') return;
      advance(now());
      if (phase !== 'ended') phase = 'paused';
      stopFrame();
      emit();
    },
    seek(value) {
      if (!Number.isFinite(value)) return;
      stopFrame();
      progress = Math.max(0, Math.min(1, value));
      phase = progress === 1 ? 'ended' : 'paused';
      emit();
    },
    setRate(value) {
      if (![0.5, 1].includes(value)) return;
      if (phase === 'playing') advance(now());
      if (phase === 'ended') stopFrame();
      rate = value;
      if (phase !== 'idle') emit(); else status(info());
    },
    reset() {
      stopFrame();
      phase = 'idle';
      progress = 0;
      status(info());
    }
  };
}
