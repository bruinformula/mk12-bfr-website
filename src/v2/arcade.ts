import './arcade.css';

// The hidden arcade. `secret.ts` is the way in. It looks nothing like the rest of the site, on purpose.
// The signs on the cabinets are drawn once, so the font has to be there first. It gets 1.5 seconds.
const font = Promise.all([document.fonts.load('italic 700 16px "Chakra Petch"'), document.fonts.load('600 16px "Chakra Petch"')]).catch(() => undefined);
void Promise.race([font, new Promise((r) => setTimeout(r, 1500))]).then(() => import('./arcade/main'));
