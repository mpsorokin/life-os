// Two soft notes. No file to load, so they work offline. Browsers stay silent
// until the page has been touched, and that is fine: the toast shows anyway.
const NOTES = [
  { hz: 659, at: 0 },
  { hz: 880, at: 0.22 },
];

export function playSound(): void {
  try {
    const audio = new AudioContext();
    for (const { hz, at } of NOTES) {
      const start = audio.currentTime + at;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = hz;
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
      tone.connect(volume).connect(audio.destination);
      tone.start(start);
      tone.stop(start + 1);
    }
    setTimeout(() => void audio.close(), 2000);
  } catch {
    // No sound on this device
  }
}
