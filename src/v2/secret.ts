// The way into the hidden arcade: type "bfr" or the Konami code on any page. On the Shop page, tap the logo five times.

const CODES = ['b f r', 'arrowup arrowup arrowdown arrowdown arrowleft arrowright arrowleft arrowright b a'];

export const openArcade = () => { location.href = 'arcade.html'; };

export function watchSecret() {
  let keys: string[] = [];
  window.addEventListener('keydown', (e) => {
    // Someone typing "BFR" into a form is not looking for games.
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest?.('input, textarea, select, [contenteditable]')) return;
    keys = [...keys, e.key.toLowerCase()].slice(-10);
    const typed = keys.join(' ');
    if (CODES.some((code) => typed === code || typed.endsWith(` ${code}`))) openArcade();
  });
}
