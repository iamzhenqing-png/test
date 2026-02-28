(function () {
  'use strict';

  // 简单俄罗斯方块风格旋律：音高（Hz）与时长（拍）
  const NOTE = 0;
  const DUR = 1;
  const C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99, A5 = 880, B5 = 987.77;
  const C6 = 1046.5, D6 = 1174.66, E6 = 1318.51, F6 = 1396.91;

  const MELODY = [
    [E5, 0.5], [B5, 0.25], [C6, 0.25], [D6, 0.25], [E6, 0.25],
    [C6, 0.25], [D6, 0.25], [E6, 0.5], [C6, 0.25], [D6, 0.25], [E6, 0.25], [F6, 0.25],
    [E6, 0.25], [D6, 0.25], [C6, 0.25], [B5, 0.5], [A5, 0.25], [G5, 0.25],
    [A5, 0.5], [G5, 0.25], [F5, 0.25], [E5, 0.5], [D5, 0.25], [C5, 0.25],
    [D5, 0.5], [E5, 0.5], [C5, 0.5], [A5, 0.5], [G5, 1],
    [E5, 0.5], [B5, 0.25], [C6, 0.25], [D6, 0.25], [E6, 0.25],
    [C6, 0.25], [D6, 0.25], [E6, 0.5], [C6, 0.25], [D6, 0.25], [E6, 0.25], [F6, 0.25],
    [E6, 0.25], [D6, 0.25], [C6, 0.25], [B5, 0.5], [A5, 0.25], [G5, 0.25],
    [A5, 0.5], [G5, 0.25], [F5, 0.25], [E5, 0.5], [D5, 0.25], [C5, 0.25],
    [D5, 0.5], [E5, 0.5], [C5, 0.5], [A5, 0.5], [G5, 1]
  ];

  const BPM = 140;
  const SEC_PER_BEAT = 60 / BPM;

  let ctx = null;
  let nextStart = 0;
  let loopTimeout = null;

  function getContext() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }

  function playNote(freq, startTime, duration) {
    const audioCtx = getContext();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = freq;
    osc.type = 'square';
    gain.gain.setValueAtTime(0.12, startTime);
    gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  function scheduleLoop() {
    const audioCtx = getContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const start = nextStart || audioCtx.currentTime;
    let t = start;
    for (let i = 0; i < MELODY.length; i++) {
      const dur = MELODY[i][DUR] * SEC_PER_BEAT;
      playNote(MELODY[i][NOTE], t, dur * 0.9);
      t += dur;
    }
    nextStart = t;
    const totalDur = t - start;
    loopTimeout = setTimeout(scheduleLoop, totalDur * 1000);
  }

  function play() {
    if (loopTimeout) return;
    nextStart = 0;
    scheduleLoop();
  }

  function stop() {
    if (loopTimeout) {
      clearTimeout(loopTimeout);
      loopTimeout = null;
    }
    nextStart = 0;
  }

  window.tetrisBGM = { play, stop };
})();
