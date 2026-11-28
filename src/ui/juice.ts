// Little moments of feedback: coins flying into the treasury, "+5" pops.

/** Fly a few coins from an element to the coin counter in the HUD. */
export function flyCoins(from: HTMLElement, amount: number) {
  const target = document.querySelector('.pill.coins .gc');
  if (!target) return;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const n = Math.min(6, 2 + Math.floor(amount / 8));
  for (let i = 0; i < n; i++) {
    const c = document.createElement('span');
    c.className = 'gc fly';
    c.style.left = `${a.left + a.width / 2 - 11}px`;
    c.style.top = `${a.top + a.height / 2 - 11}px`;
    document.body.appendChild(c);
    const dx = b.left - a.left - a.width / 2 + 11;
    const dy = b.top - a.top - a.height / 2 + 11;
    const spread = (i - n / 2) * 14;
    c.animate(
      [
        { transform: 'translate(0,0) scale(1)' },
        { transform: `translate(${dx * 0.3 + spread}px, ${dy * 0.3 - 40}px) scale(1.2)`, offset: 0.35 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.7)` },
      ],
      { duration: 650 + i * 60, easing: 'cubic-bezier(.5,0,.6,1)' },
    ).onfinish = () => c.remove();
  }
  popText(a.left + a.width / 2, a.top, `+${amount}`);
  const pill = document.querySelector('.pill.coins');
  pill?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 300, delay: 600 });
}

/** A number that floats up and fades. */
export function popText(x: number, y: number, text: string, className = 'pop-text') {
  const el = document.createElement('div');
  el.className = className;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.body.appendChild(el);
  el.animate(
    [
      { transform: 'translate(-50%, 0)', opacity: 1 },
      { transform: 'translate(-50%, -46px)', opacity: 0 },
    ],
    { duration: 900, easing: 'ease-out' },
  ).onfinish = () => el.remove();
}

/** A burst of confetti from the top of the screen. */
export function confetti(n = 46) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const colours = ['#f2b632', '#3f9b4f', '#1d6fd8', '#c8443a', '#ffffff', '#8a63c9'];
  const w = window.innerWidth;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.background = colours[i % colours.length];
    c.style.left = `${w / 2 + (Math.random() - 0.5) * w * 0.3}px`;
    document.body.appendChild(c);
    const dx = (Math.random() - 0.5) * w * 0.9;
    const dy = window.innerHeight * (0.6 + Math.random() * 0.4);
    c.animate(
      [
        { transform: 'translate(0, -20px) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx * 0.6}px, ${dy * 0.35}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${Math.random() * 900}deg)`, opacity: 0 },
      ],
      { duration: 1400 + Math.random() * 900, easing: 'cubic-bezier(.2,.6,.4,1)' },
    ).onfinish = () => c.remove();
  }
}
