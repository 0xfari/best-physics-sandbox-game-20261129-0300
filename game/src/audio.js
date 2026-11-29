// Sound without files: every thud, creak and boom is synthesized with WebAudio, so
// the game loads nothing over the network and ships no audio assets at all.
let audioContext = null;
let muted = false;
let noiseBuffer = null;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    audioContext = new Ctor();
    const length = audioContext.sampleRate * 0.4;
    noiseBuffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = Math.random() * 2 - 1;
  } catch {
    audioContext = null;
  }
}

export function setMuted(value) {
  muted = !!value;
}

export function isMuted() {
  return muted;
}

function playNoise(duration, volume, lowpass) {
  if (!audioContext || muted || !noiseBuffer) return;
  try {
    const source = audioContext.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);
    source.start();
    source.stop(audioContext.currentTime + duration);
  } catch {
    // Audio is decoration: a failure here never stops the game.
  }
}

function playTone(frequency, duration, volume, type) {
  if (!audioContext || muted) return;
  try {
    const oscillator = audioContext.createOscillator();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * 0.4), audioContext.currentTime + duration);
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch {
    // Audio is decoration: a failure here never stops the game.
  }
}

/** A wooden knock whose loudness follows the impact. */
export function playThud(power) {
  const volume = Math.min(0.5, 0.08 + power / 2600);
  playNoise(0.09, volume, 900);
  playTone(140, 0.08, volume * 0.7, 'triangle');
}

/** The deep boom of a bomb, with a low rumble underneath. */
export function playBoom() {
  playNoise(0.5, 0.6, 420);
  playTone(70, 0.45, 0.5, 'sine');
}

/** A small pop when a part is spawned or removed. */
export function playPop() {
  playTone(520, 0.07, 0.12, 'sine');
}

/** A click for buttons and tool switches. */
export function playClick() {
  playTone(880, 0.05, 0.08, 'square');
}

/** A short rising chirp when a goal completes. */
export function playWin() {
  playTone(523, 0.12, 0.16, 'sine');
  setTimeout(() => playTone(659, 0.12, 0.16, 'sine'), 110);
  setTimeout(() => playTone(784, 0.2, 0.18, 'sine'), 220);
}
