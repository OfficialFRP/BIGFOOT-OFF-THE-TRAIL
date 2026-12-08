'use strict';

const woodlandAudio = (() => {
  const opening = new Audio();
  const theme = new Audio();
  const music = new Map([
    ['assets/audio/opening-credits.mp3', opening],
    ['assets/audio/creekside-lofi.mp3', theme]
  ]);
  for (const audio of music.values()) audio.preload = 'none';

  async function preload(path, signal) {
    const audio = music.get(path);
    try {
      const response = await fetch(path, { cache: 'force-cache', signal });
      if (!response.ok) throw new Error(`Audio request failed: ${response.status}`);
      audio.preload = 'auto';
      audio.src = URL.createObjectURL(await response.blob());
    } catch (error) {
      audio.preload = 'none';
      audio.src = path;
      throw error;
    }
  }
  opening.volume = 0.56;
  theme.volume = 0.44;
  theme.loop = true;

  let muted = false;
  try { muted = localStorage.getItem('bigfoot-muted') === 'true'; } catch {}
  let enabled = false;
  let track = opening;
  let openingStarted = 0;
  let context;
  let noise;
  const controls = [...document.querySelectorAll('[data-sound-toggle]')];

  function refresh() {
    const playing = enabled && !muted;
    for (const control of controls) {
      control.textContent = playing ? 'Sound on' : muted ? 'Sound off' : 'Enable sound';
      control.setAttribute('aria-pressed', String(playing));
    }
  }

  function playMusic() {
    if (!enabled || muted || document.hidden || !track.paused) return;
    if (track === opening) {
      const elapsed = (performance.now() - openingStarted) / 1000;
      if (elapsed >= 9) return;
      track.currentTime = elapsed;
    }
    track.play().catch(() => {});
  }

  function enable() {
    if (muted) return;
    enabled = true;
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!context && AudioEngine) context = new AudioEngine();
    if (context?.state === 'suspended') context.resume().catch(() => {});
    playMusic();
    refresh();
  }

  for (const control of controls) {
    control.addEventListener('click', () => {
      if (!enabled || muted) {
        muted = false;
        enable();
      } else {
        muted = true;
        track.pause();
      }
      try { localStorage.setItem('bigfoot-muted', String(muted)); } catch {}
      refresh();
    });
  }

  function activateFromInput(event) {
    if (event.target.closest('[data-sound-toggle]')) return;
    if (!enabled || context?.state === 'suspended') enable();
  }

  document.addEventListener('click', activateFromInput, true);
  document.addEventListener('keydown', activateFromInput, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) track.pause();
    else playMusic();
  });

  function setScene(scene) {
    const next = scene === 'credits' ? opening : theme;
    track.pause();
    track = next;
    if (!track.getAttribute('src')) {
      track.src = scene === 'credits' ? 'assets/audio/opening-credits.mp3' : 'assets/audio/creekside-lofi.mp3';
    }
    if (scene === 'credits') {
      openingStarted = performance.now();
      opening.currentTime = 0;
    }
    playMusic();
  }

  const effects = {
    menu: [[0, 500, 660, .075, .045, 'sine']],
    step: [[0, 215, 111, .115, .080, 'triangle']],
    reveal: [[0, 460, 650, .11, .064, 'sine']],
    mark: [[0, 370, 575, .075, .065, 'triangle'], [.06, 590, 720, .08, .048, 'sine']],
    unmark: [[0, 570, 330, .095, .061, 'triangle']],
    trap: [[0, 212, 62, .22, .14, 'triangle'], [.018, 810, 190, .11, .08, 'square']],
    hint: [[0, 660, 830, .22, .069, 'sine'], [.085, 990, 1180, .26, .055, 'sine']],
    dialogue: [[0, 490, 558, .055, .038, 'sine']],
    win: [[0, 523, 523, .28, .07, 'triangle'], [.11, 659, 659, .31, .066, 'sine'], [.22, 784, 784, .42, .066, 'triangle']],
    captured: [[0, 305, 185, .24, .083, 'triangle'], [.14, 205, 110, .33, .08, 'sine']]
  };

  function effect(name) {
    if (muted || !context || context.state !== 'running' || document.hidden) return;
    const now = context.currentTime;
    for (const [offset, from, to, duration, level, type] of effects[name]) {
      const at = now + offset;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, at);
      osc.frequency.exponentialRampToValueAtTime(to, at + duration);
      gain.gain.setValueAtTime(.001, at);
      gain.gain.exponentialRampToValueAtTime(level, at + .012);
      gain.gain.exponentialRampToValueAtTime(.001, at + duration);
      osc.connect(gain).connect(context.destination);
      osc.start(at);
      osc.stop(at + duration);
    }
    if (name === 'trap' || name === 'step') {
      if (!noise) {
        noise = context.createBuffer(1, Math.round(context.sampleRate * .10), context.sampleRate);
        const channel = noise.getChannelData(0);
        for (let i = 0; i < channel.length; i++) channel[i] = (2 * Math.random() - 1) * (1 - i / channel.length) ** 2;
      }
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      source.buffer = noise;
      filter.type = 'lowpass';
      filter.frequency.value = name === 'trap' ? 2750 : 710;
      gain.gain.value = name === 'trap' ? .15 : .11;
      source.connect(filter).connect(gain).connect(context.destination);
      source.start(now);
    }
  }

  refresh();
  return { setScene, effect, preload };
})();
