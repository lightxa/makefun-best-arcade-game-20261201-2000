// Every sound the harbour makes, synthesized with the Web Audio API: no sound
// files, no network, and nothing to load. Each effect is one short oscillator
// gesture; the wave horn is two detuned saws that swell and fade.

/** The sound board: call a method and the harbour answers. Silent until resumed. */
export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  /** The browser only lets sound start after a gesture; call this on any key or click. */
  function resume() {
    if (!ensure()) return;
    if (context.state === 'suspended') void context.resume();
  }

  function tone(freq, dur, type, slideTo, volume) {
    if (!ensure() || context.state !== 'running') return;
    const t0 = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** A harpoon leaving the skiff: a short rising square blip. */
  function shoot() {
    tone(520, 0.09, 'square', 940, 0.25);
  }
  /** A wisp popped: a bright pluck that falls away. */
  function pop() {
    tone(880, 0.14, 'triangle', 320, 0.4);
  }
  /** A pearl caught: two notes, the second higher. */
  function pearl() {
    tone(660, 0.1, 'sine', null, 0.35);
    if (!ensure()) return;
    setTimeout(() => tone(990, 0.12, 'sine', null, 0.3), 60);
  }
  /** A BRAVE catch: the pearl arpeggio, one octave up. */
  function brave() {
    tone(660, 0.09, 'sine', null, 0.35);
    setTimeout(() => tone(990, 0.09, 'sine', null, 0.35), 55);
    setTimeout(() => tone(1320, 0.16, 'sine', null, 0.35), 110);
  }
  /** The skiff takes a hit: a low thud that drags down. */
  function hit() {
    tone(220, 0.3, 'sawtooth', 55, 0.5);
  }
  /** A mine bursts: noise made from a fast falling saw. */
  function blast() {
    tone(160, 0.45, 'sawtooth', 38, 0.55);
  }
  /** A tool is bought: a coin-like chime. */
  function buy() {
    tone(1180, 0.1, 'sine', null, 0.3);
    setTimeout(() => tone(1560, 0.14, 'sine', null, 0.28), 70);
  }
  /** Not enough score for a tool: a dull buzz. */
  function denied() {
    tone(140, 0.16, 'square', 110, 0.3);
  }
  /** A new wave opens: two detuned saws swell like a harbour horn. */
  function horn() {
    if (!ensure() || context.state !== 'running') return;
    const t0 = context.currentTime;
    for (const detune of [-6, 6]) {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 196;
      osc.detune.value = detune;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.22, t0 + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.7);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + 0.75);
    }
  }
  /** Game over: three descending notes. */
  function gameOver() {
    tone(392, 0.22, 'triangle', null, 0.4);
    setTimeout(() => tone(311, 0.22, 'triangle', null, 0.4), 200);
    setTimeout(() => tone(233, 0.45, 'triangle', null, 0.4), 400);
  }

  return { resume, shoot, pop, pearl, brave, hit, blast, buy, denied, horn, gameOver };
}
