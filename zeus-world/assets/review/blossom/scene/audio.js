// Procedural Web Audio ambient waterfall soundscape (no external audio assets required)

export function createWaterfallAudio() {
  let ctx = null;
  let masterGain = null;
  let lowpass = null;
  let splashGain = null;
  let chirpTimer = null;
  let isEnabled = false;
  let currentFlow = 1.0;

  function buildAudioGraph() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);

    // 4-second seamless pink/brown noise buffer for lush rushing water
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
        b6 = white * 0.115926;
      }
      // Smooth crossfade ends to eliminate loop click
      const fadeSamples = Math.floor(sampleRate * 0.15);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
      }
    }

    // Layer 1: Warm deep waterfall roar
    const roarSrc = ctx.createBufferSource();
    roarSrc.buffer = buffer;
    roarSrc.loop = true;

    lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 520;
    lowpass.Q.value = 0.7;

    const roarGain = ctx.createGain();
    roarGain.gain.value = 0.72;

    roarSrc.connect(lowpass);
    lowpass.connect(roarGain);
    roarGain.connect(masterGain);
    roarSrc.start();

    // Layer 2: Crisp airy cascading water shimmer
    const splashSrc = ctx.createBufferSource();
    splashSrc.buffer = buffer;
    splashSrc.loop = true;
    splashSrc.playbackRate.value = 1.12;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1850;
    bandpass.Q.value = 0.65;

    splashGain = ctx.createGain();
    splashGain.gain.value = 0.24;

    splashSrc.connect(bandpass);
    bandpass.connect(splashGain);
    splashGain.connect(masterGain);
    splashSrc.start();

    scheduleChirp();
    return true;
  }

  function playSoftBirdChirp() {
    if (!ctx || !isEnabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    const baseFreq = 2400 + Math.random() * 1100;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, now + 0.18);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.022, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  function scheduleChirp() {
    if (chirpTimer) clearTimeout(chirpTimer);
    chirpTimer = setTimeout(() => {
      if (isEnabled) {
        playSoftBirdChirp();
        if (Math.random() > 0.45) {
          setTimeout(playSoftBirdChirp, 260);
        }
      }
      scheduleChirp();
    }, 3200 + Math.random() * 4800);
  }

  return {
    async toggle() {
      if (!ctx) {
        const ok = buildAudioGraph();
        if (!ok) return false;
      }
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      isEnabled = !isEnabled;
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(isEnabled ? 0.38 : 0.0001, now, 0.25);
      return isEnabled;
    },
    setFlowSpeed(flowSpeed) {
      currentFlow = flowSpeed;
      if (!ctx || !lowpass || !splashGain) return;
      const now = ctx.currentTime;
      lowpass.frequency.setTargetAtTime(360 + currentFlow * 220, now, 0.2);
      splashGain.gain.setTargetAtTime(0.12 + currentFlow * 0.14, now, 0.2);
    },
    setPaused(paused) {
      if (!ctx || !masterGain || !isEnabled) return;
      const now = ctx.currentTime;
      masterGain.gain.setTargetAtTime(paused ? 0.0001 : 0.38, now, 0.2);
    },
    dispose() {
      if (chirpTimer) clearTimeout(chirpTimer);
      if (ctx) ctx.close();
    },
  };
}
