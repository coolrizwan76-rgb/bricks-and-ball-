
let audioContext: AudioContext | null = null;

// Call on first user interaction to initialize the AudioContext.
export const initAudio = () => {
  if (audioContext) return;
  try {
    // For wider browser support
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    audioContext = new AudioContext();
  } catch (e) {
    console.error("Web Audio API is not supported in this browser. Sound will be disabled.");
  }
};

const playSound = (
  type: OscillatorType,
  startFreq: number,
  endFreq: number,
  duration: number,
  volume: number
) => {
  if (!audioContext) return;
  // Resume context if it's suspended (e.g., due to browser policies)
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  const now = audioContext.currentTime;

  // Volume envelope
  gainNode.gain.setValueAtTime(volume, now);
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

  // Frequency envelope
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(startFreq, now);
  oscillator.frequency.exponentialRampToValueAtTime(endFreq, now + duration * 0.8);

  // Connect nodes and start sound
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + duration);
};

export const playPaddleHitSound = () => {
  // Quick, rising pitch for a positive feedback sound
  playSound('square', 440, 660, 0.08, 0.2);
};

export const playWallHitSound = () => {
  // A simple, soft blip
  playSound('sine', 300, 300, 0.08, 0.15);
};

export const playBrickBreakSound = () => {
  // A short, sharp, descending sound to simulate a break
  playSound('triangle', 880, 220, 0.15, 0.25);
};

export const playLoseLifeSound = () => {
  // A longer, descending tone for negative feedback
  playSound('sawtooth', 220, 55, 0.5, 0.3);
};
