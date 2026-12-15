const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/<>_';

/**
 * One frame of the "decode" effect: characters before the reveal point show
 * the real text, the rest show random glyphs. Spaces and punctuation are
 * never scrambled, so the label keeps its shape while it decodes.
 *
 * @param progress 0 (fully scrambled) to 1 (fully revealed)
 * @param random   injectable for tests; defaults to Math.random
 */
export function scrambleFrame(text: string, progress: number, random: () => number = Math.random): string {
  const revealed = Math.floor(Math.min(Math.max(progress, 0), 1) * text.length);
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (i < revealed || !/[A-Za-z0-9]/.test(ch)) {
      out += ch;
    } else {
      out += GLYPHS[Math.floor(random() * GLYPHS.length)];
    }
  }
  return out;
}
