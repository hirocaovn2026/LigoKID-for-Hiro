import type { Language } from '../types/curriculum';

let activeTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Pronounces an English or Mandarin Chinese phrase using the browser Web Speech API.
 * Gracefully invokes onStart / onEnd callbacks even in environments without TTS voices.
 */
export function speakText(
  text: string,
  language: Language,
  rate = 0.95,
  callbacks?: { onStart?: () => void; onEnd?: () => void }
): void {
  if (activeTimer !== null) {
    globalThis.clearTimeout(activeTimer);
    activeTimer = null;
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks?.onStart?.();
    activeTimer = globalThis.setTimeout(() => callbacks?.onEnd?.(), 650);
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = language === 'zh' ? 'zh-CN' : 'en-US';
    utterance.lang = targetLang;
    utterance.rate = rate;
    utterance.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
      voices.find((v) =>
        v.lang.toLowerCase().startsWith(language === 'zh' ? 'zh' : 'en')
      );
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      if (activeTimer !== null) {
        globalThis.clearTimeout(activeTimer);
        activeTimer = null;
      }
      callbacks?.onEnd?.();
    };

    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = finish;
    utterance.onerror = finish;

    callbacks?.onStart?.();
    window.speechSynthesis.speak(utterance);

    // Safety fallback in case a mobile WebView or headless browser never fires onend
    activeTimer = globalThis.setTimeout(finish, Math.max(900, text.length * 140));
  } catch {
    callbacks?.onStart?.();
    activeTimer = globalThis.setTimeout(() => callbacks?.onEnd?.(), 600);
  }
}

export function stopSpeaking(): void {
  if (activeTimer !== null) {
    globalThis.clearTimeout(activeTimer);
    activeTimer = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
}
