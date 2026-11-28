// Read-aloud, using the browser's built-in speech. Nothing to install,
// nothing leaves the device. Helps pupils who find reading hard.

let voice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  if (typeof speechSynthesis === 'undefined') return;
  const voices = speechSynthesis.getVoices();
  voice = voices.find((v) => v.lang === 'en-GB') ?? voices.find((v) => v.lang.startsWith('en')) ?? null;
}
if (typeof speechSynthesis !== 'undefined') {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

export const canSpeak = () => typeof speechSynthesis !== 'undefined';

export function speak(text: string | string[]) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(Array.isArray(text) ? text.join(' ') : text);
  if (voice) u.voice = voice;
  u.rate = 0.95;
  speechSynthesis.speak(u);
}

export function hush() {
  if (canSpeak()) speechSynthesis.cancel();
}
