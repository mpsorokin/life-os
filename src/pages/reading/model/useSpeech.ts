import { useEffect, useState } from 'react';
import { languageOf, voiceFor } from './speech.ts';

export const canSpeak = 'speechSynthesis' in window;

const nameOf = (language: string) =>
  new Intl.DisplayNames('en', { type: 'language' }).of(language) ?? language;

// Reads parts one after another with a voice of the device. A pause stops the
// part and starts it again later: phones do not resume in the middle.
export function useSpeech(language: string, speed: number) {
  const [parts, setParts] = useState<string[] | null>(null); // null: closed
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seeking, setSeeking] = useState(false);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    // The first question makes the browser load its voices.
    if (canSpeak) window.speechSynthesis.getVoices();
  }, []);

  const last = (parts?.length ?? 0) - 1;
  const text = playing && !seeking ? parts?.[index] : undefined;
  useEffect(() => {
    if (text === undefined) return;
    const speech = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    const spoken = languageOf(text, language);
    const voice = voiceFor(speech.getVoices(), spoken);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? spoken;
    utterance.rate = speed;
    let active = true;
    utterance.addEventListener('end', () => {
      if (!active) return;
      active = false;
      if (index === last) setPlaying(false);
      setIndex(index === last ? 0 : index + 1);
    });
    utterance.addEventListener('error', () => {
      if (!active) return;
      active = false;
      setPlaying(false);
      setProblem('The voice stopped. Check your connection and try again.');
    });
    const stop = () => {
      if (active) speech.cancel();
      active = false;
    };
    speech.speak(utterance);
    // Without this the voice goes on after a reload.
    window.addEventListener('pagehide', stop);
    return () => {
      window.removeEventListener('pagehide', stop);
      stop();
    };
  }, [text, index, last, language, speed]);

  function play() {
    // An empty list says nothing: some phones never give it.
    const voices = window.speechSynthesis.getVoices();
    const missing = voices.length > 0 && !voiceFor(voices, language);
    setProblem(
      missing
        ? `This device has no voice for ${nameOf(language)}. Add one in its settings.`
        : '',
    );
    setPlaying(!missing);
  }

  return {
    parts,
    index,
    last,
    playing,
    seeking,
    problem,
    open: (next: string[], from = 0) => {
      setParts(next);
      setIndex(from);
      play();
    },
    close: () => {
      setParts(null);
      setPlaying(false);
    },
    toggle: () => (playing ? setPlaying(false) : play()),
    goTo: setIndex,
    setSeeking, // silent while the slider is held
  };
}
