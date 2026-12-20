// 港鐵大肌肉派對 MTR Motor Party — Web Audio Synthesizer + iOS Safari First-Gesture Unlock
// 100% offline, zero external audio dependencies, separate BGM & SFX mute controls
window.MTR_AUDIO = (function () {
  let ctx = null;
  let sfxMuted = false;
  let bgmMuted = true; // Sensory-friendly default: gentle SFX on, optional BGM toggleable
  let bgmTimer = null;
  let bgmStep = 0;
  let unlocked = false;

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    if (unlocked && ctx && ctx.state === 'running') return;
    const ac = ensureContext();
    if (!ac) return;
    try {
      const buf = ac.createBuffer(1, 1, 22050);
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(ac.destination);
      src.start(0);
      unlocked = true;
    } catch (_) {}
  }

  function playTone(freq, startOffset, duration, type, volume) {
    if (sfxMuted) return;
    const ac = ensureContext();
    if (!ac) return;
    try {
      const now = ac.currentTime + (startOffset || 0);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.14, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {}
  }

  // Iconic friendly HK MTR-inspired 3-tone station chime
  function playMtrChime() {
    playTone(659.25, 0.0, 0.22, 'triangle', 0.15);  // E5
    playTone(783.99, 0.14, 0.22, 'triangle', 0.15); // G5
    playTone(1046.5, 0.28, 0.36, 'sine', 0.16);     // C6
  }

  // Iconic Hong Kong Octopus Card "Doot!" sound
  function playOctopusBeep() {
    playTone(1174.66, 0.0, 0.14, 'sine', 0.16); // D6
  }

  function playDiceTick() {
    playTone(440 + Math.random() * 260, 0, 0.055, 'triangle', 0.09);
  }

  function playStepHop(stepIdx) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const freq = scale[(stepIdx || 0) % scale.length];
    playTone(freq, 0, 0.12, 'triangle', 0.13);
  }

  function playSuccess() {
    playTone(523.25, 0.0, 0.15, 'triangle', 0.16);
    playTone(659.25, 0.1, 0.15, 'triangle', 0.16);
    playTone(783.99, 0.2, 0.18, 'triangle', 0.17);
    playTone(1046.5, 0.3, 0.38, 'sine', 0.18);
  }

  function playAssist() {
    playTone(523.25, 0.0, 0.16, 'sine', 0.14);
    playTone(659.25, 0.13, 0.24, 'sine', 0.15);
  }

  function playGentleTry() {
    playTone(440.0, 0.0, 0.18, 'sine', 0.1);
    playTone(493.88, 0.14, 0.22, 'sine', 0.1);
  }

  function playStarFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, i) => playTone(n, i * 0.09, 0.32, 'triangle', 0.16));
  }

  function playShortcutZoom() {
    playTone(392.0, 0.0, 0.12, 'sawtooth', 0.07);
    playTone(587.33, 0.08, 0.12, 'triangle', 0.12);
    playTone(880.0, 0.16, 0.16, 'triangle', 0.14);
    playTone(1174.66, 0.24, 0.3, 'sine', 0.15);
  }

  function playTimerTick(isLast) {
    playTone(isLast ? 987.77 : 740.0, 0, isLast ? 0.28 : 0.08, 'sine', isLast ? 0.16 : 0.09);
  }

  // Soft playful marimba-style background melody loop
  const BGM_NOTES = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46, 523.25, 783.99, 659.25, 587.33, 523.25, 0, 392.0, 0];

  function startBgm() {
    if (bgmMuted || bgmTimer) return;
    ensureContext();
    bgmTimer = setInterval(() => {
      if (bgmMuted) return;
      const ac = ensureContext();
      if (!ac || ac.state !== 'running') return;
      const freq = BGM_NOTES[bgmStep % BGM_NOTES.length];
      bgmStep += 1;
      if (!freq) return;
      try {
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.035, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.38);
      } catch (_) {}
    }, 420);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function toggleSfx() {
    sfxMuted = !sfxMuted;
    if (!sfxMuted) playOctopusBeep();
    return !sfxMuted;
  }

  function toggleBgm() {
    bgmMuted = !bgmMuted;
    if (!bgmMuted) {
      unlock();
      startBgm();
    } else {
      stopBgm();
    }
    return !bgmMuted;
  }

  function isSfxOn() { return !sfxMuted; }
  function isBgmOn() { return !bgmMuted; }

  // Bind first-gesture unlock for iOS Safari
  if (typeof window !== 'undefined') {
    const onFirst = () => {
      unlock();
      window.removeEventListener('touchstart', onFirst, true);
      window.removeEventListener('pointerdown', onFirst, true);
      window.removeEventListener('click', onFirst, true);
    };
    window.addEventListener('touchstart', onFirst, true);
    window.addEventListener('pointerdown', onFirst, true);
    window.addEventListener('click', onFirst, true);
  }

  return {
    unlock,
    playMtrChime,
    playOctopusBeep,
    playDiceTick,
    playStepHop,
    playSuccess,
    playAssist,
    playGentleTry,
    playStarFanfare,
    playShortcutZoom,
    playTimerTick,
    toggleSfx,
    toggleBgm,
    isSfxOn,
    isBgmOn
  };
})();
